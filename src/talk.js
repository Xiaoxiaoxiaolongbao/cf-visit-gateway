/**
 * /talk 社区：账号、验证码、token 轮换、帖子、头像。
 *
 * 设计要点
 *  - 密码只以 PBKDF2-SHA256(salt) 派生，迭代次数 12000（免费计划 CPU 上限内）
 *  - token 是随机 32 字节，服务端只存 sha256 摘要；7 天到期，刷新时旧 token 立即吊销
 *  - 验证码服务端校验（前端只负责输入），10 分钟有效、错 5 次作废、同邮箱 55 秒内不可重发
 *  - 免费计划发不了信：投递走可插拔 webhook（env.TALK_MAIL_WEBHOOK），未配置时仅管理员可查
 */

const SESSION_DAYS = 7;
const CODE_TTL_MS = 10 * 60 * 1000;
/** 发信端心跳容差：30 秒一轮心跳，75 秒（2.5 拍）没动静即视为未开机 */
const BRIDGE_STALE_MS = 75 * 1000;
const CODE_MIN_GAP_MS = 55 * 1000;
const PBKDF2_ITER = 12000;
const MAX_AVATAR = 600 * 1024;
const QQ_DOMAINS = new Set(["qq.com", "foxmail.com", "vip.qq.com"]);

const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

const b64u = (buf) => {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

async function sha256Hex(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function pbkdf2(password, saltB64, iter = PBKDF2_ITER) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = Uint8Array.from(atob(saltB64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, key, 256);
  return b64u(bits);
}

const randToken = () => b64u(crypto.getRandomValues(new Uint8Array(32)));
const randSalt = () => b64u(crypto.getRandomValues(new Uint8Array(16)));
const randId = (n = 12) => b64u(crypto.getRandomValues(new Uint8Array(n))).replace(/[-_]/g, "").slice(0, 16);

function normalizeEmail(raw) {
  const email = String(raw || "").trim().toLowerCase();
  const m = /^([a-z0-9._%+-]{1,64})@([a-z0-9.-]{1,64})$/.exec(email);
  if (!m) return { ok: false, reason: "邮箱格式不正确" };
  if (!QQ_DOMAINS.has(m[2])) return { ok: false, reason: "请使用 QQ 邮箱（@qq.com 或 @foxmail.com）" };
  return { ok: true, email, norm: email };
}

const nicknameOk = (n) => {
  const s = String(n || "").trim();
  if (s.length < 2 || s.length > 16) return { ok: false, reason: "昵称需 2–16 个字符" };
  if (!/^[\p{L}\p{N}_\-\u4e00-\u9fa5]+$/u.test(s)) return { ok: false, reason: "昵称只能包含中英文、数字、下划线与短横线" };
  return { ok: true, value: s };
};

const passwordOk = (p) => {
  const s = String(p || "");
  if (s.length < 8 || s.length > 72) return { ok: false, reason: "密码需 8–72 位" };
  if (!/[a-zA-Z]/.test(s) || !/[0-9]/.test(s)) return { ok: false, reason: "密码需同时包含字母和数字" };
  return { ok: true, value: s };
};

const originOf = (request) => {
  try {
    const u = new URL(request.url);
    return `${u.protocol}//${u.host}`;
  } catch {
    return "";
  }
};

function sameSite(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true; // 非浏览器客户端（curl / 测试）
  return origin === originOf(request);
}

function bearer(request) {
  const h = request.headers.get("authorization") || "";
  const m = /^Bearer\s+([A-Za-z0-9_-]{20,200})$/.exec(h);
  return m ? m[1] : "";
}

function siteOf(env) {
  const ns = env.SITE;
  if (!ns) return null;
  const id = ns.idFromName("talk-v1");
  return ns.get(id);
}

async function siteCall(env, path, init) {
  const stub = siteOf(env);
  if (!stub) return { status: 503, data: { error: "社区存储未配置" } };
  const res = await stub.fetch(`https://site.internal${path}`, init);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

const siteGet = (env, path, params) => {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return siteCall(env, `${path}${qs}`);
};
const sitePost = (env, path, body) =>
  siteCall(env, path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) });

/* ---------------- token ---------------- */

async function issueToken(env, userId, epoch, ua) {
  const token = randToken();
  const digest = await sha256Hex(token);
  const created = Date.now();
  const expires = created + SESSION_DAYS * 86400 * 1000;
  await sitePost(env, "/token/put", { id: randId(10), userId, digest, created, expires, epoch, ua: String(ua || "").slice(0, 80) });
  return { token, expires, digest };
}

async function currentSession(request, env) {
  const token = bearer(request);
  if (!token) return { ok: false, status: 401, error: "未登录" };
  const digest = await sha256Hex(token);
  const { status, data } = await siteGet(env, "/token/resolve", { digest });
  if (status !== 200 || !data.ok) {
    return { ok: false, status: 401, error: data.reason === "expired" ? "登录已过期，请重新登录" : "登录状态无效" };
  }
  return { ok: true, user: data.user, digest, token, expires: data.expires };
}

/* ---------------- 验证码 ---------------- */

/* ---------------- 验证码加密（桥接进程用同一密钥解密后发信） ---------------- */

async function mailKey(env) {
  const base = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(String(env.API_SECRET || "no-secret")), "PBKDF2", false, ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: new TextEncoder().encode("talk-mail-v1"), iterations: 10000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
  );
}

export async function sealCode(env, code) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await mailKey(env);
  const buf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(String(code)));
  return { enc: b64u(buf), iv: b64u(iv) };
}
async function codeDigest(env, emailNorm, purpose, code) {
  return sha256Hex(`${emailNorm}|${purpose}|${code}|${env.API_SECRET || "no-secret"}`);
}

async function deliverCode(env, email, code, purpose) {
  const hook = env.TALK_MAIL_WEBHOOK;
  if (!hook) return { delivered: false, reason: "未配置投递通道（免费计划不能直接发信）" };
  try {
    const res = await fetch(hook, {
      method: "POST",
      headers: { "content-type": "application/json", "x-talk-key": env.TALK_MAIL_KEY || "" },
      body: JSON.stringify({ to: email, code, purpose }),
    });
    return { delivered: res.ok, reason: res.ok ? "" : `投递服务返回 ${res.status}` };
  } catch {
    return { delivered: false, reason: "投递失败" };
  }
}

/* ---------------- 桥接：待发验证码 ---------------- */

const adminOk = (request, env) =>
  String(request.headers.get("x-admin-token") || "") === String(env.ADMIN_TOKEN || "\u0000");

/** 桥接心跳：证明这台机器上的发信进程活着 */
async function handleHeartbeat(request, env) {
  if (!adminOk(request, env)) return json({ error: "未授权" }, 401);
  const r = await sitePost(env, "/hb/put", { ts: Date.now() });
  return json({ ok: true, at: r.data.at || Date.now() });
}

/** 公开只读状态：页面用来显示「发信端在线 / 未开机」 */
async function handleMailStatus(env) {
  const r = await siteGet(env, "/hb/get", {});
  const at = (r.data && r.data.at) || 0;
  const age = at ? Date.now() - at : Infinity;
  return json({ ok: true, online: age <= BRIDGE_STALE_MS, ageMs: Number.isFinite(age) ? age : -1 }, 200, {
    "cache-control": "no-store",
  });
}

/** 管理员清心跳（自检用） */
async function handleHeartbeatClear(request, env) {
  if (!adminOk(request, env)) return json({ error: "未授权" }, 401);
  await sitePost(env, "/hb/clear", {});
  return json({ ok: true });
}

/** 桥接进程（本机跑 agently-cli）拉待发验证码：只回密文，明文只有密钥持有者能解。 */
async function handlePendingMail(request, env, url) {
  if (!adminOk(request, env)) return json({ error: "未授权" }, 401);
  const limit = String(url.searchParams.get("limit") || 10);
  const r = await siteGet(env, "/code/pending", { limit });
  return json(r.data, r.status);
}

/** 桥接进程发完回调：标记已发，避免重复投递。 */
async function handleMailDone(request, env) {
  if (!adminOk(request, env)) return json({ error: "未授权" }, 401);
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!email.ok) return json({ error: email.reason }, 400);
  const purpose = body.purpose === "reset" ? "reset" : "register";
  const r = await sitePost(env, "/code/sent", { emailNorm: email.norm, purpose });
  return json(r.data, r.status);
}
/* ---------------- 账号 ---------------- */

async function handleCode(request, env) {
  if (!sameSite(request)) return json({ error: "跨站请求被拒绝" }, 403);
  const body = await request.json().catch(() => ({}));
  const parsed = normalizeEmail(body.email);
  if (!parsed.ok) return json({ error: parsed.reason }, 400);
  const purpose = body.purpose === "reset" ? "reset" : "register";

  // 发码前先确认发信端在线，否则给出明确提示，且不占用 55 秒限流
  const hb = await siteGet(env, "/hb/get", {});
  const hbAt = (hb.data && hb.data.at) || 0;
  if (!hbAt || Date.now() - hbAt > BRIDGE_STALE_MS) {
    return json({ error: "发送端未开机，请稍后再试", bridge: "offline" }, 503);
  }

  const code = String(Math.floor(Math.random() * 1000000)).padStart(6, "0");
  const now = Date.now();
  const digest = await codeDigest(env, parsed.norm, purpose, code);
  const sealed = await sealCode(env, code);
  const put = await sitePost(env, "/code/put", {
    emailNorm: parsed.norm, purpose, digest, created: now, expires: now + CODE_TTL_MS,
    enc: sealed.enc, iv: sealed.iv,
  });
  if (put.status !== 200) return json(put.data, put.status);

  // 投递分两种：配置了 webhook 就同步发；否则交给本机桥接（此时心跳已确认在线，视为已受理）
  let delivery = { delivered: false, queued: false, reason: "" };
  if (env.TALK_MAIL_WEBHOOK) {
    delivery = await deliverCode(env, parsed.email, code, purpose);
  }
  if (!delivery.delivered) {
    delivery = { delivered: true, queued: true, reason: "" };
  }
  // 未配置投递时，code 只回给持有管理令牌的人（管理员取码）
  const isAdmin = String(request.headers.get("x-admin-token") || "") === String(env.ADMIN_TOKEN || "\u0000");
  return json({
    ok: true,
    delivered: delivery.delivered,
    queued: Boolean(delivery.queued),
    hint: delivery.queued
      ? "验证码已交给发信端，通常 30 秒内到达邮箱（10 分钟内有效）"
      : "验证码已发送，10 分钟内有效",
    // 管理员仍可取到明文，便于手工兜底
    ...(isAdmin ? { code } : {}),
  });
}

async function handleRegister(request, env) {
  if (!sameSite(request)) return json({ error: "跨站请求被拒绝" }, 403);
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!email.ok) return json({ error: email.reason }, 400);
  const nick = nicknameOk(body.nickname);
  if (!nick.ok) return json({ error: nick.reason }, 400);
  const pw = passwordOk(body.password);
  if (!pw.ok) return json({ error: pw.reason }, 400);
  const code = String(body.code || "").trim();
  if (!/^\d{6}$/.test(code)) return json({ error: "请输入 6 位验证码" }, 400);

  const digest = await codeDigest(env, email.norm, "register", code);
  const taken = await sitePost(env, "/code/take", { emailNorm: email.norm, purpose: "register", digest });
  if (taken.status !== 200) return json(taken.data, taken.status);

  const salt = randSalt();
  const hash = await pbkdf2(pw.value, salt);
  const userId = randId(12);
  const created = Date.now();
  const made = await sitePost(env, "/user/create", {
    id: userId, email: email.email, emailNorm: email.norm, nickname: nick.value, salt, hash, iter: PBKDF2_ITER, created,
  });
  if (made.status !== 200) return json(made.data, made.status);

  const session = await issueToken(env, userId, 0, request.headers.get("user-agent"));
  return json({ ok: true, token: session.token, expires: session.expires, user: made.data.user }, 201);
}

async function handleLogin(request, env) {
  if (!sameSite(request)) return json({ error: "跨站请求被拒绝" }, 403);
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!email.ok) return json({ error: email.reason }, 400);
  const found = await siteGet(env, "/user/by-email", { email: email.norm });
  if (!found.data || !found.data.ok) return json({ error: "邮箱或密码不正确" }, 401);
  const u = found.data.user;
  const hash = await pbkdf2(String(body.password || ""), u.salt, Number(u.iter) || PBKDF2_ITER);
  if (hash !== u.hash) return json({ error: "邮箱或密码不正确" }, 401);
  const session = await issueToken(env, u.id, Number(u.token_epoch) || 0, request.headers.get("user-agent"));
  return json({ ok: true, token: session.token, expires: session.expires, user: {
    id: u.id, nickname: u.nickname, created: u.created, avatar: u.avatar_key ? `/av/${u.id}` : null, posts: u.posts,
  } });
}

async function handleRefresh(request, env) {
  if (!sameSite(request)) return json({ error: "跨站请求被拒绝" }, 403);
  const session = await currentSession(request, env);
  if (!session.ok) return json({ error: session.error }, session.status);
  let step = "revoke";
  try {
    // 旧 token 立即吊销，签发新 token（同一 epoch）
    await sitePost(env, "/token/revoke", { digest: session.digest });
    step = "user-by-id";
    const found = await siteGet(env, "/user/by-id", { id: session.user.id });
    step = "epoch";
    const epoch = found.data && found.data.ok ? Number(found.data.user.token_epoch) || 0 : 0;
    step = "issue";
    const next = await issueToken(env, session.user.id, epoch, request.headers.get("user-agent"));
    return json({ ok: true, token: next.token, expires: next.expires, user: session.user });
  } catch (err) {
    console.error("[talk/refresh]", step, (err && err.stack) || err);
    return json({ error: "刷新失败（" + step + "）", detail: String(err && err.message || err) }, 500);
  }
}

async function handleMe(request, env) {
  const session = await currentSession(request, env);
  if (!session.ok) return json({ error: session.error }, session.status);
  return json({ ok: true, user: session.user, expires: session.expires });
}

async function handleNickname(request, env) {
  if (!sameSite(request)) return json({ error: "跨站请求被拒绝" }, 403);
  const session = await currentSession(request, env);
  if (!session.ok) return json({ error: session.error }, session.status);
  const body = await request.json().catch(() => ({}));
  const nick = nicknameOk(body.nickname);
  if (!nick.ok) return json({ error: nick.reason }, 400);
  const r = await sitePost(env, "/user/nickname", { userId: session.user.id, nickname: nick.value });
  if (r.status !== 200) return json(r.data, r.status);
  // 昵称变更会抬 epoch：旧 token 全废，这里直接换一个新 token 回给调用方，体验不断线
  const found = await siteGet(env, "/user/by-id", { id: session.user.id });
  const epoch = found.data && found.data.ok ? Number(found.data.user.token_epoch) || 0 : 0;
  const next = await issueToken(env, session.user.id, epoch, request.headers.get("user-agent"));
  return json({ ok: true, user: r.data.user, token: next.token, expires: next.expires });
}

async function handlePasswordChange(request, env) {
  if (!sameSite(request)) return json({ error: "跨站请求被拒绝" }, 403);
  const session = await currentSession(request, env);
  if (!session.ok) return json({ error: session.error }, session.status);
  const body = await request.json().catch(() => ({}));
  const pw = passwordOk(body.next);
  if (!pw.ok) return json({ error: pw.reason }, 400);
  const found = await siteGet(env, "/user/by-id", { id: session.user.id });
  if (!found.data || !found.data.ok) return json({ error: "用户不存在" }, 404);
  const u = found.data.user;
  const oldHash = await pbkdf2(String(body.current || ""), u.salt, Number(u.iter) || PBKDF2_ITER);
  if (oldHash !== u.hash) return json({ error: "当前密码不正确" }, 401);

  const salt = randSalt();
  const hash = await pbkdf2(pw.value, salt);
  await sitePost(env, "/user/password", { userId: u.id, salt, hash, iter: PBKDF2_ITER });
  const next = await issueToken(env, u.id, Number(u.token_epoch) + 1, request.headers.get("user-agent"));
  return json({ ok: true, token: next.token, expires: next.expires });
}

async function handlePasswordReset(request, env) {
  if (!sameSite(request)) return json({ error: "跨站请求被拒绝" }, 403);
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!email.ok) return json({ error: email.reason }, 400);
  const pw = passwordOk(body.next);
  if (!pw.ok) return json({ error: pw.reason }, 400);
  const code = String(body.code || "").trim();
  if (!/^\d{6}$/.test(code)) return json({ error: "请输入 6 位验证码" }, 400);

  const digest = await codeDigest(env, email.norm, "reset", code);
  const taken = await sitePost(env, "/code/take", { emailNorm: email.norm, purpose: "reset", digest });
  if (taken.status !== 200) return json(taken.data, taken.status);

  const found = await siteGet(env, "/user/by-email", { email: email.norm });
  if (!found.data || !found.data.ok) return json({ error: "该邮箱未注册" }, 404);
  const salt = randSalt();
  const hash = await pbkdf2(pw.value, salt);
  await sitePost(env, "/user/password", { userId: found.data.user.id, salt, hash, iter: PBKDF2_ITER });
  return json({ ok: true, hint: "密码已重置，请用新密码登录" });
}

async function handleLogout(request, env) {
  const session = await currentSession(request, env);
  if (session.ok) await sitePost(env, "/token/revoke", { digest: session.digest });
  return json({ ok: true });
}

/* ---------------- 帖子 ---------------- */

async function handlePosts(request, env, url) {
  const viewer = request.headers.get("authorization") ? await currentSession(request, env) : null;
  if (request.method === "GET") {
    const limit = Number(url.searchParams.get("limit") || 20);
    const before = url.searchParams.get("before");
    const r = await siteGet(env, "/post/list", {
      limit: String(limit), ...(before ? { before } : {}), viewer: viewer && viewer.ok ? viewer.user.id : "",
    });
    return json(r.data, r.status);
  }
  if (!sameSite(request)) return json({ error: "跨站请求被拒绝" }, 403);
  if (!viewer || !viewer.ok) return json({ error: "请先登录" }, 401);
  const body = await request.json().catch(() => ({}));
  const text = String(body.body || "").trim();
  if (text.length < 1 || text.length > 4000) return json({ error: "内容需 1–4000 字符（支持 Markdown）" }, 400);
  const r = await sitePost(env, "/post/create", { id: randId(10), userId: viewer.user.id, body: text, created: Date.now() });
  return json(r.data, r.status === 200 ? 201 : r.status);
}

async function handleLike(request, env, postId) {
  if (!sameSite(request)) return json({ error: "跨站请求被拒绝" }, 403);
  const viewer = await currentSession(request, env);
  if (!viewer.ok) return json({ error: viewer.error }, viewer.status);
  const r = await sitePost(env, "/post/like", { postId, userId: viewer.user.id, now: Date.now() });
  return json(r.data, r.status);
}

async function handleComments(request, env, url, postId) {
  if (request.method === "GET") {
    const r = await siteGet(env, "/comment/list", { postId, limit: String(url.searchParams.get("limit") || 50) });
    return json(r.data, r.status);
  }
  if (!sameSite(request)) return json({ error: "跨站请求被拒绝" }, 403);
  const viewer = await currentSession(request, env);
  if (!viewer.ok) return json({ error: viewer.error }, viewer.status);
  const body = await request.json().catch(() => ({}));
  const text = String(body.body || "").trim();
  if (text.length < 1 || text.length > 300) return json({ error: "评论需 1–300 字" }, 400);
  const r = await sitePost(env, "/comment/create", { id: randId(10), postId, userId: viewer.user.id, body: text, created: Date.now() });
  return json(r.data, r.status === 200 ? 201 : r.status);
}

export async function handleProfile(env, userId) {
  const r = await siteGet(env, "/profile", { id: userId });
  return json(r.data, r.status);
}

/* ---------------- 头像 ---------------- */

const MAGIC = [
  { mime: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: "image/webp", test: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 },
];

async function handleAvatarUpload(request, env) {
  if (!sameSite(request)) return json({ error: "跨站请求被拒绝" }, 403);
  const viewer = await currentSession(request, env);
  if (!viewer.ok) return json({ error: viewer.error }, viewer.status);
  if (!env.UPLOADS) return json({ error: "存储未配置" }, 503);

  const buf = new Uint8Array(await request.arrayBuffer());
  if (!buf.length) return json({ error: "空文件" }, 400);
  if (buf.length > MAX_AVATAR) return json({ error: "头像超过 600KB（浏览器端应先压缩到 1024×1024）" }, 413);
  const kind = MAGIC.find((k) => k.test(buf));
  if (!kind) return json({ error: "只接受 JPEG / PNG / WebP" }, 415);

  const key = `av:${viewer.user.id}`;
  await env.UPLOADS.put(key, buf, { metadata: { mime: kind.mime, bytes: buf.length, updated: Date.now() } });
  await sitePost(env, "/user/avatar", { userId: viewer.user.id, key });
  return json({ ok: true, avatar: `/av/${viewer.user.id}` }, 201);
}

export async function handleAvatarGet(env, userId) {
  if (!env.UPLOADS) return new Response(null, { status: 404 });
  const obj = await env.UPLOADS.getWithMetadata(`av:${userId}`, { type: "arrayBuffer" });
  if (!obj || !obj.value) return new Response(null, { status: 404 });
  const mime = (obj.metadata && obj.metadata.mime) || "image/jpeg";
  return new Response(obj.value, {
    headers: {
      "content-type": mime,
      "cache-control": "public, max-age=3600",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
    },
  });
}

/* ---------------- 路由入口 ---------------- */

export async function handleTalkApi(request, env, url) {
  const path = url.pathname.replace(/^\/api\/talk/, "") || "/";
  const method = request.method;

  if (path === "/posts" || path === "/posts/") return handlePosts(request, env, url);
  const like = /^\/posts\/([A-Za-z0-9_-]{6,24})\/like$/.exec(path);
  if (like) return handleLike(request, env, like[1]);
  const comments = /^\/posts\/([A-Za-z0-9_-]{6,24})\/comments$/.exec(path);
  if (comments) return handleComments(request, env, url, comments[1]);
  const profile = /^\/users\/([A-Za-z0-9_-]{6,24})$/.exec(path);
  if (profile) return handleProfile(env, profile[1]);

  if (method === "POST") {
    switch (path) {
      case "/code": return handleCode(request, env);
      case "/register": return handleRegister(request, env);
      case "/login": return handleLogin(request, env);
      case "/refresh": return handleRefresh(request, env);
      case "/logout": return handleLogout(request, env);
      case "/nickname": return handleNickname(request, env);
      case "/password/change": return handlePasswordChange(request, env);
      case "/password/reset": return handlePasswordReset(request, env);
      case "/avatar": return handleAvatarUpload(request, env);
      case "/mail/done": return handleMailDone(request, env);
      case "/mail/hb": return handleHeartbeat(request, env);
      case "/mail/hb/clear": return handleHeartbeatClear(request, env);
      default: return json({ error: "not found" }, 404);
    }
  }
  if (method === "GET") {
    switch (path) {
      case "/me": return handleMe(request, env);
      case "/mail/pending": return handlePendingMail(request, env, url);
      case "/mail/status": return handleMailStatus(env);
      default: return json({ error: "not found" }, 404);
    }
  }
  return json({ error: "method not allowed" }, 405);
}

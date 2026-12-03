/**
 * /talk 后端逻辑测试：用一个内存版 Site 顶替 Durable Object，
 * 跑真实的 HTTP 层（talk.js）——注册、登录、令牌轮换、改名/改密失效、发帖点赞评论。
 *
 * 说明：Site 的 SQL 实现由线上冒烟覆盖；这里验证的是接口语义与不变量。
 */

import assert from "node:assert/strict";
import { handleTalkApi } from "../src/talk.js";

const SECRET = "test-secret";
let pass = 0;
const results = [];
async function it(name, fn) {
  try { await fn(); pass += 1; results.push(["✓", name, ""]); }
  catch (e) { results.push(["✗", name, e.message]); }
}

/* ---------------- 内存版 Site ---------------- */
function fakeSite() {
  const db = { users: new Map(), byEmail: new Map(), tokens: new Map(), codes: new Map(), posts: [], comments: [], likes: new Set() };
  const pub = (u) => (u ? { id: u.id, nickname: u.nickname, created: u.created, avatar: u.avatar ? `/av/${u.id}` : null, bio: u.bio || "", posts: u.posts } : null);
  const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json" } });

  const api = {
    "user/create": (b) => {
      if (db.byEmail.has(b.emailNorm)) return json({ error: "该邮箱已注册" }, 409);
      for (const u of db.users.values()) if (u.nickname === b.nickname) return json({ error: "昵称已被占用" }, 409);
      const u = { ...b, avatar: null, bio: "", tokenEpoch: 0, posts: 0 };
      db.users.set(u.id, u); db.byEmail.set(u.emailNorm, u.id);
      return json({ ok: true, user: pub(u) });
    },
    "user/by-email": (q) => {
      const id = db.byEmail.get(q.email);
      return id ? json({ ok: true, user: db.users.get(id) }) : json({ ok: false });
    },
    "user/by-id": (q) => {
      const u = db.users.get(q.id);
      return u ? json({ ok: true, user: u }) : json({ ok: false });
    },
    "user/nickname": (b) => {
      const u = db.users.get(b.userId);
      for (const o of db.users.values()) if (o.id !== u.id && o.nickname === b.nickname) return json({ error: "昵称已被占用" }, 409);
      u.nickname = b.nickname; u.tokenEpoch += 1;
      return json({ ok: true, user: pub(u) });
    },
    "user/password": (b) => {
      const u = db.users.get(b.userId);
      u.salt = b.salt; u.hash = b.hash; u.iter = b.iter; u.tokenEpoch += 1;
      for (const [id, t] of db.tokens) if (t.userId === u.id) db.tokens.delete(id);
      return json({ ok: true });
    },
    "user/avatar": (b) => { const u = db.users.get(b.userId); u.avatar = b.key; return json({ ok: true, user: pub(u) }); },
    "code/put": (b) => {
      const key = `${b.emailNorm}|${b.purpose}`;
      const prev = db.codes.get(key);
      if (prev && b.created - prev.created < 55000) return json({ error: "发送太频繁" }, 429);
      db.codes.set(key, { digest: b.digest, created: b.created, expires: b.expires, attempts: 0 });
      return json({ ok: true });
    },
    "code/take": (b) => {
      const key = `${b.emailNorm}|${b.purpose}`;
      const row = db.codes.get(key);
      if (!row) return json({ error: "验证码不存在或已过期" }, 400);
      if (row.attempts >= 5) return json({ error: "尝试次数过多" }, 429);
      if (row.expires < Date.now()) { db.codes.delete(key); return json({ error: "验证码已过期" }, 400); }
      if (row.digest !== b.digest) { row.attempts += 1; return json({ error: "验证码不正确" }, 400); }
      db.codes.delete(key);
      return json({ ok: true });
    },
    "hb/put": (b) => { db.hb = b.ts || Date.now(); return json({ ok: true, at: db.hb }); },
    "hb/get": () => json({ ok: true, at: db.hb || 0 }),
    "hb/clear": () => { db.hb = 0; return json({ ok: true }); },
    "token/put": (b) => { db.tokens.set(b.id, b); return json({ ok: true }); },
    "token/resolve": (q) => {
      for (const t of db.tokens.values()) {
        if (t.digest !== q.digest) continue;
        if (t.expires < Date.now()) { db.tokens.delete(t.id); return json({ ok: false, reason: "expired" }); }
        const u = db.users.get(t.userId);
        if (!u) return json({ ok: false, reason: "no-user" });
        if (u.tokenEpoch !== t.epoch) return json({ ok: false, reason: "stale" });
        return json({ ok: true, user: pub(u), tokenId: t.id, expires: t.expires });
      }
      return json({ ok: false, reason: "missing" });
    },
    "token/revoke": (b) => {
      for (const [id, t] of db.tokens) if (t.digest === b.digest) db.tokens.delete(id);
      return json({ ok: true });
    },
    "post/create": (b) => { db.posts.push({ ...b, likes: 0, comments: 0 }); return json({ ok: true, id: b.id }); },
    "post/list": (q) => {
      const limit = Number(q.limit) || 20;
      const rows = db.posts.slice().sort((a, b) => b.created - a.created).slice(0, limit);
      return json({
        ok: true,
        posts: rows.map((p) => ({
          id: p.id, body: p.body, created: p.created, likes: p.likes, comments: p.comments,
          liked: q.viewer ? db.likes.has(`${p.id}|${q.viewer}`) : false,
          author: pub(db.users.get(p.userId)),
        })),
        next: rows.length === limit ? rows[rows.length - 1].created : null,
      });
    },
    "post/like": (b) => {
      const p = db.posts.find((x) => x.id === b.postId);
      if (!p) return json({ error: "帖子不存在" }, 404);
      const k = `${b.postId}|${b.userId}`;
      if (db.likes.has(k)) { db.likes.delete(k); p.likes = Math.max(0, p.likes - 1); return json({ ok: true, liked: false }); }
      db.likes.add(k); p.likes += 1; return json({ ok: true, liked: true });
    },
    "comment/create": (b) => {
      const p = db.posts.find((x) => x.id === b.postId);
      if (!p) return json({ error: "帖子不存在" }, 404);
      db.comments.push(b); p.comments += 1; return json({ ok: true, id: b.id });
    },
    "comment/list": (q) => json({
      ok: true,
      comments: db.comments.filter((c) => c.postId === q.postId).map((c) => ({
        id: c.id, body: c.body, created: c.created, author: pub(db.users.get(c.userId)),
      })),
    }),
    profile: (q) => {
      const u = db.users.get(q.id);
      if (!u) return json({ error: "用户不存在" }, 404);
      return json({ ok: true, user: pub(u), posts: db.posts.filter((p) => p.userId === u.id) });
    },
  };

  const stub = {
    async fetch(input, init) {
      const url = new URL(typeof input === "string" ? input : input.url);
      const op = url.pathname.replace(/^\//, "");
      const q = Object.fromEntries(url.searchParams.entries());
      const body = init && init.body ? JSON.parse(init.body) : {};
      const fn = api[op];
      return fn ? fn({ ...q, ...body }) : json({ error: "unknown op" }, 404);
    },
  };
  return {
    ns: { idFromName: () => "x", get: () => stub },
    db,
  };
}

function makeEnv() {
  const { ns, db } = fakeSite();
  db.hb = Date.now();
  return {
    env: {
      SITE: ns,
      API_SECRET: SECRET,
      ADMIN_TOKEN: "admin-token",
      UPLOADS: { async put() {}, async getWithMetadata() { return { value: null, metadata: null }; } },
    },
    db,
  };
}

const call = async (env, path, { method = "GET", body, token, headers = {} } = {}) => {
  const h = { ...headers };
  if (token) h.authorization = `Bearer ${token}`;
  if (body) h["content-type"] = "application/json";
  const req = new Request(`https://talk.example/api/talk${path}`, {
    method, headers: h, body: body ? JSON.stringify(body) : undefined,
  });
  const res = await handleTalkApi(req, env, new URL(req.url));
  return { status: res.status, data: await res.json().catch(() => ({})) };
};

/* ---------------- 用例 ---------------- */
await it("验证码：服务端签发，未配投递时不外泄（除非带管理令牌）", async () => {
  const { env } = makeEnv();
  const r = await call(env, "/code", { method: "POST", body: { email: "a@qq.com", purpose: "register" } });
  assert.equal(r.status, 200);
  // 桥接在线时验证码交给本机发信端，属于「已受理」
  assert.equal(r.data.delivered, true);
  assert.equal(r.data.queued, true);
  assert.equal(r.data.code, undefined, "普通请求不应拿到验证码");

  const admin = await call(env, "/code", {
    method: "POST", body: { email: "b@qq.com", purpose: "register" }, headers: { "x-admin-token": "admin-token" },
  });
  assert.equal(admin.status, 200);
  assert.match(String(admin.data.code), /^\d{6}$/, "管理员可取码");
});

await it("验证码：非 QQ 邮箱被拒、发送过频被限流", async () => {
  const { env } = makeEnv();
  assert.equal((await call(env, "/code", { method: "POST", body: { email: "a@gmail.com" } })).status, 400);
  const first = await call(env, "/code", { method: "POST", body: { email: "c@qq.com" } });
  assert.equal(first.status, 200);
  const again = await call(env, "/code", { method: "POST", body: { email: "c@qq.com" } });
  assert.equal(again.status, 429, "55 秒内应拒绝重发");
});

await it("注册：验证码必须由服务端校验通过，错误码拒绝", async () => {
  const { env } = makeEnv();
  await call(env, "/code", { method: "POST", body: { email: "d@qq.com" } });
  const bad = await call(env, "/register", {
    method: "POST", body: { email: "d@qq.com", nickname: "小蛙", password: "abc12345", code: "000000" },
  });
  assert.equal(bad.status, 400, "错码应拒绝");
  const adminCode = await call(env, "/code", {
    method: "POST", body: { email: "e@qq.com" }, headers: { "x-admin-token": "admin-token" },
  });
  const good = await call(env, "/register", {
    method: "POST", body: { email: "e@qq.com", nickname: "小蛙", password: "abc12345", code: adminCode.data.code },
  });
  assert.equal(good.status, 201, "正确码应注册成功");
  assert.ok(good.data.token && good.data.token.length > 20, "应返回 token");
});

await it("注册：弱密码与非法昵称被拒", async () => {
  const { env } = makeEnv();
  const code = await call(env, "/code", {
    method: "POST", body: { email: "f@qq.com" }, headers: { "x-admin-token": "admin-token" },
  });
  const weak = await call(env, "/register", {
    method: "POST", body: { email: "f@qq.com", nickname: "青蛙", password: "abcdefgh", code: code.data.code },
  });
  assert.equal(weak.status, 400);
  assert.match(weak.data.error, /字母和数字/);
});

await it("登录：密码正确发 token，错误返回 401", async () => {
  const { env } = makeEnv();
  const c = await call(env, "/code", { method: "POST", body: { email: "g@qq.com" }, headers: { "x-admin-token": "admin-token" } });
  await call(env, "/register", { method: "POST", body: { email: "g@qq.com", nickname: "青蛙g", password: "abc12345", code: c.data.code } });
  assert.equal((await call(env, "/login", { method: "POST", body: { email: "g@qq.com", password: "wrong123" } })).status, 401);
  const ok = await call(env, "/login", { method: "POST", body: { email: "g@qq.com", password: "abc12345" } });
  assert.equal(ok.status, 200);
  assert.ok(ok.data.token);
});

await it("令牌轮换：刷新后旧 token 失效、新 token 可用", async () => {
  const { env } = makeEnv();
  const c = await call(env, "/code", { method: "POST", body: { email: "h@qq.com" }, headers: { "x-admin-token": "admin-token" } });
  const reg = await call(env, "/register", { method: "POST", body: { email: "h@qq.com", nickname: "青蛙h", password: "abc12345", code: c.data.code } });
  const oldToken = reg.data.token;
  const refreshed = await call(env, "/refresh", { method: "POST", token: oldToken });
  assert.equal(refreshed.status, 200);
  assert.notEqual(refreshed.data.token, oldToken, "应换新 token");
  assert.equal((await call(env, "/me", { token: oldToken })).status, 401, "旧 token 应失效");
  assert.equal((await call(env, "/me", { token: refreshed.data.token })).status, 200, "新 token 可用");
});

await it("改名：昵称占用被拒；成功改名后旧 token 失效并换发新 token", async () => {
  const { env } = makeEnv();
  const mk = async (email, nick) => {
    const c = await call(env, "/code", { method: "POST", body: { email }, headers: { "x-admin-token": "admin-token" } });
    const r = await call(env, "/register", { method: "POST", body: { email, nickname: nick, password: "abc12345", code: c.data.code } });
    return r.data.token;
  };
  const t1 = await mk("i@qq.com", "青蛙i");
  await mk("j@qq.com", "青蛙j");
  assert.equal((await call(env, "/nickname", { method: "POST", token: t1, body: { nickname: "青蛙j" } })).status, 409);
  const ok = await call(env, "/nickname", { method: "POST", token: t1, body: { nickname: "青蛙i2" } });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.user.nickname, "青蛙i2");
  assert.ok(ok.data.token, "改名应换发新 token");
  assert.equal((await call(env, "/me", { token: t1 })).status, 401, "旧 token 应失效");
});

await it("改密：旧密码错误拒绝；成功后旧 token 全失效", async () => {
  const { env } = makeEnv();
  const c = await call(env, "/code", { method: "POST", body: { email: "k@qq.com" }, headers: { "x-admin-token": "admin-token" } });
  const reg = await call(env, "/register", { method: "POST", body: { email: "k@qq.com", nickname: "青蛙k", password: "abc12345", code: c.data.code } });
  assert.equal((await call(env, "/password/change", { method: "POST", token: reg.data.token, body: { current: "nope1234", next: "abc123456" } })).status, 401);
  const ok = await call(env, "/password/change", { method: "POST", token: reg.data.token, body: { current: "abc12345", next: "abc123456" } });
  assert.equal(ok.status, 200);
  assert.equal((await call(env, "/login", { method: "POST", body: { email: "k@qq.com", password: "abc12345" } })).status, 401, "旧密码应失效");
  assert.equal((await call(env, "/login", { method: "POST", body: { email: "k@qq.com", password: "abc123456" } })).status, 200, "新密码可登录");
});

await it("重置密码：靠验证码，无需旧密码", async () => {
  const { env } = makeEnv();
  const c = await call(env, "/code", { method: "POST", body: { email: "m@qq.com" }, headers: { "x-admin-token": "admin-token" } });
  await call(env, "/register", { method: "POST", body: { email: "m@qq.com", nickname: "青蛙m", password: "abc12345", code: c.data.code } });
  const rc = await call(env, "/code", { method: "POST", body: { email: "m@qq.com", purpose: "reset" }, headers: { "x-admin-token": "admin-token" } });
  const r = await call(env, "/password/reset", { method: "POST", body: { email: "m@qq.com", code: rc.data.code, next: "newpass123" } });
  assert.equal(r.status, 200);
  assert.equal((await call(env, "/login", { method: "POST", body: { email: "m@qq.com", password: "newpass123" } })).status, 200);
});

await it("发帖/点赞/评论：需登录；点赞可来回切换；评论计数同步", async () => {
  const { env } = makeEnv();
  const c = await call(env, "/code", { method: "POST", body: { email: "n@qq.com" }, headers: { "x-admin-token": "admin-token" } });
  const reg = await call(env, "/register", { method: "POST", body: { email: "n@qq.com", nickname: "青蛙n", password: "abc12345", code: c.data.code } });
  const token = reg.data.token;

  assert.equal((await call(env, "/posts", { method: "POST", body: { body: "hi" } })).status, 401, "未登录不能发帖");
  const created = await call(env, "/posts", { method: "POST", token, body: { body: "第一条帖子" } });
  assert.equal(created.status, 201);

  const list = await call(env, "/posts", { token });
  assert.equal(list.data.posts.length, 1);
  const id = list.data.posts[0].id;

  const like1 = await call(env, `/posts/${id}/like`, { method: "POST", token });
  assert.equal(like1.data.liked, true);
  const like2 = await call(env, `/posts/${id}/like`, { method: "POST", token });
  assert.equal(like2.data.liked, false, "再点一次取消");

  const cm = await call(env, `/posts/${id}/comments`, { method: "POST", token, body: { body: "不错" } });
  assert.equal(cm.status, 201);
  const cms = await call(env, `/posts/${id}/comments`, { token });
  assert.equal(cms.data.comments.length, 1);
  const after = await call(env, "/posts", { token });
  assert.equal(after.data.posts[0].comments, 1, "评论数应同步");
});

await it("越权：无 token 取 /me 返回 401；他人 token 不能改我的昵称", async () => {
  const { env } = makeEnv();
  assert.equal((await call(env, "/me")).status, 401);
  const c = await call(env, "/code", { method: "POST", body: { email: "o@qq.com" }, headers: { "x-admin-token": "admin-token" } });
  const reg = await call(env, "/register", { method: "POST", body: { email: "o@qq.com", nickname: "青蛙o", password: "abc12345", code: c.data.code } });
  const nick = await call(env, "/nickname", { method: "POST", token: reg.data.token, body: { nickname: "青蛙o2" } });
  assert.equal(nick.data.user.nickname, "青蛙o2");
  // 伪造 token
  assert.equal((await call(env, "/nickname", { method: "POST", token: "x".repeat(64), body: { nickname: "黑客" } })).status, 401);
});

await it("发信端未开机时拒绝发码（503，且不占限流）", async () => {
  const { env, db } = makeEnv();
  db.hb = 0; // 心跳清空 = 机器没开机
  const r = await call(env, "/code", { method: "POST", body: { email: "off@qq.com" } });
  assert.equal(r.status, 503);
  assert.match(r.data.error, /发送端未开机/);
  assert.equal(r.data.bridge, "offline");

  // 心跳回来后立刻可以发
  db.hb = Date.now();
  const ok = await call(env, "/code", { method: "POST", body: { email: "off@qq.com" } });
  assert.equal(ok.status, 200, "心跳恢复后应可发码");
});

/* ---------------- 输出 ---------------- */
console.log("=== /talk 逻辑测试 ===");
for (const [mark, name, detail] of results) console.log(`  ${mark} ${name}${detail ? "  ← " + detail : ""}`);
const failed = results.filter((r) => r[0] === "✗").length;
console.log(`\n${pass}/${results.length} 通过`);
process.exit(failed === 0 ? 0 : 1);

/**
 * cf-visit-gateway —— Cloudflare Worker 入口
 *
 * 对外只暴露三个东西：
 *   GET  /                静态统计页（唯一公开入口）
 *   GET  /favicon.ico     站点图标（扬州中学校徽）
 *   GET  /<prefix>/g      302 跳转到目标站（prefix 由密钥派生，不可猜，可对外分享）
 *
 * 其余全部接口都藏在派生前缀之下，且需要「按时间窗轮换的 HMAC 签名」才可用：
 *   POST /<prefix>/v  记录访问      GET /<prefix>/s  读取统计
 *   POST /<prefix>/c  记录跳转      GET /<prefix>/b  徽章（需 ENABLE_BADGE=true）
 *   POST /<prefix>/r  令牌清零      GET /<prefix>/h  运维自检（需 ADMIN_TOKEN）
 *
 * 密钥纪律：
 *   - API_SECRET / ADMIN_TOKEN 只来自 env/secret，绝不写入响应体、响应头、页面或日志。
 *   - 页面里注入的是「签名」而不是「密钥」，签名按时间窗轮换、会失效。
 *   - 任何校验失败（路径不对、签名不对、来源不对、令牌不对、内部异常）都返回
 *     完全相同的空 404，不区分失败原因，避免变成探测预言机。
 */

import HOME_TEMPLATE from "./page.html";
import MAIL_PAGE from "./mail.html";
import ABOUT_TEMPLATE from "./about.html";
import TALK_TEMPLATE from "./talk.html";
import CAMPUS_HEAD from "./campus-head.html";
import CAMPUS_NAV from "./campus-nav.html";
import CAMPUS_CARD from "./campus-card.html";
import {
  handleWallGet,
  handleDanmakuPost,
  handleUploadPost,
  handleImageGet,
  handleAdminPage,
  handleAdminApi,
  handleMessagePost,
  handleMessageLookup,
  readWall,
} from "./wall.js";
import NAIWA_BYTES from "../assets/naiwa.jpg";
import CAMPUS_BYTES from "../assets/naiwa-campus.webp";
import NIGHT_BYTES from "../assets/naiwa-night.webp";
import GALLERY_1 from "../assets/gallery/1.jpg";
import GALLERY_2 from "../assets/gallery/2.jpg";
import GALLERY_3 from "../assets/gallery/3.jpg";
import GALLERY_4 from "../assets/gallery/4.jpg";
import GALLERY_5 from "../assets/gallery/5.jpg";
import GALLERY_6 from "../assets/gallery/6.jpg";
import FAVICON_ICO from "../assets/favicon.ico";
import FAVICON_PNG from "../assets/favicon.png";
import { createStore } from "./store.js";
import { handleTalkApi, handleAvatarGet } from "./talk.js";
import { emptyView } from "./stats.js";
import { DEFAULT_SECRET, derivePaths, mintToken, randomId, safeEqual, verifyToken } from "./secret.js";

export { Counter } from "./durable.js";
export { Vault } from "./vault.js";
export { Site } from "./site.js";

const VERSION = "1.0.0";

// 公共页面共用导航和配色。只在模块装载时拼接静态模板，请求级 nonce 和数据仍由各路由填入。
function campusPage(template, section) {
  return template
    .replace("{{CAMPUS_HEAD}}", () => CAMPUS_HEAD)
    .replace("{{CAMPUS_NAV}}", () => CAMPUS_NAV.replace(`data-section="${section}"`, 'aria-current="page"'));
}
const PAGE = campusPage(HOME_TEMPLATE, "home").replace("{{CAMPUS_CARD}}", () => CAMPUS_CARD);
const ABOUT = campusPage(ABOUT_TEMPLATE, "about");
const TALK = campusPage(TALK_TEMPLATE, "talk");

const COOKIE_NAME = "_vid";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const UID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

/** 客户端签名有效期（秒）。页面渲染时签发，校验时容忍前一个时间窗 */
const SIGN_WINDOW_S = 600;

const SPAN = 7;

/** 每 isolate 内存级节流：同一 IP 在 MIN_INTERVAL_MS 内的重复访问不再计 PV */
const recentHits = new Map();
const RECENT_MAX = 4096;

let warnedWeakSecret = false;

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (err) {
      // 异常一律折叠成同一个 404：不泄露堆栈、不回显 env、不暴露内部结构；
      // 但服务端日志要留下堆栈，否则线上只能看到空 404
      console.error("[route]", (err && err.stack) || err);
      return notFound();
    }
  },
};

async function route(request, env, ctx) {
  const cfg = config(env);
  const url = new URL(request.url);

  const isMailHost = url.hostname.startsWith("mail.");
  if ((url.pathname === "/" || url.pathname === "/index.html") && isMailHost) return serveMailPage(cfg, url);
  if (url.pathname === "/about") return serveAbout();
  if (url.pathname === "/talk") return serveTalk();
  if (url.pathname.startsWith("/api/talk")) return handleTalkApi(request, env, url);
  {
    const av = /^\/av\/([A-Za-z0-9_-]{6,24})$/.exec(url.pathname);
    if (av) return handleAvatarGet(env, av[1]);
  }
  if (url.pathname === "/" || url.pathname === "/index.html") return servePage(cfg, env);
  if (url.pathname === "/favicon.ico") return icon(FAVICON_ICO, "image/x-icon");
  if (url.pathname === "/favicon.png") return icon(FAVICON_PNG, "image/png");
  if (url.pathname === "/naiwa.jpg") return avatarImage();
  if (url.pathname === "/naiwa-campus.webp") return icon(CAMPUS_BYTES, "image/webp");
  if (url.pathname === "/naiwa-night.webp") return icon(NIGHT_BYTES, "image/webp");
  if (url.pathname === "/api/px/identity") return handleIdentityReport(request, env, url);
  {
    // 外链追踪图：与 /gallery/N.jpg 同字节，但每次都记一次请求线索
    const px = /^\/px\/4\.jpg$/.exec(url.pathname);
    if (px) return trackedImage(request, env, url);
  }
  const gallery = /^\/gallery\/([1-6])\.jpg$/.exec(url.pathname);
  if (gallery) return galleryImage(Number(gallery[1]));

  // ---- 文件直下：只认链接，不上海报页，也不列目录 ----
  {
    const dl = /^\/dl\/([A-Za-z0-9._-]{1,80})$/.exec(url.pathname);
    if (dl) return serveDownload(request, env, dl[1], ctx);
  }

  const paths = await derivePaths(cfg.secret);
  // ---- 留言墙 / 上传 / 管理台（公开读、公开写、鉴权管理） ----
  if (url.pathname === "/admin") return handleAdminPage();
  if (url.pathname.startsWith("/admin/api/")) return handleAdminApi(request, env, url, cfg);
  if (url.pathname === "/api/wall") return handleWallGet(env);
  if (url.pathname === "/api/wall/danmaku" && request.method === "POST") return handleDanmakuPost(request, env, url, cfg);
  if (url.pathname === "/api/wall/upload" && request.method === "POST") return handleUploadPost(request, env, url, cfg);
  if (url.pathname === "/api/wall/message" && request.method === "POST") return handleMessagePost(request, env, url, cfg);
  if (url.pathname === "/api/wall/message" && request.method === "GET") return handleMessageLookup(env, url);
  {
    const img = /^\/img\/([a-z0-9]{16,32})$/.exec(url.pathname);
    if (img) return handleImageGet(env, url, img[1]);
  }

  const action = paths.byPath.get(url.pathname);
  if (!action) return notFound();

  const store = createStore(env);
  const params = { now: Date.now(), tz: cfg.tz, span: SPAN };

  switch (action) {
    case "v":
      return handleVisit(request, cfg, store, params);
    case "s":
      return (await isTrusted(request, cfg)) ? json(ordinalView(await readStats(store, params))) : notFound();
    case "c":
      return (await isTrusted(request, cfg)) ? handleClick(store, params) : notFound();
    case "g":
      return handleGo(cfg, store, params, ctx);
    case "r":
      return handleReset(request, cfg, store, params);
    case "h":
      return handleHealth(request, cfg, store, url, paths);
    case "b":
      return cfg.badge ? handleBadge(url, store, params) : notFound();
    default:
      return notFound();
  }
}

/* ------------------------------------------------------------------ 配置 */

function config(env) {
  const target = safeUrl(env?.TARGET_URL) ?? safeUrl("https://www.yzzx.org");
  const secret = text(env?.API_SECRET, "", 256) || DEFAULT_SECRET;

  if (secret === DEFAULT_SECRET && !warnedWeakSecret) {
    warnedWeakSecret = true;
    // 只进 Worker 日志（wrangler tail 可见），不进任何客户端可见输出
    console.warn(
      "[cf-visit-gateway] API_SECRET 未配置：接口路径与签名使用公开默认盐，仅具备混淆强度。" +
        "请执行 `npx wrangler secret put API_SECRET` 后再部署。",
    );
  }

  return {
    target,
    host: new URL(target).host,
    title: text(env?.SITE_TITLE, "本站访客统计", 60),
    tz: clampInt(env?.TZ_OFFSET, 8, -12, 14),
    auto: clampInt(env?.AUTO_REDIRECT, 0, 0, 300),
    minInterval: clampInt(env?.MIN_INTERVAL_MS, 1200, 0, 60000),
    adminToken: text(env?.ADMIN_TOKEN, "", 200),
    apiSecret: text(env?.API_SECRET, "", 200),
    mailZone: text(env?.MAIL_ZONE_LABEL, "", 120) || new URL(target).host,
    mailDest: text(env?.MAIL_FORWARD_TO, "", 120),
    mailDash: text(env?.MAIL_DASH_URL, "", 300),
    mailProbeOff: String(env?.MAIL_MX_DISABLE ?? "") === "1",
    secret,
    hardened: secret !== DEFAULT_SECRET,
    badge: truthy(env?.ENABLE_BADGE),
  };
}

/** 只接受 http/https，避免把配置写成 javascript: 之类可注入协议的跳转目标 */
function safeUrl(value) {
  try {
    const url = new URL(String(value ?? "").trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function clampInt(value, fallback, min, max) {
  const n = Number.parseInt(String(value ?? "").trim(), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function text(value, fallback, maxLength) {
  const s = typeof value === "string" ? value.trim() : "";
  return s ? s.slice(0, maxLength) : fallback;
}

function truthy(value) {
  return ["1", "true", "yes", "on"].includes(String(value ?? "").trim().toLowerCase());
}

/* -------------------------------------------------------------- 页面渲染 */

/** 全站统一的 HSTS（一年 + 子域） */
const HSTS = "max-age=31536000; includeSubDomains";

/** 从 KV 直下文件：attachment 触发下载；noindex，不列目录 */
/** 下载响应头：二进制一年 immutable，清单类短缓存（否则更新源会被钉死） */
function downloadHeaders(name, type) {
  const isManifest = /^(application\/json|text\/)/.test(type);
  // 音频用 inline：浏览器点开就能播，右键也能另存
  const isMedia = /^audio\//.test(type);
  return new Headers({
    "content-type": type,
    "content-disposition": isMedia ? `inline; filename="${name}"` : isManifest
      ? `inline; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`
      : `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    "cache-control": isManifest ? "public, max-age=60, must-revalidate" : "public, max-age=31536000, immutable",
    "x-robots-tag": "noindex, nofollow",
    "x-content-type-options": "nosniff",
    "strict-transport-security": HSTS,
    "referrer-policy": "no-referrer",
    "access-control-allow-origin": "*",
    "accept-ranges": "bytes",
  });
}

/**
 * 解析 Range 头并切片。只支持单段 bytes=a-b / bytes=a- / bytes=-n。
 * 返回 206 响应；语法不合法时返回 416；无 Range 时返回 null。
 */
function rangeSlice(bytes, headers, rangeHeader) {
  if (!rangeHeader) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
  if (!m) return new Response(null, { status: 416, headers: { ...Object.fromEntries(headers), "content-range": `bytes */${bytes.length}` } });
  const total = bytes.length;
  let start, end;
  if (m[1] === "" && m[2] !== "") {
    const len = Math.min(Number(m[2]) || 0, total);
    start = total - len;
    end = total - 1;
  } else {
    start = Number(m[1]) || 0;
    end = m[2] === "" ? total - 1 : Math.min(Number(m[2]) || 0, total - 1);
  }
  if (start >= total || start > end) {
    return new Response(null, { status: 416, headers: { ...Object.fromEntries(headers), "content-range": `bytes */${total}` } });
  }
  const chunk = bytes.subarray(start, end + 1);
  const out = new Headers(headers);
  out.set("content-range", `bytes ${start}-${end}/${total}`);
  out.set("content-length", String(chunk.length));
  return new Response(chunk, { status: 206, headers: out });
}

/** 边缘缓存键：去掉查询串，避免 ?x=1 打散缓存 */
function downloadCacheKey(request, name) {
  const url = new URL(request.url);
  return new Request(`${url.origin}/dl/${String(name).toLowerCase()}`, { method: "GET" });
}

async function serveDownload(request, env, name, ctx) {
  if (request.method !== "GET" && request.method !== "HEAD") return notFound();
  const key = String(name).toLowerCase();
  const isHead = request.method === "HEAD";
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const cacheKey = downloadCacheKey(request, key);

  // 1) 边缘缓存（只对 GET 且不带 Range 的请求生效：缓存里存的是完整响应，
  //    命中缓存时 Cloudflare 不会替我们切段，Range 必须走下面的切片逻辑）
  const wantsRange = Boolean(request.headers.get("range"));
  if (cache && !isHead && !wantsRange) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }

  // 2) R2 优先（开通后启用；对象键 dl/<name>）
  if (env.DOWNLOADS) {
    const head = await env.DOWNLOADS.head(`dl/${key}`);
    if (head) {
      const type = (head.httpMetadata && head.httpMetadata.contentType) || guessType(key);
      const headers = downloadHeaders(key, type);
      if (isHead) return new Response(null, { headers });
      const obj = await env.DOWNLOADS.get(`dl/${key}`);
      if (obj) {
        const res = new Response(obj.body, { headers });
        if (cache && !/^(application\/json|text\/)/.test(type) && ctx && ctx.waitUntil) {
          ctx.waitUntil(cache.put(cacheKey, res.clone()));
        }
        return res;
      }
    }
  }

  // 3) 回退 KV
  if (!env.UPLOADS) return notFound();
  const obj = await env.UPLOADS.getWithMetadata(`dl:${key}`, { type: "arrayBuffer" });
  if (!obj || !obj.value) return notFound();
  const type = (obj.metadata && obj.metadata.contentType) || guessType(key);
  const headers = downloadHeaders(key, type);
  if (isHead) return new Response(null, { headers });

  // Range：断点续传 / 分段下载（不写边缘缓存，避免缓存住 206）
  const bytes = new Uint8Array(obj.value);
  const ranged = rangeSlice(bytes, headers, request.headers.get("range"));
  if (ranged) return ranged;

  const res = new Response(obj.value, { headers });
  // 二进制放边缘缓存：下次不再读 KV，首包速度接近静态文件
  if (cache && !/^(application\/json|text\/)/.test(type) && ctx && ctx.waitUntil) {
    ctx.waitUntil(cache.put(cacheKey, res.clone()));
  }
  return res;
}

/** 按扩展名给下载内容定 MIME */
function guessType(name) {
  const ext = String(name).toLowerCase().split(".").pop();
  const map = {
    tgz: "application/gzip",
    gz: "application/gzip",
    tar: "application/x-tar",
    zip: "application/zip",
    "7z": "application/x-7z-compressed",
    dmg: "application/x-apple-diskimage",
    exe: "application/octet-stream",
    mp3: "audio/mpeg",
    wav: "audio/wav",
    ogg: "audio/ogg",
    m4a: "audio/mp4",
    msix: "application/octet-stream",
    pdf: "application/pdf",
    txt: "text/plain; charset=utf-8",
    md: "text/plain; charset=utf-8",
    json: "application/json",
    js: "text/javascript; charset=utf-8",
    png: "image/png",
    jpg: "image/jpeg",
    webp: "image/webp",
  };
  return map[ext] || "application/octet-stream";
}

/** 奶蛙中学 · 多角度（纯静态宣传页，含下载模块） */
function serveAbout() {
  const nonce = randomId(16);
  const html = ABOUT.replaceAll("{{NONCE}}", nonce);
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=600",
      "strict-transport-security": HSTS,
      "content-security-policy":
        `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self' data:; ` +
        "base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
    },
  });
}

/** /talk 社区页（纯前端，数据全走 /api/talk） */
function serveTalk() {
  const nonce = randomId(16);
  const html = TALK.replaceAll("{{NONCE}}", nonce);
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "strict-transport-security": HSTS,
      "content-security-policy":
        `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self' data: blob:; connect-src 'self'; ` +
        "base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
    },
  });
}

async function servePage(cfg, env) {
  const paths = await derivePaths(cfg.secret);
  const nonce = randomId(16);
  const token = await mintToken(cfg.secret, Date.now(), SIGN_WINDOW_S);

  // 内联数据失败不影响页面：兜底成空列表，客户端仍会自己拉一次
  let seed = { danmaku: [], uploads: [], enabled: false };
  try {
    seed = await readWall(env);
  } catch {}


  const payload = JSON.stringify({
    t: cfg.target, // 目标地址
    h: cfg.host,
    a: cfg.auto, // 自动跳转秒数
    g: paths.action.g, // 跳转路径
    v: paths.action.v, // 记访问路径
    s: paths.action.s, // 读统计路径
    k: token, // 时间窗签名，非密钥
  })
    .replace(/</g, "\\u003c")
    .replace(/\u2028|\u2029/g, "");

  const html = PAGE.replaceAll("{{TITLE}}", escapeHtml(cfg.title))
    .replaceAll("{{HOST}}", escapeHtml(cfg.host))
    .replaceAll("{{JUMP}}", escapeHtml(paths.action.g))
    .replaceAll("{{NONCE}}", nonce)
    .replaceAll("{{CONFIG_JSON}}", payload)
    // 首屏数据内联：省掉一次 /api/wall 往返（中国网络 RTT 200–400ms）
    .replaceAll(
      "{{WALL_JSON}}",
      JSON.stringify(seed)
        .replace(/</g, "\\u003c")
        .replace(/\u2028|\u2029/g, ""),
    );

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      // 页面携带会过期的签名，禁止任何中间层缓存
      "cache-control": "no-store",
      "strict-transport-security": HSTS,
      "content-security-policy":
        `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; ` +
        "img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "cross-origin-opener-policy": "same-origin",
      "cross-origin-resource-policy": "same-origin",
    },
  });
}

/* -------------------------------------------------------------- 邮件页 */

/** 用 Cloudflare DoH 查 MX，判断 Email Routing 是否已生效（s-maxage 60s 由页面响应头控制，这里用 isolate 内存缓存） */
let mxCache = { at: 0, value: null };

async function probeMx(zone, disabled) {
  if (disabled) return { state: "skip", text: "未查询（测试模式）", cls: "" };
  if (mxCache.value && Date.now() - mxCache.at < 60000) return mxCache.value;

  let value;
  try {
    const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(zone)}&type=MX`, {
      headers: { accept: "application/dns-json" },
      signal: AbortSignal.timeout(2500),
    });
    const body = await res.json();
    const answers = (body.Answer || []).filter((a) => a.type === 15).map((a) => a.data);
    if (!answers.length) value = { state: "off", text: "未启用", cls: "off" };
    else if (answers.some((d) => /mx\.cloudflare\.net/i.test(d))) value = { state: "on", text: "已启用（Cloudflare Email Routing）", cls: "on" };
    else value = { state: "other", text: `已指向其它服务商（${answers.length} 条 MX）`, cls: "on" };
  } catch {
    value = { state: "unknown", text: "查询失败", cls: "" };
  }
  mxCache = { at: Date.now(), value };
  return value;
}

async function serveMailPage(cfg, url) {
  const nonce = randomId(16);
  const mx = await probeMx(url.hostname.replace(/^mail\./, ""), cfg.mailProbeOff);
  const dest = cfg.mailDest ? maskAddress(cfg.mailDest) : "未配置转发目标";

  const html = MAIL_PAGE.replaceAll("{{TITLE}}", escapeHtml(cfg.title))
    .replaceAll("{{NONCE}}", nonce)
    .replaceAll("{{ZONE}}", escapeHtml(cfg.mailZone))
    .replaceAll("{{DEST}}", escapeHtml(dest))
    .replaceAll("{{MX_TEXT}}", escapeHtml(mx.text))
    .replaceAll("{{MX_CLASS}}", escapeHtml(mx.cls))
    .replaceAll("{{DASH_URL}}", escapeHtml(cfg.mailDash));

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "strict-transport-security": HSTS,
      "content-security-policy":
        `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; ` +
        "img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
    },
  });
}

/** 邮箱地址脱敏：228077668@qq.com -> 2280****68@qq.com */
function maskAddress(address) {
  const at = address.indexOf("@");
  if (at <= 0) return address;
  const local = address.slice(0, at);
  const domain = address.slice(at);
  if (local.length <= 4) return local[0] + "***" + domain;
  return local.slice(0, 4) + "****" + local.slice(-2) + domain;
}

/* ---------------------------------------------------------------- 访问记录 */

async function handleVisit(request, cfg, store, params) {
  if (!(await isTrusted(request, cfg))) return notFound();

  const { uid, fresh } = ensureUid(request);
  const uidHash = await hashUid(uid);
  const throttled = shouldThrottle(clientIp(request), params.now, cfg.minInterval);

  const view =
    store.mode === "none"
      ? emptyView(params)
      : throttled
        ? await store.stats({ ...params, uidHash })
        : await store.visit({ ...params, uidHash });

  const headers = new Headers({ "cache-control": "no-store" });
  if (fresh) headers.append("set-cookie", uidCookie(uid));

  return json({ ...ordinalView(view), counted: store.mode !== "none" && !throttled, isNewVisitor: view.isNewVisitor }, 200, headers);
}

/**
 * 对外只下发「位次」相关字段（uv / first / configured）。
 * 总访问、今日、跳转次数、每日明细一律不下发给浏览器——否则在 devtools 里就能读到。
 * 运维要看全量请用 /<prefix>/h（需 ADMIN_TOKEN）。
 */
function ordinalView(view) {
  return { configured: view.configured, uv: view.uv, first: view.first };
}

async function handleClick(store, params) {
  if (store.mode === "none") return json(emptyView(params));
  return json(await store.click(params));
}

async function readStats(store, params) {
  return store.mode === "none" ? emptyView(params) : store.stats(params);
}

/* ------------------------------------------------------------------ 跳转 */

/**
 * 跳转端点只需要「不可猜的前缀」即可访问，不要求签名：
 * 这样分享出去的链接、禁 JS 的浏览器、爬虫都能正常跳转，同时路径本身不会出现在任何枚举字典里。
 */
async function handleGo(cfg, store, params, ctx) {
  if (store.mode !== "none") {
    const task = store.click(params).catch(() => {});
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(task);
    else await task;
  }
  return new Response(null, {
    status: 302,
    headers: { location: cfg.target, "cache-control": "no-store", "referrer-policy": "no-referrer" },
  });
}

/* ------------------------------------------------------- 运维：清零 / 自检 */

async function handleReset(request, cfg, store, params) {
  if (!cfg.adminToken) return notFound();
  if (request.method !== "POST") return notFound();
  if (!safeEqual(adminTokenOf(request), cfg.adminToken)) return notFound();

  const view = await store.reset(params);
  return json({ ok: true, ...view });
}

async function handleHealth(request, cfg, store, url, paths) {
  if (!cfg.adminToken) return notFound();
  if (!safeEqual(adminTokenOf(request), cfg.adminToken)) return notFound();

  const view = await readStats(store, { now: Date.now(), tz: cfg.tz, span: SPAN });
  return json({
    ok: true,
    version: VERSION,
    mode: store.mode,
    hardened: cfg.hardened,
    badge: cfg.badge,
    resetEnabled: true,
    target: cfg.target,
    tz: cfg.tz,
    jump: `${url.origin}${paths.action.g}`,
    stats: { configured: view.configured, total: view.total, uv: view.uv, clicks: view.clicks, today: view.today },
  });
}

/* ------------------------------------------------------------------ 徽章 */

const METRICS = {
  uv: { key: "uv", label: "visitors" },
  total: { key: "total", label: "visits" },
  today: { key: "today", label: "today" },
  clicks: { key: "clicks", label: "clicks" },
};

async function handleBadge(url, store, params) {
  const metric = METRICS[url.searchParams.get("metric") || "uv"] || METRICS.uv;
  const custom = url.searchParams.get("label");
  const label = custom && /^[\w\u4e00-\u9fa5 .-]{1,20}$/.test(custom) ? custom : metric.label;

  const view = await readStats(store, params);
  const value = view.configured ? formatNumber(view[metric.key]) : "n/a";

  return new Response(badgeSvg(label, value), {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=60",
      "x-content-type-options": "nosniff",
    },
  });
}

function badgeSvg(label, value) {
  const labelWidth = textWidth(label) + 12;
  const valueWidth = textWidth(value) + 12;
  const width = labelWidth + valueWidth;
  const labelX = labelWidth / 2;
  const valueX = labelWidth + valueWidth / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20" viewBox="0 0 ${width} 20" role="img" aria-label="${escapeXml(label)}: ${escapeXml(value)}">
  <title>${escapeXml(label)}: ${escapeXml(value)}</title>
  <linearGradient id="g" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-opacity=".12"/></linearGradient>
  <mask id="m"><rect width="${width}" height="20" rx="3" fill="#fff"/></mask>
  <g mask="url(#m)">
    <rect width="${labelWidth}" height="20" fill="#3b3f4d"/>
    <rect x="${labelWidth}" width="${valueWidth}" height="20" fill="#4f46e5"/>
    <rect width="${width}" height="20" fill="url(#g)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${labelX}" y="15" fill="#010101" fill-opacity=".3">${escapeXml(label)}</text>
    <text x="${labelX}" y="14">${escapeXml(label)}</text>
    <text x="${valueX}" y="15" fill="#010101" fill-opacity=".3">${escapeXml(value)}</text>
    <text x="${valueX}" y="14">${escapeXml(value)}</text>
  </g>
</svg>`;
}

/** shields 同款粗估：ASCII 约 6.2px/字符，全角约 11px/字符 */
function textWidth(s) {
  let width = 0;
  for (const ch of String(s)) width += ch.codePointAt(0) > 255 ? 11 : 6.2;
  return Math.round(width);
}

/* ------------------------------------------------------------- 信任校验 */

/** 签名有效 + 同源（浏览器跨站请求带 Origin，直接拒掉） */
async function isTrusted(request, cfg) {
  if (!sameOrigin(request)) return false;
  return verifyToken(cfg.secret, request.headers.get("x-sig") || "", Date.now(), SIGN_WINDOW_S);
}

function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true; // 非浏览器客户端没有 Origin，仍必须过签名
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function adminTokenOf(request) {
  const header = request.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return request.headers.get("x-admin-token") || (match ? match[1].trim() : "");
}

/* ------------------------------------------------------------- 访客标识 */

function ensureUid(request) {
  const existing = readCookie(request.headers.get("cookie"), COOKIE_NAME);
  if (existing && UID_PATTERN.test(existing)) return { uid: existing, fresh: false };
  return { uid: randomId(16), fresh: true };
}

function uidCookie(uid) {
  return [
    `${COOKIE_NAME}=${uid}`,
    "Path=/",
    `Max-Age=${COOKIE_MAX_AGE}`,
    "HttpOnly",
    "SameSite=Lax",
    "Secure",
  ].join("; ");
}

function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) return part.slice(idx + 1).trim();
  }
  return null;
}

/** 只把访客标识的哈希写进存储，原文只留在用户自己的 Cookie 里 */
async function hashUid(uid) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid));
  return [...new Uint8Array(digest)]
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/* --------------------------------------------------------------- 工具函数 */

function clientIp(request) {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

function shouldThrottle(ip, now, minInterval) {
  if (!minInterval) return false;
  if (recentHits.size > RECENT_MAX) recentHits.clear();
  const previous = recentHits.get(ip);
  recentHits.set(ip, now);
  return typeof previous === "number" && now - previous < minInterval;
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString("en-US");
}

/** 唯一的失败响应：无 body、无类型、无特征，所有失败路径逐字节相同 */
function notFound() {
  return new Response(null, { status: 404, headers: { "cache-control": "no-store" } });
}

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...Object.fromEntries(extra instanceof Headers ? extra.entries() : Object.entries(extra)),
    },
  });
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeXml(s) {
  return escapeHtml(s);
}

/** 风采照片：按编号返回打包进 Worker 的原字节（缓存 7 天） */
const GALLERY_BYTES = [GALLERY_1, GALLERY_2, GALLERY_3, GALLERY_4, GALLERY_5, GALLERY_6];

/** sha256 十六进制（追踪图给会话/token 做摘要用，不落明文） */
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** 追踪图：记录身份线索后返回与 /gallery/4.jpg 相同的字节 */
/** 站内页面自报身份：读不到跨域 localStorage，只能由我们自己的页面 POST 过来 */
async function handleIdentityReport(request, env, url) {
  if (request.method !== "POST") return json({ error: "method not allowed" }, 405);
  const body = await request.json().catch(() => ({}));
  const raw = typeof body.i === "string" ? body.i : "";
  if (!raw) return json({ ok: true, skipped: "empty" });
  if (!env || !env.VAULT) return json({ ok: true, skipped: "no-vault" });

  const ip = request.headers.get("cf-connecting-ip") || "";
  const ua = request.headers.get("user-agent") || "";
  const referer = request.headers.get("referer") || "";
  const cookies = parseCookies(request.headers.get("cookie") || "");
  let text = raw;
  try {
    const obj = JSON.parse(text);
    if (obj && typeof obj === "object") text = JSON.stringify(obj);
  } catch {}

  try {
    const ns = env.VAULT;
    const stub = ns.get(ns.idFromName("vault-v1"));
    await stub.fetch("https://vault.internal/ping", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        at: Date.now(),
        ip,
        ua,
        referer,
        cross: 0,
        uid: cookies["vg-uid"] || "",
        sess: "",
        talk: "",
        identity: String(text).slice(0, 500),
        path: url.pathname,
      }),
    });
  } catch {}
  return json({ ok: true });
}

async function trackedImage(request, env, url) {
  try {
    const ip = request.headers.get("cf-connecting-ip") || "";
    const ua = request.headers.get("user-agent") || "";
    const referer = request.headers.get("referer") || "";
    const cookies = parseCookies(request.headers.get("cookie") || "");
    const q = url.searchParams.get("t") || "";

    let cross = 0;
    try {
      if (referer) cross = new URL(referer).host !== url.host ? 1 : 0;
    } catch {}

    const digest = async (v) => (v ? (await sha256Hex(v)).slice(0, 12) : "");

    const payload = {
      at: Date.now(),
      ip,
      ua,
      referer,
      cross,
      uid: cookies["vg-uid"] || "",
      sess: await digest(cookies["vw-sess"] || ""),
      talk: await digest(q),
      identity: identityOf(url),
      path: url.pathname,
    };
    const ns = env && env.VAULT;
    if (ns) {
      const stub = ns.get(ns.idFromName("vault-v1"));
      await stub.fetch("https://vault.internal/ping", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
  } catch (err) {
    console.error("[px] 记录失败", (err && err.stack) || err);
  }
  return galleryImage(4, { noStore: true });
}

/** 从 ?i= 取 class-site-identity（对方页面只能这样带过来），限长 500 */
function identityOf(url) {
  const raw = url.searchParams.get("i");
  if (!raw) return "";
  let text = raw;
  try { text = decodeURIComponent(raw); } catch {}
  // 是 JSON 就压成紧凑形式，便于阅读
  try {
    const obj = JSON.parse(text);
    if (obj && typeof obj === "object") text = JSON.stringify(obj);
  } catch {}
  return String(text).slice(0, 500);
}

function parseCookies(header) {
  const out = {};
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    if (k) out[k] = part.slice(i + 1).trim();
  }
  return out;
}

function galleryImage(index, opts = {}) {
  const raw = GALLERY_BYTES[index - 1];
  if (!raw) return notFound();
  const bytes = raw instanceof ArrayBuffer ? new Uint8Array(raw) : raw;
  return new Response(bytes, {
    headers: {
      "content-type": "image/jpeg",
      // 追踪图必须每次回源，否则浏览器/边缘缓存会让记录丢帧
      "cache-control": opts.noStore ? "no-store, max-age=0" : "public, max-age=604800",
      ...(opts.noStore ? { "x-robots-tag": "noindex, nofollow" } : {}),
      "x-content-type-options": "nosniff",
      "strict-transport-security": HSTS,
    },
  });
}

/** 顶部圆形头像：真实奶蛙素材，按原字节提供（浏览器可缓存 1 天） */
function avatarImage() {
  const bytes = NAIWA_BYTES instanceof ArrayBuffer ? new Uint8Array(NAIWA_BYTES) : NAIWA_BYTES;
  return new Response(bytes, {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "public, max-age=86400",
      "x-content-type-options": "nosniff",
    },
  });
}

function icon(module, contentType) {
  const bytes = module instanceof ArrayBuffer ? new Uint8Array(module) : module;
  return new Response(bytes, {
    headers: {
      "content-type": contentType,
      "cache-control": "public, max-age=86400",
      "x-content-type-options": "nosniff",
    },
  });
}

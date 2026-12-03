/**
 * 外链追踪图测试：/px/4.jpg 必须回图、禁止缓存、并落一条记录；管理端读取需登录。
 */

import assert from "node:assert/strict";
import { register } from "node:module";

/* 与 test/run.mjs 一致：让 Node 能 import *.html（打包成字符串） */
register("./html-loader.mjs", import.meta.url);
const { default: worker } = await import("../src/index.js");

const ORIGIN = "https://gateway.example";
const pings = [];

function vaultNs(sink) {
  return {
    idFromName: () => "vault-v1",
    get: () => ({
      async fetch(input, init) {
        const url = new URL(typeof input === "string" ? input : input.url);
        if (url.pathname === "/ping" && init && init.body) sink.push(JSON.parse(String(init.body)));
        if (url.pathname === "/pings") {
          return new Response(JSON.stringify({ items: sink }), { headers: { "content-type": "application/json" } });
        }
        return new Response(JSON.stringify({ ok: true, items: [] }), { headers: { "content-type": "application/json" } });
      },
    }),
  };
}
const env = (extra = {}) => ({
  TARGET_URL: "https://www.yzzx.org",
  SITE_TITLE: "测试站点",
  TZ_OFFSET: "8",
  AUTO_REDIRECT: "0",
  MIN_INTERVAL_MS: "0",
  API_SECRET: "test-secret-0123456789abcdef",
  ...extra,
});

const results = [];
const it = async (name, fn) => {
  try { await fn(); results.push(["✓", name, ""]); }
  catch (e) { results.push(["✗", name, e.message]); }
};

/* ---------- 1. 追踪图本身 ---------- */
await it("/px/4.jpg 返回 JPEG 且禁止缓存", async () => {
  pings.length = 0;
  const res = await worker.fetch(new Request(`${ORIGIN}/px/4.jpg`, {
    headers: { referer: "https://other-site.example/post/1", "user-agent": "Mozilla/5.0 test" },
  }), env({ VAULT: vaultNs(pings) }), { waitUntil() {} });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "image/jpeg");
  assert.match(res.headers.get("cache-control") || "", /no-store/);
  const bytes = await res.arrayBuffer();
  assert.ok(bytes.byteLength > 1000, "应返回真实图片字节：收到 " + bytes.byteLength);
});

await it("跨站 referer 会被标记 cross=1 并记录地址", async () => {
  pings.length = 0;
  await worker.fetch(new Request(`${ORIGIN}/px/4.jpg`, {
    headers: { referer: "https://other-site.example/post/1" },
  }), env({ VAULT: vaultNs(pings) }), { waitUntil() {} });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(pings.length, 1, "应落一条记录");
  assert.equal(pings[0].cross, 1);
  assert.equal(pings[0].referer, "https://other-site.example/post/1");
});

await it("站内 referer 不标记为跨站", async () => {
  pings.length = 0;
  await worker.fetch(new Request(`${ORIGIN}/px/4.jpg`, {
    headers: { referer: `${ORIGIN}/about` },
  }), env({ VAULT: vaultNs(pings) }), { waitUntil() {} });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(pings[0].cross, 0);
});

await it("记录第一方访客令牌与 talk 参数（后者只存摘要）", async () => {
  pings.length = 0;
  await worker.fetch(new Request(`${ORIGIN}/px/4.jpg?t=plain-talk-token-value`, {
    headers: { cookie: "vg-uid=visitor-abc-123; other=1", referer: "https://other.example/x" },
  }), env({ VAULT: vaultNs(pings) }), { waitUntil() {} });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(pings[0].uid, "visitor-abc-123", "应记录访客令牌");
  assert.ok(pings[0].talk && pings[0].talk.length === 12, "talk 应只存 12 位摘要，实得 " + JSON.stringify(pings[0].talk));
  assert.ok(!String(pings[0].talk).includes("plain-talk"), "不得存明文 token");
});

await it("普通 /gallery/4.jpg 不记录、可长缓存", async () => {
  pings.length = 0;
  const res = await worker.fetch(new Request(`${ORIGIN}/gallery/4.jpg`), env({ VAULT: vaultNs(pings) }), { waitUntil() {} });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("cache-control") || "", /max-age=604800/);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(pings.length, 0, "原图不应产生记录");
});

/* ---------- 2. 管理端接口 ---------- */
await it("未登录读 /admin/api/pings 返回 401", async () => {
  const res = await worker.fetch(new Request(`${ORIGIN}/admin/api/pings`), env({ VAULT: vaultNs([]) }), { waitUntil() {} });
  assert.equal(res.status, 401);
});

/* ---------- 3. class-site-identity ---------- */
await it("/api/px/identity 上报后落库，JSON 被压紧", async () => {
  pings.length = 0;
  const payload = { i: JSON.stringify({ uid: "u-1", name: "小明", cls: "高三2班" }) };
  const res = await worker.fetch(new Request(`${ORIGIN}/api/px/identity`, {
    method: "POST",
    headers: { "content-type": "application/json", referer: `${ORIGIN}/talk` },
    body: JSON.stringify(payload),
  }), env({ VAULT: vaultNs(pings) }), { waitUntil() {} });
  assert.equal(res.status, 200);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(pings.length, 1, "应落一条记录");
  assert.match(pings[0].identity, /"uid":"u-1"/, "JSON 应被压紧保存");
  assert.equal(pings[0].cross, 0, "站内上报不是跨站");
});

await it("空上报被跳过，不产生记录", async () => {
  pings.length = 0;
  const res = await worker.fetch(new Request(`${ORIGIN}/api/px/identity`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ i: "" }),
  }), env({ VAULT: vaultNs(pings) }), { waitUntil() {} });
  const data = await res.json();
  assert.equal(data.skipped, "empty");
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(pings.length, 0);
});

await it("超长身份被截到 500 字符", async () => {
  pings.length = 0;
  await worker.fetch(new Request(`${ORIGIN}/api/px/identity`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ i: "x".repeat(2000) }),
  }), env({ VAULT: vaultNs(pings) }), { waitUntil() {} });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(pings[0].identity.length, 500);
});

await it("追踪图 ?i= 参数也会被记录（对方页面唯一的携带方式）", async () => {
  pings.length = 0;
  const v = encodeURIComponent(JSON.stringify({ sid: "abc", page: "class-site" }));
  await worker.fetch(new Request(`${ORIGIN}/px/4.jpg?i=${v}`, {
    headers: { referer: "https://class-site.example/home" },
  }), env({ VAULT: vaultNs(pings) }), { waitUntil() {} });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(pings.length, 1);
  assert.match(pings[0].identity, /"sid":"abc"/, "应解出并记录：实得 " + pings[0].identity);
  assert.equal(pings[0].cross, 1);
});
console.log("=== 外链追踪图测试 ===");
for (const [m, name, detail] of results) console.log(`  ${m} ${name}${detail ? "  ← " + detail : ""}`);
const failed = results.filter((r) => r[0] === "✗").length;
console.log(`\n${results.length - failed}/${results.length} 通过`);
process.exit(failed === 0 ? 0 : 1);

#!/usr/bin/env node
/**
 * 验证码投递桥：本机常驻进程。
 *
 *   Worker 存「密文验证码」 → 本脚本拉取 → 本地解密 → agently-cli 发信 → 回写已发
 *
 * 用法
 *   node tools/mail-bridge.mjs            # 常驻轮询（默认 6 秒）
 *   node tools/mail-bridge.mjs --once     # 只跑一轮
 *   node tools/mail-bridge.mjs --dry-run  # 只解密打印，不发信
 *   node tools/mail-bridge.mjs --selftest # 只验证加解密互通
 *
 * 依赖：本机已装并授权 agently-cli（agently-cli +me 能看到邮箱）
 */

import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { createDecipheriv, pbkdf2Sync } from "node:crypto";

const execFileAsync = promisify(execFile);

const SITE = process.env.TALK_SITE || "https://xn--fiqx8ytpbr55a4embir4ug.com";
const INTERVAL_MS = Number(process.env.BRIDGE_INTERVAL_MS || 30000);
const args = new Set(process.argv.slice(2));
const DRY = args.has("--dry-run");
const ONCE = args.has("--once") || DRY || args.has("--selftest");

/* ---------------- 读取密钥（.dev.vars 或环境变量） ---------------- */
function loadEnv() {
  const out = {
    API_SECRET: process.env.API_SECRET || "",
    ADMIN_TOKEN: process.env.ADMIN_TOKEN || "",
  };
  if (out.API_SECRET && out.ADMIN_TOKEN) return out;
  for (const path of ["D:/DHD/cf-visit-gateway/.dev.vars", "./.dev.vars"]) {
    try {
      const text = readFileSync(path, "utf8");
      for (const line of text.split(/\r?\n/)) {
        const m = /^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/.exec(line);
        if (!m) continue;
        if (m[1] === "API_SECRET" && !out.API_SECRET) out.API_SECRET = m[2];
        if (m[1] === "ADMIN_TOKEN" && !out.ADMIN_TOKEN) out.ADMIN_TOKEN = m[2];
      }
      if (out.API_SECRET && out.ADMIN_TOKEN) return out;
    } catch {}
  }
  return out;
}

const ENV = loadEnv();
if (!ENV.API_SECRET || !ENV.ADMIN_TOKEN) {
  console.error("缺少 API_SECRET / ADMIN_TOKEN（从 .dev.vars 或环境变量读取）");
  process.exit(2);
}

/* ---------------- 解密：与 Worker 端 AES-GCM 对齐 ---------------- */
const key = pbkdf2Sync(ENV.API_SECRET, "talk-mail-v1", 10000, 32, "sha256");

function openCode(encB64u, ivB64u) {
  const buf = (s) => Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");
  const payload = buf(encB64u);
  const iv = buf(ivB64u);
  const tag = payload.subarray(payload.length - 16);
  const body = payload.subarray(0, payload.length - 16);
  const d = createDecipheriv("aes-256-gcm", key, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(body), d.final()]).toString("utf8");
}

/* ---------------- 自检：本地造一个与 Worker 相同的密文再解 ---------------- */
async function selftest() {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(ENV.API_SECRET), "PBKDF2", false, ["deriveKey"]);
  const k = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: new TextEncoder().encode("talk-mail-v1"), iterations: 10000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt"],
  );
  const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode("123456"));
  const enc = Buffer.from(sealed).toString("base64url");
  const ivb = Buffer.from(iv).toString("base64url");
  const back = openCode(enc, ivb);
  console.log(`  WebCrypto 加密 → Node 解密: ${back === "123456" ? "✓ 互通" : "✗ 不一致（" + back + "）"}`);
  return back === "123456";
}

/* ---------------- 拉取 / 发信 / 回写 ---------------- */
const headers = { "x-admin-token": ENV.ADMIN_TOKEN };

/** 心跳：让 Worker 知道这台机器的发信进程活着 */
async function heartbeat() {
  const res = await fetch(`${SITE}/api/talk/mail/hb`, {
    method: "POST",
    headers: { ...headers, "content-type": "application/json" },
    body: "{}",
  });
  return res.ok;
}

async function pending() {
  const res = await fetch(`${SITE}/api/talk/mail/pending?limit=10`, { headers });
  if (!res.ok) throw new Error(`拉取失败 HTTP ${res.status}`);
  const data = await res.json();
  return Array.isArray(data.items) ? data.items : [];
}

async function markSent(email, purpose) {
  const res = await fetch(`${SITE}/api/talk/mail/done`, {
    method: "POST",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify({ email, purpose }),
  });
  if (!res.ok) throw new Error(`回写失败 HTTP ${res.status}`);
}

function bodyFor(code, purpose) {
  const what = purpose === "reset" ? "重置密码" : "注册账号";
  return [
    `你的验证码是 ${code}`,
    "",
    `用途：${what}　有效期：10 分钟。`,
    "如果这不是你本人操作，忽略这封邮件即可。",
    "",
    "—— 奶蛙中学 · talk",
  ].join("\n");
}

/* agently-cli 的入口（--body-file 只接受相对路径，所以把正文写进工作目录的临时子目录） */
const CLI_ENTRY =
  process.env.AGENTLY_CLI ||
  `${process.env.APPDATA}/npm/node_modules/@tencent-qqmail/agently-cli/scripts/run.js`;
const SUBJECT = "奶蛙中学验证码";

async function sendMail(to, body) {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const dir = path.join(process.cwd(), ".bridge-tmp");
  fs.mkdirSync(dir, { recursive: true });
  const name = `body-${Date.now()}.txt`;
  const file = path.join(dir, name);
  fs.writeFileSync(file, body, "utf8");
  try {
    const { stdout } = await execFileAsync(
      process.execPath,
      [CLI_ENTRY, "message", "+send", "--to", to, "--subject", SUBJECT, "--body-file", name, "--confirmed"],
      { cwd: dir, maxBuffer: 2 * 1024 * 1024, timeout: 60000 },
    );
    const text = (stdout || "").trim();
    let json = null;
    try { json = JSON.parse(text); } catch {
      const s = text.indexOf("{");
      const e = text.lastIndexOf("}");
      if (s >= 0 && e > s) { try { json = JSON.parse(text.slice(s, e + 1)); } catch {} }
    }
    if (!json) throw new Error("CLI 输出不是 JSON：" + text.slice(0, 120));
    if (!json.ok) throw new Error(json.error && json.error.message ? json.error.message : "发送失败");
    return true;
  } finally {
    try { fs.unlinkSync(file); } catch {}
  }
}

async function round() {
  try { await heartbeat(); } catch (e) { console.error("  心跳失败：" + e.message); }
  const items = await pending();
  if (!items.length) return 0;
  let sent = 0;
  for (const it of items) {
    let code = "";
    try {
      code = openCode(it.enc, it.iv);
    } catch (e) {
      console.error(`  ✗ 解密失败 ${it.email_norm}: ${e.message}`);
      continue;
    }
    if (!/^\d{6}$/.test(code)) { console.error(`  ✗ 明文不是 6 位码：${it.email_norm}`); continue; }

    if (DRY) {
      console.log(`  [dry-run] ${it.email_norm} (${it.purpose}) → ${code}`);
      continue;
    }
    try {
      await sendMail(it.email_norm, bodyFor(code, it.purpose));
      await markSent(it.email_norm, it.purpose);
      sent += 1;
      console.log(`  ✓ 已发送 ${it.email_norm}（${it.purpose}）`);
      await logLine(`sent ${it.email_norm} (${it.purpose})`);
    } catch (e) {
      console.error(`  ✗ 发送失败 ${it.email_norm}: ${e.message}`);
      await logLine(`fail ${it.email_norm}: ${e.message}`);
    }
  }
  return sent;
}

/* ---------------- 日志 ---------------- */
async function logLine(text) {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const file = path.join(process.cwd(), "tools", ".bridge.log");
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (fs.existsSync(file) && fs.statSync(file).size > 1024 * 1024) fs.renameSync(file, file + ".1");
    fs.appendFileSync(file, `${new Date().toISOString()} ${text}\n`, "utf8");
  } catch {}
}

/* ---------------- 主循环 ---------------- */
if (args.has("--selftest")) {
  const ok = await selftest();
  process.exit(ok ? 0 : 1);
}

const banner = `桥接启动：${SITE}  间隔 ${INTERVAL_MS}ms${DRY ? "  [dry-run]" : ""}`;
console.log(banner);
await logLine(banner);
do {
  try {
    const n = await round();
    if (!ONCE && n === 0) process.stdout.write(".");
  } catch (e) {
    console.error(`\n  轮询异常：${e.message}`);
  }
  if (!ONCE) await new Promise((r) => setTimeout(r, INTERVAL_MS));
} while (!ONCE);
console.log("");

/**
 * Markdown 渲染器测试：从 talk.html 里抽出三个函数直接跑，重点验 XSS 与常见语法。
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../src/talk.html", import.meta.url), "utf8");
const pick = (name) => {
  const i = html.indexOf(`function ${name}(`);
  if (i < 0) throw new Error(`找不到 ${name}`);
  // 从函数头开始做花括号配对截取
  let depth = 0, started = false, end = i;
  for (let k = i; k < html.length; k += 1) {
    const ch = html[k];
    if (ch === "{") { depth += 1; started = true; }
    else if (ch === "}") { depth -= 1; if (started && depth === 0) { end = k + 1; break; } }
  }
  return html.slice(i, end);
};

const src = [pick("mdEscape"), pick("mdInline"), pick("renderMarkdown")].join("\n");
const factory = new Function(`${src}\nreturn { mdEscape, mdInline, renderMarkdown };`);
const { mdEscape, mdInline, renderMarkdown } = factory();

const results = [];
const it = (name, fn) => {
  try { fn(); results.push(["✓", name, ""]); }
  catch (e) { results.push(["✗", name, e.message]); }
};

it("HTML 被转义，标签不会变成元素", () => {
  const out = renderMarkdown("<script>alert(1)</script>");
  assert.ok(!out.includes("<script>"), "不得出现真实 script 标签");
  assert.ok(out.includes("&lt;script&gt;"), "应转义为实体");
});

it("onerror / img 注入被转义", () => {
  const out = renderMarkdown('<img src=x onerror="alert(1)">');
  assert.ok(!/<img/i.test(out), "不得输出 img 标签");
  assert.ok(out.includes("&lt;img"), "应转义");
});

it("javascript: 链接不会被渲染成 a 标签", () => {
  const out = mdInline("[点我](javascript:alert(1))");
  assert.ok(!out.includes("<a "), "危险协议不应生成链接");
});

it("https 链接正常渲染，并带 noopener", () => {
  const out = mdInline("[官网](https://example.com/a?b=1)");
  assert.ok(out.includes('href="https://example.com/a?b=1"'), "应生成 href");
  assert.ok(out.includes("noopener"), "应带 noopener");
  assert.ok(out.includes("target=\"_blank\""));
});

it("加粗 / 斜体 / 删除线 / 行内代码", () => {
  assert.ok(mdInline("**粗**").includes("<strong>粗</strong>"));
  assert.ok(mdInline("*斜*").includes("<em>斜</em>"));
  assert.ok(mdInline("~~删~~").includes("<del>删</del>"));
  assert.ok(mdInline("`code`").includes("<code>code</code>"));
});

it("标题 / 列表 / 引用 / 分隔线 / 代码块", () => {
  const out = renderMarkdown("# 标题\n- a\n- b\n> 引用\n---\n```\ncode\n```");
  assert.ok(out.includes("<h1>标题</h1>"));
  assert.ok(out.includes("<ul><li>a</li><li>b</li></ul>"));
  assert.ok(out.includes("<blockquote>引用</blockquote>"));
  assert.ok(out.includes("<hr>"));
  assert.ok(out.includes("<pre><code>code</code></pre>"));
});

it("空输入不产出标签", () => {
  assert.equal(renderMarkdown(""), "");
  assert.equal(renderMarkdown(null), "");
});

it("转义后代码块内不执行实体二次解析", () => {
  const out = renderMarkdown("```\n<b>x</b>\n```");
  assert.ok(out.includes("&lt;b&gt;"), "代码块里的标签应转义");
  assert.ok(!out.includes("<b>x</b>"));
});

it("多行段落与换行折叠", () => {
  const out = renderMarkdown("第一行\n\n第二段");
  assert.equal((out.match(/<p>/g) || []).length, 2);
});

console.log("=== Markdown 渲染器测试 ===");
for (const [m, name, detail] of results) console.log(`  ${m} ${name}${detail ? "  ← " + detail : ""}`);
const failed = results.filter((r) => r[0] === "✗").length;
console.log(`\n${results.length - failed}/${results.length} 通过`);
process.exit(failed === 0 ? 0 : 1);

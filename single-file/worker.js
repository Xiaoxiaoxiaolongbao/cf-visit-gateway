/*
 * cf-visit-gateway —— 单文件版（自动生成，请勿手动编辑）
 * 由 scripts/build-single.mjs 从 src/ 打包而来，重新生成：npm run build:single
 *
 * 部署（无需命令行）：
 *   1. Cloudflare Dashboard → Workers & Pages → 创建 Worker，粘贴本文件全部内容
 *   2. 左侧「存储和数据库」→ KV → 创建命名空间（如 cf-visit-gateway）
 *   3. 回到 Worker → 设置 → 绑定 → KV 命名空间，变量名必须填 VISITS
 *   4. 按需添加环境变量 TARGET_URL / SITE_TITLE / TZ_OFFSET / AUTO_REDIRECT
 *
 * 注意：单文件版只能使用 KV 后端（近似计数）。需要精确计数请用
 * wrangler 部署主项目（Durable Object 后端）。
 */
var __toBinary = Uint8Array.fromBase64 || /* @__PURE__ */ (() => {
  var table = new Uint8Array(128);
  for (var i = 0; i < 64; i++) table[i < 26 ? i + 65 : i < 52 ? i + 71 : i < 62 ? i - 4 : i * 4 - 205] = i;
  return (base64) => {
    var n = base64.length, bytes = new Uint8Array((n - (base64[n - 1] == "=") - (base64[n - 2] == "=")) * 3 / 4 | 0);
    for (var i2 = 0, j = 0; i2 < n; ) {
      var c0 = table[base64.charCodeAt(i2++)], c1 = table[base64.charCodeAt(i2++)];
      var c2 = table[base64.charCodeAt(i2++)], c3 = table[base64.charCodeAt(i2++)];
      bytes[j++] = c0 << 2 | c1 >> 4;
      bytes[j++] = c1 << 4 | c2 >> 2;
      bytes[j++] = c2 << 6 | c3;
    }
    return bytes;
  };
})();

// src/page.html
var page_default = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<title>{{TITLE}}</title>
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/favicon.png" sizes="64x64">
<style nonce="{{NONCE}}">
  /* ---- 主题令牌：默认 = 黑 ---- */
  :root, :root[data-theme="noir"] {
    --black: #050506;                 /* 背景 */
    --paper: #f5f5f7;                 /* 主文字 */
    --ink: #8a8a8f;
    --ink-soft: #63636a;
    --hair: rgba(255, 255, 255, .085);
    --hair-strong: rgba(255, 255, 255, .16);
    --light: rgba(255, 255, 255, .13);
    --light-2: rgba(190, 205, 255, .07);
    --specular: rgba(255, 255, 255, .20);
    --sweep: rgba(255, 255, 255, .05);
    --panel: #08080a;
    --panel-shadow: rgba(0, 0, 0, .95);
    --scrim: rgba(0, 0, 0, .76);
    --btn-bg: #f5f5f7;
    --btn-fg: #0a0a0c;
    --btn-bg-hover: #ffffff;
    --hover-fill: rgba(255, 255, 255, .03);
    --sel-bg: rgba(245, 245, 247, .18);
    --sel-fg: #ffffff;
    --ok: #7ad0a0;                   /* 成功态（查询回复等） */
    --grain: .032;
    --ease: cubic-bezier(.16, 1, .3, 1);
    --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
  }

  /* ---- 灰：石墨灰底 ---- */
  :root[data-theme="graphite"] {
    --black: #1b1b1f;
    --paper: #f2f2f6;
    --ink: #a6a6ae;
    --ink-soft: #84848d;
    --hair: rgba(255, 255, 255, .10);
    --hair-strong: rgba(255, 255, 255, .21);
    --light: rgba(255, 255, 255, .14);
    --light-2: rgba(200, 205, 215, .06);
    --specular: rgba(255, 255, 255, .22);
    --sweep: rgba(255, 255, 255, .055);
    --panel: #232329;
    --panel-shadow: rgba(0, 0, 0, .90);
    --scrim: rgba(10, 10, 12, .72);
    --btn-bg: #f2f2f6;
    --btn-fg: #141418;
    --btn-bg-hover: #ffffff;
    --hover-fill: rgba(255, 255, 255, .04);
    --sel-bg: rgba(242, 242, 246, .20);
    --sel-fg: #ffffff;
    --grain: .028;
  }

  /* ---- 红白：红字、白底 ---- */
  :root[data-theme="red"] {
    --black: #ffffff;
    --paper: #b0121f;
    --ink: #b8464c;
    --ink-soft: #9a6a6e;
    --hair: rgba(176, 18, 31, .16);
    --hair-strong: rgba(176, 18, 31, .32);
    --light: rgba(176, 18, 31, .09);
    --light-2: rgba(176, 18, 31, .05);
    --specular: rgba(255, 255, 255, .55);
    --sweep: rgba(176, 18, 31, .06);
    --panel: #fffdfd;
    --panel-shadow: rgba(80, 10, 16, .25);
    --scrim: rgba(40, 4, 8, .45);
    --btn-bg: #b0121f;
    --btn-fg: #ffffff;
    --btn-bg-hover: #c61c2a;
    --hover-fill: rgba(176, 18, 31, .05);
    --sel-bg: rgba(176, 18, 31, .18);
    --sel-fg: #ffffff;
    --grain: .026;
  }

  /* ---- 牛油果绿与白：绿字、白底 ---- */
  :root[data-theme="avocado"] {
    --black: #ffffff;
    --paper: #41601a;
    --ink: #5f7f2e;
    --ink-soft: #66783f;
    --hair: rgba(65, 96, 26, .16);
    --hair-strong: rgba(65, 96, 26, .30);
    --light: rgba(101, 132, 45, .10);
    --light-2: rgba(101, 132, 45, .05);
    --specular: rgba(255, 255, 255, .52);
    --sweep: rgba(65, 96, 26, .06);
    --panel: #fdfff8;
    --panel-shadow: rgba(30, 45, 10, .22);
    --scrim: rgba(20, 28, 4, .45);
    --btn-bg: #41601a;
    --btn-fg: #ffffff;
    --btn-bg-hover: #4e7020;
    --hover-fill: rgba(65, 96, 26, .05);
    --sel-bg: rgba(65, 96, 26, .18);
    --sel-fg: #ffffff;
    --grain: .024;
  }

  *, *::before, *::after { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  ::selection { background: var(--sel-bg); color: var(--sel-fg); }

  body {
    margin: 0; min-height: 100svh; background: var(--black); color: var(--paper);
    display: flex; align-items: center; justify-content: center;
    padding: 40px 24px 36px; overflow-x: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
                 "Helvetica Neue", "PingFang SC", "Microsoft YaHei", sans-serif;
    font-size: 16px; line-height: 1.5; -webkit-font-smoothing: antialiased;
    -webkit-tap-highlight-color: transparent; text-rendering: optimizeLegibility;
  }

  /* 单一侧光：左上偏心，避免对称的「打光感」；用极慢的漂移代替循环动画的廉价感 */
  body::before {
    content: ""; position: fixed; left: 50%; top: -18vh; width: 120vw; height: 96vh;
    transform: translateX(-50%); pointer-events: none; z-index: 0;
    background:
      radial-gradient(38% 34% at 42% 12%, var(--light), transparent 68%),
      radial-gradient(60% 42% at 56% 0%, var(--light-2), transparent 72%);
    animation: drift 26s ease-in-out infinite alternate;
  }
  @keyframes drift {
    from { transform: translateX(-51%) translateY(-1.5%); }
    to { transform: translateX(-49%) translateY(1.5%); }
  }

  /* 纸感颗粒：消除大面积渐变的色带，让黑看起来有材质而不是纯色块 */
  body::after {
    content: ""; position: fixed; inset: 0; z-index: 3; pointer-events: none; opacity: var(--grain);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
  }

  main { position: relative; z-index: 1; width: min(620px, 100%); text-align: center; }

  /* 顶部分隔细线：两端渐隐，像印刷品的裁切边 */
  .seam {
    height: 1px; width: 100%; margin: 0 0 34px;
    background: linear-gradient(90deg, transparent, var(--hair-strong) 22%, var(--hair-strong) 78%, transparent);
    animation: reveal 1.1s var(--ease) both;
  }

  .kicker {
    margin: 0 0 30px; font-family: var(--mono); font-size: 10.5px; font-weight: 400;
    letter-spacing: .22em; text-transform: uppercase; color: var(--ink-soft);
    animation: reveal 1.1s .06s var(--ease) both;
  }

  /* 展陈主体：细描边圆框 + 一圈极窄的镜面高光弧 */
  .exhibit { position: relative; width: min(300px, 56vw, 34vh); margin: 0 auto; animation: reveal 1.3s .1s var(--ease) both; }
  .frame {
    position: relative; aspect-ratio: 1 / 1; border-radius: 50%; overflow: hidden;
    background: var(--hover-fill);
    box-shadow: 0 0 0 1px var(--hair-strong);
  }
  .frame .naiwa-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 1; }
  /* 镜面高光：只占左上约 1/4 的一层柔光，不做全屏 bloom */
  .frame::after {
    content: ""; position: absolute; inset: 0; z-index: 2; pointer-events: none; mix-blend-mode: screen;
    background: radial-gradient(58% 46% at 26% 12%, var(--specular), transparent 62%);
  }
  /* 22 秒一轮、5% 透明度的掠过光，慢到几乎察觉不到 */
  .frame::before {
    content: ""; position: absolute; inset: -35% -130%; z-index: 3; pointer-events: none;
    background: linear-gradient(104deg, transparent 44%, var(--sweep) 50%, transparent 56%);
    animation: pass 22s cubic-bezier(.4, 0, .2, 1) infinite;
  }
  @keyframes pass {
    0%, 34% { transform: translateX(-52%); }
    62%, 100% { transform: translateX(52%); }
  }

  /* 展签：把吐槽排成博物馆标签的样子，这是本页唯一的玩笑装置 */
  .plate {
    margin: 22px 0 0; padding: 0 0 20px;
    font-family: var(--mono); font-size: 10.5px; line-height: 1.9;
    letter-spacing: .1em; color: var(--ink-soft); text-transform: none;
  }
  .plate b { display: block; font-weight: 500; color: var(--ink); letter-spacing: .12em; }
  .plate span { display: block; }

  .headline {
    margin: 34px 0 0; font-size: 15px; font-weight: 400; letter-spacing: .02em; color: var(--ink);
    animation: reveal 1.1s .2s var(--ease) both;
  }
  .headline .num {
    display: block; margin: 6px 0 2px;
    font-size: clamp(72px, 14vw, 108px); font-weight: 500; letter-spacing: -.055em;
    line-height: 1; color: var(--paper); font-variant-numeric: tabular-nums;
    font-feature-settings: "tnum" 1;
  }
  .serial {
    margin: 18px 0 0; font-family: var(--mono); font-size: 10px; letter-spacing: .24em;
    text-transform: uppercase; color: var(--ink-soft);
    animation: reveal 1.1s .26s var(--ease) both;
  }
  .serial::before, .serial::after { content: "—"; margin: 0 10px; color: var(--hair-strong); }

  .cta-wrap { margin: 38px 0 0; animation: reveal 1.1s .32s var(--ease) both; }
  .cta {
    display: inline-flex; align-items: center; gap: 10px;
    padding: 13px 28px; border-radius: 980px; border: 0;
    background: var(--btn-bg); color: var(--btn-fg); text-decoration: none;
    font-size: 15px; font-weight: 500; letter-spacing: .01em;
    transition: background-color .25s ease, transform .25s var(--ease);
  }
  .cta:hover { background: var(--btn-bg-hover); }
  .cta:active { transform: scale(.988); }
  .cta:focus-visible { outline: 2px solid var(--hair-strong); outline-offset: 4px; }
  .cta svg { width: 13px; height: 13px; }
  .dest {
    margin: 16px 0 0; font-family: var(--mono); font-size: 10px; letter-spacing: .2em;
    text-transform: uppercase; color: var(--ink-soft);
  }

  @keyframes reveal {
    from { opacity: 0; transform: translateY(10px); filter: blur(5px); }
    to { opacity: 1; transform: none; filter: none; }
  }



  /* 主题切换：右上角，与社交图标同组 */
  .theme-btn {
    display: inline-flex; align-items: center; justify-content: center;
    width: 22px; height: 22px; padding: 0; border: 0; background: transparent;
    color: var(--ink-soft); opacity: .82; cursor: pointer;
    transition: color .2s ease, opacity .2s ease;
  }
  .theme-btn:hover { color: var(--paper); opacity: 1; }
  .theme-btn:focus-visible { outline: 1px solid var(--hair-strong); outline-offset: 3px; border-radius: 4px; }
  .theme-btn svg { display: block; width: 15px; height: 15px; }
  .theme-menu {
    position: absolute; top: 30px; right: 0; z-index: 5;
    display: flex; flex-direction: column; gap: 2px; padding: 6px;
    background: var(--panel); border: 1px solid var(--hair-strong); border-radius: 10px;
    box-shadow: 0 24px 60px -24px var(--panel-shadow);
  }
  .theme-menu[hidden] { display: none; }
  .theme-menu button {
    display: flex; align-items: center; gap: 9px; width: 100%; padding: 7px 10px;
    border: 0; border-radius: 7px; background: transparent; cursor: pointer;
    font-size: 12px; color: var(--paper); text-align: left; white-space: nowrap;
    transition: background-color .18s ease;
  }
  .theme-menu button:hover { background: var(--hover-fill); }
  .theme-menu button[aria-pressed="true"] { background: var(--hover-fill); }
  .theme-menu i { width: 13px; height: 13px; border-radius: 50%; border: 1px solid var(--hair-strong); flex: none; }
  .sw-noir { background: #0b0b0d; }
  .sw-graphite { background: #3a3a42; }
  .sw-red { background: #b0121f; }
  .sw-avocado { background: #41601a; }

  /* 右上角图标：小、灰、hover 变白 */
  .corner {
    position: fixed; top: 18px; right: 20px; z-index: 4;
    display: flex; align-items: center; gap: 14px;
    animation: reveal 1s .7s var(--ease) both;
  }
  .corner a {
    display: inline-flex; align-items: center; justify-content: center;
    width: 22px; height: 22px; color: var(--ink-soft); opacity: .82;
    transition: color .2s ease, opacity .2s ease, transform .2s var(--ease);
  }
  .corner a:hover { color: var(--paper); opacity: 1; transform: translateY(-1px); }
  .corner a:focus-visible { outline: 1px solid var(--hair-strong); outline-offset: 3px; border-radius: 4px; }
  .corner svg { display: block; width: 15px; height: 15px; }



  /* 弹幕层：只浮在头像圆框内，不挡点击 */
  .danmaku-layer {
    position: absolute; left: 50%; width: min(94vw, 600px); transform: translateX(-50%);
    top: 8%; height: 70%; z-index: 5; overflow: hidden; pointer-events: none;
  }
  .danmaku-layer span {
    position: absolute; left: 100%; top: 0; white-space: nowrap; will-change: transform;
    font-weight: 500; letter-spacing: .01em;
    animation-name: dmFloat; animation-timing-function: linear; animation-fill-mode: forwards;
    text-shadow: 0 1px 4px rgba(0, 0, 0, .62), 0 0 1px rgba(0, 0, 0, .85);
  }
  @keyframes dmFloat {
    from { transform: translateX(0) }
    to { transform: translateX(var(--dm-to, -600px)) }
  }
  /* 手动开启动效时，把动画时长从 reduced 覆盖里抢回来 */
  @media (prefers-reduced-motion: reduce) {
    html[data-dm="on"] .danmaku-layer span {
      animation-duration: var(--dm-dur, 12s) !important;
    }
  }
  html[data-dm="off"] .danmaku-layer span { animation-duration: .001ms !important; }

  /* 减少动效：不飞，静态列在带上，内容不能因为设置而消失 */
  .danmaku-layer.static {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  }
  .danmaku-layer.static span {
    position: static; left: auto; animation: none !important; opacity: .92;
    text-align: center; max-width: 100%; overflow: hidden; text-overflow: ellipsis;
  }

  /* 发送器：细线一行，克制 */
  .dm-composer {
    display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 26px 0 0;
    padding: 10px 12px; border: 1px solid var(--hair); border-radius: 12px;
    animation: reveal 1s .36s var(--ease) both;
  }
  .dm-composer input[type="text"] { flex: 1 1 140px; }
  .dm-composer input[type="text"] {
    flex: 1; min-width: 0; border: 0; background: transparent; color: var(--paper);
    font: inherit; font-size: 13px; padding: 4px 2px; outline: none;
  }
  .dm-composer input[type="text"]::placeholder { color: var(--ink-soft); }
  .dm-colors { display: flex; gap: 6px; flex: none; }
  .dm-colors button {
    width: 15px; height: 15px; padding: 0; border-radius: 50%; cursor: pointer;
    border: 1px solid var(--hair-strong); background: transparent;
    transition: transform .2s var(--ease), box-shadow .2s ease;
  }
  .dm-colors button[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--hair-strong); transform: scale(1.12); }
  .dm-size {
    flex: none; padding: 5px 10px; border-radius: 8px; cursor: pointer;
    border: 1px solid var(--hair); background: transparent; color: var(--ink);
    font-family: var(--mono); font-size: 10.5px; letter-spacing: .1em;
  }
  .dm-send {
    flex: none; padding: 7px 16px; border-radius: 980px; border: 0; cursor: pointer;
    background: var(--btn-bg); color: var(--btn-fg); font-size: 12.5px; font-weight: 500;
    transition: background-color .2s ease, opacity .2s ease;
  }
  .dm-send:hover { background: var(--btn-bg-hover); }
  .dm-send:disabled { opacity: .5; cursor: default; }
  .dm-note { margin: 8px 0 0; font-size: 10.5px; letter-spacing: .04em; color: var(--ink-soft); text-align: center; }

  /* 上传区 */
  .upload-card {
    margin: 18px 0 0; padding: 18px; border: 1px solid var(--hair); border-radius: 12px;
    animation: reveal 1s .5s var(--ease) both;
  }
  .upload-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
  .upload-head b { font-weight: 500; font-size: 13.5px; }
  .upload-head span { font-family: var(--mono); font-size: 9.5px; letter-spacing: .18em; text-transform: uppercase; color: var(--ink-soft); }
  .dropzone {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    padding: 20px; border: 1px dashed var(--hair-strong); border-radius: 10px;
    color: var(--ink); font-size: 12.5px; cursor: pointer; text-align: center;
    transition: border-color .2s ease, background-color .2s ease;
  }
  .dropzone:hover, .dropzone.over { border-color: var(--paper); background: var(--hover-fill); }
  .dropzone input { display: none; }
  .upload-note { margin: 10px 0 0; font-size: 10.5px; color: var(--ink-soft); letter-spacing: .03em; }

  /* 风采入口：细线行，像目录条目 */
  .gallery-entry {
    display: flex; align-items: center; gap: 14px; width: 100%; margin: 32px 0 0;
    padding: 15px 18px; border: 1px solid var(--hair); border-radius: 12px;
    background: transparent; color: var(--paper); cursor: pointer; text-align: left; font: inherit;
    transition: border-color .25s ease, background-color .25s ease;
    animation: reveal 1s .44s var(--ease) both;
  }
  .gallery-entry:hover { border-color: var(--hair-strong); background: var(--hover-fill); }
  a.gallery-entry { text-decoration: none; }
  a.gallery-entry .gallery-chev { transition: transform .3s var(--ease); }
  a.gallery-entry:hover .gallery-chev { transform: translateX(3px); }
  .gallery-entry:focus-visible { outline: 2px solid var(--hair-strong); outline-offset: 3px; }
  .gallery-kicker {
    flex: none; font-family: var(--mono); font-size: 9.5px; letter-spacing: .2em;
    text-transform: uppercase; color: var(--ink-soft);
  }
  .gallery-title { flex: 1; font-size: 14px; letter-spacing: .01em; }
  .gallery-title small { margin-left: 6px; font-size: 12px; color: var(--ink-soft); }
  .gallery-chev { flex: none; width: 14px; height: 14px; color: var(--ink-soft); transition: color .25s ease; }
  .gallery-entry:hover .gallery-chev { color: var(--paper); }

  /* 站长私信：与上传卡同一套骨架 */
  .msg-card {
    margin: 18px 0 0; padding: 18px; border: 1px solid var(--hair); border-radius: 12px;
    animation: reveal 1s .56s var(--ease) both;
  }
  .msg-card .upload-head { margin-bottom: 12px; }
  .msg-field {
    display: block; width: 100%; margin-bottom: 8px; padding: 10px 12px;
    border: 1px solid var(--hair); border-radius: 9px; background: rgba(255, 255, 255, .02);
    color: var(--paper); font: inherit; font-size: 13px; letter-spacing: .01em; resize: vertical;
  }
  .msg-field::placeholder { color: var(--ink-soft); }
  .msg-field:focus { outline: 2px solid var(--hair-strong); outline-offset: 1px; }
  textarea.msg-field { min-height: 84px; }
  .msg-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .msg-row .msg-field { flex: 1; min-width: 160px; margin-bottom: 0; }
  .msg-send {
    flex: none; padding: 9px 20px; border-radius: 980px; border: 0; cursor: pointer;
    background: var(--btn-bg); color: var(--btn-fg); font-size: 13px; font-weight: 500;
    transition: background-color .2s ease, opacity .2s ease;
  }
  .msg-send:hover { background: var(--btn-bg-hover); }
  .msg-send:disabled { opacity: .5; cursor: default; }
  .msg-note { margin: 10px 0 0; font-size: 10.5px; color: var(--ink-soft); letter-spacing: .03em; }
  .msg-lookup { display: flex; gap: 8px; align-items: center; margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--hair); }
  .msg-lookup .msg-field { margin-bottom: 0; }
  .msg-lookup button {
    flex: none; padding: 8px 16px; border-radius: 980px; cursor: pointer;
    border: 1px solid var(--hair-strong); background: transparent; color: var(--paper); font-size: 12.5px;
  }
  .msg-lookup button:hover { background: var(--hover-fill); }
  .msg-code {
    margin: 10px 0 0; font-family: var(--mono); font-size: 12px; letter-spacing: .1em; color: var(--paper);
  }
  .msg-code b { color: var(--ok, #7ad0a0); font-weight: 500; }
  .msg-reply {
    margin: 10px 0 0; padding: 12px 14px; border: 1px solid var(--hair); border-radius: 10px;
    background: var(--hover-fill); font-size: 12.5px; line-height: 1.8; color: var(--paper); white-space: pre-wrap;
  }
  .msg-reply span { display: block; margin-bottom: 6px; font-family: var(--mono); font-size: 9.5px; letter-spacing: .18em; text-transform: uppercase; color: var(--ink-soft); }

  /* 上传确认窗：与风采弹窗同一套语言（同一面板底色/描边/圆角/入场动画） */
  .confirm { position: fixed; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center; padding: 22px; }
  .confirm[hidden] { display: none; }
  .confirm-scrim { position: absolute; inset: 0; background: var(--scrim); }
  .confirm-panel {
    position: relative; z-index: 1; width: min(460px, 100%); max-height: 86vh; overflow-y: auto;
    padding: 24px 24px 20px; background: var(--panel); border: 1px solid var(--hair-strong);
    border-radius: 14px; box-shadow: 0 40px 120px -40px var(--panel-shadow);
    animation: reveal .45s var(--ease) both;
  }
  .confirm-kicker {
    margin: 0 0 12px; font-family: var(--mono); font-size: 9.5px; letter-spacing: .2em;
    text-transform: uppercase; color: var(--ink-soft);
  }
  .confirm-panel h2 { margin: 0 0 12px; font-size: 15px; font-weight: 500; letter-spacing: .01em; color: var(--paper); }
  .confirm-note { margin: 0 0 12px; font-size: 13px; line-height: 1.75; color: var(--paper); }
  .confirm-consent { margin: 0 0 14px; font-size: 12px; color: var(--ink-soft); }
  .linkbtn {
    border: 0; background: transparent; padding: 0; cursor: pointer;
    color: var(--paper); font: inherit; text-decoration: underline; text-underline-offset: 3px;
  }
  .linkbtn:hover { color: var(--paper); text-decoration-thickness: 2px; }
  .linkbtn:focus-visible { outline: 1px solid var(--hair-strong); outline-offset: 3px; border-radius: 3px; }
  .terms { margin: 0 0 16px; border-top: 1px solid var(--hair); padding-top: 12px; }
  .terms summary {
    cursor: pointer; font-family: var(--mono); font-size: 10px; letter-spacing: .16em;
    text-transform: uppercase; color: var(--ink-soft); list-style: none;
  }
  .terms summary::-webkit-details-marker { display: none; }
  .terms summary::before { content: "+ "; }
  .terms[open] summary::before { content: "− "; }
  .terms ol { margin: 10px 0 0; padding: 0; list-style: none; font-size: 12px; line-height: 1.8; color: var(--ink); }
  .terms li { padding: 8px 0; border-bottom: 1px solid var(--hair); }
  .terms li:last-child { border-bottom: 0; padding-bottom: 0; }
  .terms b { color: var(--paper); font-weight: 500; }
  .confirm-actions { display: flex; gap: 10px; justify-content: flex-end; }
  .confirm-actions button {
    font: inherit; font-size: 13px; padding: 9px 20px; border-radius: 980px; cursor: pointer;
    border: 1px solid var(--hair-strong); background: transparent; color: var(--paper);
    transition: background-color .2s ease, border-color .2s ease;
  }
  .confirm-actions button:hover { background: var(--hover-fill); }
  .confirm-actions button.primary {
    background: var(--btn-bg); color: var(--btn-fg); border-color: var(--btn-bg);
  }
  .confirm-actions button.primary:hover { background: var(--btn-bg-hover); border-color: var(--btn-bg-hover); }
  .confirm-actions button:focus-visible { outline: 2px solid var(--hair-strong); outline-offset: 3px; }

  /* 风采弹窗 */
  .lightbox { position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center; padding: 24px; }
  .lightbox[hidden] { display: none; }
  .lightbox-scrim { position: absolute; inset: 0; background: var(--scrim); }
  .lightbox-panel {
    position: relative; z-index: 1; width: min(760px, 100%); max-height: 86vh; overflow-y: auto;
    padding: 22px 22px 20px; background: var(--panel); border: 1px solid var(--hair-strong);
    border-radius: 14px; box-shadow: 0 40px 120px -40px var(--panel-shadow);
    animation: reveal .5s var(--ease) both;
  }
  .lightbox-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
  .lightbox-head h2 { margin: 0; font-size: 15px; font-weight: 500; letter-spacing: .01em; }
  .lightbox-close {
    width: 30px; height: 30px; border-radius: 50%; border: 1px solid var(--hair);
    background: transparent; color: var(--ink); font-size: 17px; line-height: 1; cursor: pointer;
    transition: color .2s ease, border-color .2s ease;
  }
  .lightbox-close:hover { color: var(--paper); border-color: var(--hair-strong); }
  .lightbox-group { margin-bottom: 22px; }
  .lightbox-group:last-of-type { margin-bottom: 0; }
  .lightbox-sub {
    display: flex; align-items: center; gap: 10px; margin: 0 0 10px;
    font-family: var(--mono); font-size: 9.5px; letter-spacing: .2em;
    text-transform: uppercase; color: var(--ink-soft);
  }
  .lightbox-sub::after { content: ""; flex: 1; height: 1px; background: var(--hair); }
  .lightbox-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .lightbox-empty { margin: 2px 0 0; font-size: 11.5px; color: var(--ink-soft); letter-spacing: .02em; }
  .lightbox-grid img,
  .lightbox-grid a { display: block; width: 100%; }
  .lightbox-grid img {
    aspect-ratio: 4 / 3; height: auto; object-fit: cover; border-radius: 8px;
    border: 1px solid var(--hair); background: var(--hover-fill);
  }
  .lightbox-foot { margin: 20px 0 0; font-size: 11.5px; letter-spacing: .02em; color: var(--ink-soft); text-align: center; }
  @media (max-width: 520px) {
    .lightbox { padding: 14px; }
    .lightbox-panel { padding: 16px; max-height: 90vh; }
    .lightbox-grid { grid-template-columns: repeat(2, 1fr); gap: 6px; }
  }

  /* 矮屏：压缩纵向节奏，保证主按钮始终留在首屏 */
  @media (max-height: 880px) {
    .seam { margin-bottom: 22px; }
    .kicker { margin-bottom: 18px; }
    .exhibit { width: min(250px, 46vw, 29vh); }
    .plate { margin-top: 16px; padding-bottom: 12px; font-size: 10px; line-height: 1.7; }
    .plate .detail { display: none; }
    .headline { margin-top: 22px; }
    .headline .num { font-size: clamp(54px, 9.4vh, 86px); margin: 4px 0 0; }
    .serial { display: none; }
    .cta-wrap { margin-top: 26px; }
  }
  @media (max-width: 520px) {
    body { padding: 32px 20px 28px; }
    .seam { margin-bottom: 26px; }
    .kicker { margin-bottom: 24px; letter-spacing: .16em; }
    .corner { top: 12px; right: 14px; gap: 12px; }
    .corner svg { width: 14px; height: 14px; }
    .exhibit { width: min(232px, 60vw, 30vh); }
    .danmaku-layer { width: min(96vw, 600px); top: 6%; height: 76%; }
    .plate { margin-top: 18px; padding-bottom: 16px; }
    .headline { margin-top: 26px; }
    .cta-wrap { margin-top: 30px; }
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .001ms !important;
      animation-delay: 0ms !important;
      transition-duration: .001ms !important;
    }
  }

  /* ==================================================================
     视觉精修层（放在最后，只做覆盖；逻辑与结构不变）
     ================================================================== */
  :root {
    --gap-xs: 10px; --gap-sm: 18px; --gap-md: 30px; --gap-lg: 46px;
    --radius-card: 14px;
  }

  /* 头像：白底图片不再像贴纸，用径向遮罩把边缘融进黑背景 */
  .frame {
    box-shadow:
      0 0 0 1px var(--hair-strong),
      0 40px 80px -48px rgba(0, 0, 0, .95),
      inset 0 0 0 1px rgba(255, 255, 255, .04);
  }
  .frame .naiwa-img {
    -webkit-mask-image: radial-gradient(circle at 50% 47%, #000 54%, rgba(0, 0, 0, .92) 72%, transparent 94%);
    mask-image: radial-gradient(circle at 50% 47%, #000 54%, rgba(0, 0, 0, .92) 72%, transparent 94%);
  }

  /* 静态弹幕（减少动效时）：从绝对定位的浮层改为头像下方的列表，不再盖住头像 */
  .danmaku-layer.static {
    position: relative; left: auto; top: auto; transform: none;
    width: 100%; height: auto; margin: var(--gap-sm) 0 0; overflow: visible;
    display: flex; flex-direction: column; align-items: center; gap: 6px;
  }
  .danmaku-layer.static span {
    position: static; left: auto; animation: none !important;
    max-width: 100%; padding: 4px 12px; border-radius: 999px;
    border: 1px solid var(--hair); background: rgba(255, 255, 255, .025);
    font-size: 12px !important; letter-spacing: .04em; opacity: .9;
    text-shadow: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }

  /* 展签与分隔：统一节奏 */
  .plate { margin: var(--gap-sm) 0 0; line-height: 2.05; }
  .plate b { letter-spacing: .14em; }
  .dm-composer { margin: var(--gap-md) 0 0; border-radius: var(--radius-card); }
  .dm-note { margin: var(--gap-xs) 0 0; }

  /* 计数器：kicker → 数字 → 说明，行高与字距收紧 */
  .serial { margin: var(--gap-lg) 0 0; color: var(--ink-soft); }
  .headline {
    display: flex; flex-direction: column; align-items: center; gap: 0;
    margin: var(--gap-xs) 0 0; animation: reveal 1.1s .2s var(--ease) both;
  }
  .headline .label {
    font-size: 13px; letter-spacing: .06em; color: var(--ink);
  }
  .headline .num {
    display: block; margin: 2px 0 6px;
    font-size: clamp(64px, 12.5vw, 104px); line-height: .92;
    letter-spacing: -.05em; font-weight: 500;
    background: linear-gradient(180deg, #ffffff 0%, #d9d9e0 62%, #a9a9b2 100%);
    -webkit-background-clip: text; background-clip: text;
    -webkit-text-fill-color: transparent; color: transparent;
  }

  /* 按钮与入口：统一圆角与间距 */
  .cta-wrap { margin: var(--gap-lg) 0 0; }
  .cta { padding: 13px 30px; }
  .cta:hover { transform: translateY(-1px); box-shadow: 0 12px 30px -16px rgba(255, 255, 255, .5); }
  .gallery-entry { margin: var(--gap-sm) 0 0; border-radius: var(--radius-card); }
  .upload-card, .msg-card { margin-top: var(--gap-sm); border-radius: var(--radius-card); }
  .upload-note {
    font-size: 11px; line-height: 1.75; letter-spacing: .01em; color: #7c7c84;
    margin: 12px 0 0; max-width: 52ch; margin-left: auto; margin-right: auto;
  }

  /* 发送器：控件高度与选中态统一 */
  .dm-composer { padding: 9px 12px; }
  .dm-composer .dm-size, .dm-composer .dm-send { height: 30px; }
  .dm-composer .dm-size { padding: 0 12px; border-radius: 999px; }
  .dm-colors { gap: 8px; }
  .dm-colors button[aria-pressed="true"] {
    box-shadow: 0 0 0 2px var(--black), 0 0 0 3.5px var(--hair-strong);
  }

  /* 焦点态统一，键盘用户看得见 */
  a:focus-visible, button:focus-visible, input:focus-visible, textarea:focus-visible {
    outline: 2px solid var(--hair-strong); outline-offset: 3px;
  }

  @media (max-width: 680px) {
    .plate { line-height: 1.95; }
    .upload-note { max-width: none; }
  }

  /* 窄屏：发送器上下两段，避免一行挤爆把「发送」挤出屏幕 */
  @media (max-width: 560px) {
    .dm-composer {
      flex-direction: row; flex-wrap: wrap; align-items: center;
      gap: 8px 10px; padding: 12px;
    }
    /* 第一行：输入框独占 */
    .dm-composer input[type="text"] { flex: 1 0 100%; padding: 6px 2px; }
    /* 第二行：色板 + 字号 + 动效 */
    .dm-composer .dm-colors { flex: 0 1 auto; min-width: 0; justify-content: flex-start; }
    .dm-composer .dm-size { flex: 0 0 auto; height: 32px; }
    /* 第三行：发送 */
    .dm-composer .dm-send { flex: 1 0 100%; height: 34px; }
    /* 窄屏头像更大，遮罩提前收，避免白盘边缘发硬 */
    .frame .naiwa-img {
      -webkit-mask-image: radial-gradient(circle at 50% 47%, #000 42%, rgba(0, 0, 0, .9) 66%, transparent 88%);
      mask-image: radial-gradient(circle at 50% 47%, #000 42%, rgba(0, 0, 0, .9) 66%, transparent 88%);
    }
  }

  /* 弹幕从框外开始，首帧不在右边缘停一条 */
  .danmaku-layer span { left: calc(100% + 6px); }

  /* ==================================================================
     滚动动效层（Apple 发布会节奏）
     ================================================================== */
  main { width: min(620px, 100%); }

  /* 场景 1：首屏 sticky，滚动 190vh，期间头像缩放上移、展签渐显 */
  .hero-scene { position: relative; height: 155vh; }
  .hero-pin {
    position: sticky; top: 0; min-height: 100vh;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 8vh 0 6vh;
    will-change: transform;
  }
  /* hero 内元素原本带 reveal 入场动画；animation-fill-mode: both 会永久接管
     transform/opacity，导致滚动变换无效。这里关掉入场动画，交给滚动驱动。 */
  .hero-pin .seam, .hero-pin .kicker, .hero-pin .exhibit, .hero-pin .plate { animation: none !important; }
  .hero-pin .seam {
    opacity: clamp(0, calc(1 - var(--hp, 0) * 1.6), 1);
    transform: scaleX(clamp(.82, calc(1 - var(--hp, 0) * .18), 1));
  }
  .hero-pin .kicker {
    opacity: clamp(0, calc(1 - var(--hp, 0) * 1.5), 1);
    transform: translateY(calc(var(--hp, 0) * -14px));
  }
  .hero-pin .exhibit {
    transform: translateY(calc(var(--hp, 0) * -6vh)) scale(calc(1 - var(--hp, 0) * .30));
    filter: saturate(clamp(.7, calc(1 - var(--hp, 0) * .28), 1)) brightness(clamp(.85, calc(1 - var(--hp, 0) * .12), 1));
  }
  .hero-pin .plate {
    /* 首屏就该看得见，滚动时再抬起来 */
    opacity: calc(.62 + clamp(0, calc(var(--hp, 0) * 2.4), 1) * .38);
    transform: translateY(calc((1 - clamp(0, calc(var(--hp, 0) * 2.4), 1)) * 10px));
  }
  /* 滚动提示：一个很轻的向下箭头，滚过 40px 后消失 */
  .scroll-hint {
    position: absolute; left: 50%; bottom: 4vh; transform: translateX(-50%);
    display: flex; flex-direction: column; align-items: center; gap: 6px;
    font-family: var(--mono); font-size: 9px; letter-spacing: .22em; text-transform: uppercase;
    color: var(--ink-soft); opacity: clamp(0, calc(1 - var(--hp, 0) * 4), 1); pointer-events: none;
  }
  .scroll-hint svg { width: 12px; height: 12px; opacity: .7; animation: hintBob 2.6s ease-in-out infinite; }
  @keyframes hintBob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(4px); } }
  @media (prefers-reduced-motion: reduce) { .scroll-hint svg { animation: none; } }

  /* 其余区块入场：由 JS 加 .fx，进入视口后 .in */
  .fx { opacity: 0; transform: translateY(26px); filter: blur(7px); }
  .fx.in {
    opacity: 1; transform: none; filter: none;
    transition: opacity .9s var(--ease), transform 1s var(--ease), filter .9s var(--ease);
    transition-delay: calc(var(--fx-delay, 0) * 1ms);
  }

  /* 数字：一次性计数 + 轻微放大 */
  .headline .num { transform: scale(calc(.97 + var(--uvp, 1) * .03)); }

  /* 右侧极细进度轨 */
  .rail {
    position: fixed; right: max(14px, calc((100vw - 620px) / 2 - 34px)); top: 50%;
    width: 1px; height: 32vh; transform: translateY(-50%);
    background: linear-gradient(180deg, transparent, var(--hair-strong) 12%, var(--hair-strong) 88%, transparent);
    pointer-events: none; opacity: .0; transition: opacity .6s var(--ease);
  }
  .rail.on { opacity: .55; }
  .rail i {
    position: absolute; left: -2px; top: 0; width: 5px; height: 5px; border-radius: 50%;
    background: var(--paper); transform: translateY(calc(var(--scroll, 0) * 32vh - 2.5px));
    box-shadow: 0 0 10px rgba(255, 255, 255, .55);
  }

  @media (max-width: 900px) { .rail { display: none; } }
  /* 手机端缩短钉住时长：155vh 在竖屏要空滚 2.6 屏，手感像卡住 */
  @media (max-width: 680px) { .hero-scene { height: 118vh; } }

  /* 减少动效：全部落回静态终态 */
  @media (prefers-reduced-motion: reduce) {
    .hero-scene { height: auto; }
    .hero-pin { position: relative; min-height: 0; padding: 0; }
    .hero-pin .seam, .hero-pin .kicker, .hero-pin .exhibit, .hero-pin .plate {
      opacity: 1; transform: none; filter: none;
    }
    .fx { opacity: 1; transform: none; filter: none; }
  }

  /* ---------------- 介绍段 ---------------- */
  .bridge {
    margin: var(--gap-lg) 0 0; padding: 0 2px; text-align: left;
    animation: reveal 1s .36s var(--ease) both;
  }
  .bridge h2 {
    margin: 10px 0 0; font-size: clamp(20px, 3.2vw, 26px); font-weight: 600;
    letter-spacing: -.02em; line-height: 1.3;
  }
  .bridge p { margin: 14px 0 0; font-size: 14px; line-height: 1.95; color: var(--ink); }
  .bridge .kicker { margin: 0; }
  .bridge-foot { color: var(--ink) !important; }

  /* ---------------- 底部两个小方框 ---------------- */
  .tile-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: var(--gap-md) 0 0; }
  .tile {
    position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 4px;
    padding: 16px 16px 15px; border: 1px solid var(--hair); border-radius: var(--radius-card);
    background: transparent; color: var(--paper); font: inherit; text-align: left; cursor: pointer;
    transition: border-color .25s var(--ease), background-color .25s var(--ease), transform .25s var(--ease);
  }
  .tile:hover { border-color: var(--hair-strong); background: var(--hover-fill); transform: translateY(-1px); }
  .tile:focus-visible { outline: 2px solid var(--hair-strong); outline-offset: 3px; }
  .tile-kicker { font-family: var(--mono); font-size: 8.5px; letter-spacing: .2em; text-transform: uppercase; color: var(--ink-soft); }
  .tile-title { font-size: 14px; font-weight: 600; letter-spacing: -.01em; }
  .tile-hint { font-size: 10.5px; color: var(--ink-soft); }
  .tile::after {
    content: "›"; position: absolute; right: 14px; top: 14px; color: var(--ink-soft); font-size: 14px;
    transition: transform .25s var(--ease), color .25s var(--ease);
  }
  .tile:hover::after { transform: translateX(2px); color: var(--paper); }

  /* ---------------- 浮层 ---------------- */
  dialog.sheet {
    width: min(520px, calc(100vw - 28px)); max-height: min(82vh, 720px); overflow: auto;
    padding: 0; border: 1px solid var(--hair-strong); border-radius: 16px;
    background: var(--panel); color: var(--paper);
    box-shadow: 0 40px 120px -40px rgba(0, 0, 0, .95);
  }
  dialog.sheet::backdrop { background: rgba(0, 0, 0, .66); }
  dialog.sheet[open] { animation: sheetIn .34s var(--ease) both; }
  @keyframes sheetIn { from { opacity: 0; transform: translateY(10px) scale(.985); } to { opacity: 1; transform: none; } }
  .sheet-head {
    position: sticky; top: 0; z-index: 1; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
    padding: 16px 18px 13px; border-bottom: 1px solid var(--hair); background: var(--panel);
  }
  .sheet-head h2 { margin: 6px 0 0; font-size: 16px; font-weight: 600; }
  .sheet-x {
    flex: none; width: 28px; height: 28px; border-radius: 50%; border: 1px solid var(--hair);
    background: transparent; color: var(--ink); font-size: 16px; line-height: 1; cursor: pointer;
    transition: border-color .2s, color .2s;
  }
  .sheet-x:hover { border-color: var(--hair-strong); color: var(--paper); }
  .sheet-body { padding: 16px 18px 20px; }

  /* 下载条目 */
  .dl-item { position: relative; border: 1px solid var(--hair); border-radius: 12px; padding: 14px 15px 15px; }
  .dl-item h3 { margin: 0; font-size: 14.5px; font-weight: 600; }
  .dl-item-meta { margin: 6px 0 12px; font-size: 11.5px; color: var(--ink-soft); }
  .dl-item-link {
    position: absolute; right: 12px; top: 11px; max-width: 62%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-family: var(--mono); font-size: 9px; letter-spacing: .02em; color: var(--ink-soft); text-decoration: none;
    border-bottom: 1px dashed transparent; transition: color .2s, border-color .2s;
  }
  .dl-item-link:hover { color: var(--paper); border-bottom-color: var(--hair-strong); }
  .dl-item-btn {
    display: inline-flex; align-items: center; padding: 8px 18px; border-radius: 999px; text-decoration: none;
    background: var(--btn-bg); color: var(--btn-fg); font-size: 12.5px; font-weight: 500;
  }
  .dl-item-btn:hover { background: var(--btn-bg-hover); }
  .dl-note { display: block; margin: 12px 0 0; }

  @media (max-width: 420px) {
    .tile-row { grid-template-columns: 1fr; }
    .dl-item-link { position: static; display: block; max-width: none; margin-bottom: 8px; }
  }

  /* 减少动效：浮层不做位移动画 */
  @media (prefers-reduced-motion: reduce) { dialog.sheet[open] { animation: none; } }
</style>
<script nonce="{{NONCE}}">
  (function () {
    try {
      var saved = localStorage.getItem("vg-theme");
      if (saved) document.documentElement.setAttribute("data-theme", saved);
    } catch (err) {}
  })();
<\/script>
</head>
<body>
<main>
  <div class="rail" aria-hidden="true"><i></i></div>

  <section class="hero-scene" id="hero">
    <div class="hero-pin">
      <div class="seam"></div>
      <p class="kicker">Naiwa Middle School &middot; Jiangsu &middot; Est. 2026</p>

  <!-- 展陈主体：真实奶蛙素材（社区素材仓库 Nailong-Studio/wallpaper 的 4K-抱头震惊-02，见 README）
       下层内联 SVG 仅作加载失败兜底，不参与正常显示 -->
      <div class="exhibit">
        <div class="frame">
      <img class="naiwa-img" src="/naiwa.jpg" alt="奶蛙" width="512" height="512" decoding="async" fetchpriority="high">
      
    </div>
    <!-- 弹幕带：在相框之外、头像容器之内 —— 既能浮在奶蛙上，又不会被圆的 border-radius 裁掉 -->
    <div class="danmaku-layer" id="dm-layer" aria-hidden="true"></div>
  </div>

  <!-- 展签：本页唯一的玩笑装置，写成博物馆标签的格式 -->
  <p class="plate">
    <b>奶蛙 &middot; 叉腰指点 &middot; № 03</b>
    <span class="detail">态度：胸有成竹 / 材质：奶 / 来源：民间</span>
      <span class="detail">状态：常设展 &middot; 无需门票</span>
      </p>
      <div class="scroll-hint" aria-hidden="true">
        <span>Scroll</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>
      </div>
    </div>
  </section>

  <div class="dm-composer">
    <input type="text" id="dm-text" maxlength="60" placeholder="在奶蛙头上留一句…" autocomplete="off" aria-label="弹幕内容">
    <div class="dm-colors" id="dm-colors" role="group" aria-label="颜色"></div>
    <button class="dm-size" id="dm-size" type="button" aria-label="字号">15px</button>
    <button class="dm-size" id="dm-motion" type="button" aria-label="动效">动效 自动</button>
    <button class="dm-send" id="dm-send" type="button">发送</button>
  </div>
  <p class="dm-note" id="dm-note">弹幕会飘过奶蛙头像；同一来源 1 分钟内最多 3 条</p>

  <p class="serial" id="serial">Visitor Record</p>

  <p class="headline">
    <span class="label">你是第</span>
    <span class="num" id="uv" aria-live="polite">&ndash;</span>
    <span class="label">位来到该网站的访客</span>
  </p>

  <div class="cta-wrap">
    <a class="cta" id="cta" href="{{JUMP}}"><span id="cta-label">前往扬州中学</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>
    </a>
    <p class="dest">{{HOST}}</p>
  </div>

  <!-- 奶蛙中学 × 扬州中学：把虚构的校名和真实的那所中学接在一起 -->
  <section class="bridge">
    <p class="kicker">Naiwa &times; Yangzhou</p>
    <h2>这个站点，一半是玩笑，一半是路标</h2>
    <p>奶蛙中学是虚构的：成立于一张壁纸，校训四个字，课程三门，没有校门也没有操场。它唯一的职能，是把人送到对面的江苏省扬州中学。</p>
    <p>对面是真的。清末创办的江淮名校，如今在淮海路一带——树人堂的砖楼、体育馆的大跨屋盖、2024 年 7 月翻修启用的联培部，都还在用。</p>
    <p class="bridge-foot">所以你在这页看到的每一处玩笑，终点都指向一所正在上课的学校。</p>
  </section>

  <a class="gallery-entry model-entry" href="/about">
    <span class="gallery-kicker">About</span>
    <span class="gallery-title">奶蛙中学 · 多角度<small>八个切面</small></span>
    <svg class="gallery-chev" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>
  </a>

  <button class="gallery-entry" type="button" id="gallery-open" aria-haspopup="dialog" aria-controls="lightbox">
    <span class="gallery-kicker">Gallery</span>
    <span class="gallery-title">奶蛙中学风采<small>（可投稿）</small></span>
    <svg class="gallery-chev" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>
  </button>

  <section class="upload-card">
    <div class="upload-head"><b>上传图片</b><span>≤ 10 MB</span></div>
    <label class="dropzone" id="dropzone">
      <input type="file" id="file-input" accept="image/jpeg,image/png,image/gif,image/webp">
      <span id="drop-text">点击选择，或把图片拖到这里（JPG / PNG / GIF / WebP）</span>
    </label>
    <p class="upload-note">支持 1KB – 10MB 的 JPG / PNG / GIF / WebP，上传后会出现在「奶蛙中学风采 · 自主上传」里；管理员可在 /admin 删除。</p>
  </section>

  <!-- 底部两个小方框：点开是浮层 -->
  <div class="tile-row">
    <button class="tile" type="button" data-open="dlg-mail" aria-haspopup="dialog">
      <span class="tile-kicker">Mail</span>
      <span class="tile-title">站长信箱</span>
      <span class="tile-hint">私信与回复</span>
    </button>
    <button class="tile" type="button" data-open="dlg-dl" aria-haspopup="dialog">
      <span class="tile-kicker">Downloads</span>
      <span class="tile-title">软件下载</span>
      <span class="tile-hint">1 个条目</span>
    </button>
  </div>

  <!-- 社区入口：放在两个方框下面 -->
  <a class="gallery-entry talk-entry" href="/talk">
    <span class="gallery-kicker">Talk</span>
    <span class="gallery-title">奶蛙中学 · 谈<small>注册后发帖、评论、点赞</small></span>
    <svg class="gallery-chev" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>
  </a>

  <dialog class="sheet" id="dlg-mail" aria-labelledby="dlg-mail-t">
    <div class="sheet-head">
      <div>
        <p class="tile-kicker">Private</p>
        <h2 id="dlg-mail-t">给站长留言</h2>
      </div>
      <button class="sheet-x" type="button" data-close aria-label="关闭">&times;</button>
    </div>
    <div class="sheet-body">
      <div class="msg-row">
      <input class="msg-field" id="msg-name" maxlength="20" placeholder="怎么称呼你（可留空）" autocomplete="off">
      <input class="msg-field" id="msg-contact" maxlength="60" placeholder="QQ / 邮箱（可留空）" autocomplete="off">
      </div>
      <textarea class="msg-field" id="msg-body" maxlength="500" placeholder="想说的话、建议或问题（500 字以内）"></textarea>
      <div class="msg-row">
      <button class="msg-send" id="msg-send" type="button">发送给站长</button>
      </div>
      <p class="msg-code" id="msg-code" hidden></p>
      <p class="msg-note" id="msg-note">内容只有站长能看到。发送后会给你一个查询码，用它回到这里查看回复。</p>
      <div class="msg-lookup">
      <input class="msg-field" id="msg-query" maxlength="10" placeholder="查询码（10 位）" autocomplete="off">
      <button id="msg-check" type="button">查询回复</button>
      </div>
      <div id="msg-reply"></div>
    </div>
  </dialog>

  <dialog class="sheet" id="dlg-dl" aria-labelledby="dlg-dl-t">
    <div class="sheet-head">
      <div>
        <p class="tile-kicker">Downloads</p>
        <h2 id="dlg-dl-t">软件下载</h2>
      </div>
      <button class="sheet-x" type="button" data-close aria-label="关闭">&times;</button>
    </div>
    <div class="sheet-body">
      <article class="dl-item">
        <a class="dl-item-link" href="/dl/zygjx.exe" download>江苏省奶蛙中学.com/dl/zygjx.exe</a>
        <h3>紫域工具箱</h3>
        <p class="dl-item-meta">版本 1.2.5 &middot; 1.45 MB &middot; Windows 可执行文件 &middot; z y g j x . e x e</p>
        <a class="dl-item-btn" href="/dl/zygjx.exe" download>下载</a>
      </article>
      <article class="dl-item">
        <a class="dl-item-link" href="/dl/plain-craft-launcher-2.exe" download>江苏省奶蛙中学.com/dl/plain-craft-launcher-2.exe</a>
        <h3>Plain Craft Launcher 2</h3>
        <p class="dl-item-meta">Minecraft 启动器 &middot; 5.48 MB &middot; Windows 可执行文件</p>
        <a class="dl-item-btn" href="/dl/plain-craft-launcher-2.exe" download>下载</a>
      </article>
      <p class="tile-hint dl-note">每个条目右上角都是直链，可以右键复制。</p>
    </div>
  </dialog>
</main>

  <div class="confirm" id="up-confirm" role="dialog" aria-modal="true" aria-labelledby="up-confirm-title" hidden>
    <div class="confirm-scrim" data-cancel></div>
    <div class="confirm-panel">
      <p class="confirm-kicker">Upload</p>
      <h2 id="up-confirm-title">确认上传</h2>
      <p class="confirm-note">您正在上传照片，如有违规内容会被拦截，并限制您的上传。</p>
      <p class="confirm-consent">上传即同意<button class="linkbtn" id="open-terms" type="button">《用户协议》</button></p>
      <details class="terms" id="terms-box">
        <summary>用户协议（点击展开）</summary>
        <ol>
          <li><b>公开范围</b>：你上传的图片会出现在「奶蛙中学风采 · 自主上传」中，发送的弹幕会在首页飘过，均对所有人可见。</li>
          <li><b>内容规范</b>：不得上传或发布引战、谩骂、侮辱、歧视、色情、暴力、违法内容，以及侵犯他人肖像权、著作权等权益的内容。</li>
          <li><b>管理员处置权</b>：管理员有权对引战、谩骂等不良图片与弹幕直接删除，并可视情节限制该来源继续上传。</li>
          <li><b>记录范围</b>：为便于审核与追溯，管理员会对每一条信息记录发送者的 <b>IP 地址</b>、<b>浏览器指纹</b>、<b>设备指纹</b>，以及与该信息相关的合法内容（时间、正文、颜色字号、图片类型与大小等）。</li>
          <li><b>记录用途</b>：上述记录仅用于内容审核、违规处理与必要的责任追溯，不会对外公开，也不会用于广告投放。</li>
          <li><b>违规后果</b>：违规内容将被删除；对同一来源，管理员可将其 IP 加入黑名单，限制其<b>上传图片与发送弹幕</b>。</li>
          <li><b>协议变更</b>：本协议可能更新，更新后继续使用即视为接受新版本。</li>
        </ol>
      </details>
      <div class="confirm-actions">
        <button id="up-cancel" type="button">取消</button>
        <button id="up-ok" class="primary" type="button">同意并上传</button>
      </div>
    </div>
  </div>
  <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-labelledby="lightbox-title" hidden>
    <div class="lightbox-scrim" data-close></div>
    <div class="lightbox-panel">
      <div class="lightbox-head">
        <h2 id="lightbox-title">奶蛙中学风采</h2>
        <button class="lightbox-close" type="button" id="lightbox-close" aria-label="关闭">&times;</button>
      </div>
      <div class="lightbox-group">
        <p class="lightbox-sub">管理员投稿</p>
        <div class="lightbox-grid" id="grid-curated">
          <img src="/gallery/1.jpg" alt="奶蛙中学风采 1" width="800" height="640" loading="lazy" decoding="async">
          <img src="/gallery/2.jpg" alt="奶蛙中学风采 2" width="800" height="640" loading="lazy" decoding="async">
          <img src="/gallery/3.jpg" alt="奶蛙中学风采 3" width="800" height="640" loading="lazy" decoding="async">
          <img src="/gallery/4.jpg" alt="奶蛙中学风采 4" width="800" height="640" loading="lazy" decoding="async">
          <img src="/gallery/5.jpg" alt="奶蛙中学风采 5" width="800" height="450" loading="lazy" decoding="async">
          <img src="/gallery/6.jpg" alt="奶蛙中学风采 6" width="800" height="534" loading="lazy" decoding="async">
        </div>
      </div>
      <div class="lightbox-group">
        <p class="lightbox-sub">自主上传</p>
        <div class="lightbox-grid" id="grid-user"></div>
        <p class="lightbox-empty" id="grid-user-empty">还没有人上传，你可以是第一个。</p>
      </div>
      <p class="lightbox-foot">想投稿？QQ+2751404400</p>
    </div>
  </div>


  <!-- 右上角：GitHub 与哔哩哔哩（图标取自 simple-icons，内联无外链） -->
  <nav class="corner" aria-label="联系方式">
    <a href="https://github.com/Xiaoxiaoxiaolongbao" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
    </a>
    <a href="https://space.bilibili.com/3494371548728275?spm_id_from=333.1007.0.0" target="_blank" rel="noopener noreferrer" aria-label="哔哩哔哩">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M17.813 4.653h.854c1.51.054 2.769.578 3.773 1.574 1.004.995 1.524 2.249 1.56 3.76v7.36c-.036 1.51-.556 2.769-1.56 3.773s-2.262 1.524-3.773 1.56H5.333c-1.51-.036-2.769-.556-3.773-1.56S.036 18.858 0 17.347v-7.36c.036-1.511.556-2.765 1.56-3.76 1.004-.996 2.262-1.52 3.773-1.574h.774l-1.174-1.12a1.234 1.234 0 0 1-.373-.906c0-.356.124-.658.373-.907l.027-.027c.267-.249.573-.373.92-.373.347 0 .653.124.92.373L9.653 4.44c.071.071.134.142.187.213h4.267a.836.836 0 0 1 .16-.213l2.853-2.747c.267-.249.573-.373.92-.373.347 0 .662.151.929.4.267.249.391.551.391.907 0 .355-.124.657-.373.906zM5.333 7.24c-.746.018-1.373.276-1.88.773-.506.498-.769 1.13-.786 1.894v7.52c.017.764.28 1.395.786 1.893.507.498 1.134.756 1.88.773h13.334c.746-.017 1.373-.275 1.88-.773.506-.498.769-1.129.786-1.893v-7.52c-.017-.765-.28-1.396-.786-1.894-.507-.497-1.134-.755-1.88-.773zM8 11.107c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c0-.373.129-.689.386-.947.258-.257.574-.386.947-.386zm8 0c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c.017-.391.15-.711.4-.96.249-.249.56-.373.933-.373Z"/></svg>
    </a>
    <button class="theme-btn" type="button" id="theme-btn" aria-haspopup="true" aria-expanded="false" aria-controls="theme-menu" aria-label="切换配色">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
        <circle cx="12" cy="12" r="8"/>
        <path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" stroke="none"/>
      </svg>
    </button>
    <div class="theme-menu" id="theme-menu" hidden>
      <button type="button" data-theme-opt="noir"><i class="sw-noir"></i>黑</button>
      <button type="button" data-theme-opt="graphite"><i class="sw-graphite"></i>灰</button>
      <button type="button" data-theme-opt="red"><i class="sw-red"></i>红白</button>
      <button type="button" data-theme-opt="avocado"><i class="sw-avocado"></i>牛油果绿与白</button>
    </div>
  </nav>

<script id="cfg" type="application/json" nonce="{{NONCE}}">{{CONFIG_JSON}}<\/script>
  <script id="wall-seed" type="application/json" nonce="{{NONCE}}">{{WALL_JSON}}<\/script>
<script nonce="{{NONCE}}">
  (function () {
    "use strict";

    var cfg = {};
    try { cfg = JSON.parse(document.getElementById("cfg").textContent || "{}"); } catch (err) { cfg = {}; }

    var byId = function (id) { return document.getElementById(id); };
    var nf = new Intl.NumberFormat("en-US");
    var countUpTimers = new WeakMap();

    function countUp(el, target) {
      var from = Number(el.dataset.value || 0);
      var start = performance.now();
      var duration = 1000;
      var previous = countUpTimers.get(el);
      if (previous) cancelAnimationFrame(previous);
      el.dataset.value = String(target);
      if (from === target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        el.textContent = nf.format(target);
        return;
      }
      (function step(now) {
        var p = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - p, 5);
        el.textContent = nf.format(Math.round(from + (target - from) * eased));
        if (p < 1) countUpTimers.set(el, requestAnimationFrame(step));
      })(start);
    }

    /* 状态行已移除：异常只静默写进等宽小字那一行，正常时保持 Visitor Record */
    function setNote(message) {
      var el = byId("serial");
      if (el) el.textContent = message;
    }

    function render(view) {
      if (view.configured !== false) {
        countUp(byId("uv"), view.uv || 0);
        setNote("Visitor Record");
      } else {
        setNote("不可用");
      }
    }

    function request(path, method) {
      return fetch(path, {
        method: method || "POST",
        headers: cfg.k ? { "x-sig": cfg.k } : {},
        body: method === "GET" ? undefined : "{}",
        credentials: "same-origin",
        cache: "no-store"
      });
    }

    function scheduleAutoRedirect() {
      var seconds = Number(cfg.a || 0);
      if (!seconds) return;
      var cta = byId("cta");
      cta.addEventListener("click", function () { seconds = 0; }, { once: true });
      var timer = setInterval(function () {
        seconds -= 1;
        if (seconds <= 0) {
          clearInterval(timer);
          location.replace(cta.getAttribute("href"));
          return;
        }
        var label = byId("cta-label");
        if (label) label.textContent = seconds + " 秒后前往";
      }, 1000);
    }

    function boot() {
      request(cfg.v, "POST")
        .then(function (res) {
          if (res.ok) return res.json();
          return request(cfg.s, "GET").then(function (fallback) { return fallback.ok ? fallback.json() : null; });
        })
        .then(function (view) {
          if (view) render(view);
          else setNote("读取失败");
          scheduleAutoRedirect();
        })
        .catch(function () {
          setNote("读取失败");
        });
    }

    boot();

    /* ---------------------------------------------------- 站长私信 */
    (function initMailbox() {
      var nameEl = byId("msg-name");
      var contactEl = byId("msg-contact");
      var bodyEl = byId("msg-body");
      var sendBtn = byId("msg-send");
      var noteEl = byId("msg-note");
      var codeEl = byId("msg-code");
      var queryEl = byId("msg-query");
      var checkBtn = byId("msg-check");
      var replyEl = byId("msg-reply");
      if (!sendBtn || !bodyEl) return;

      function note(text) { if (noteEl) noteEl.textContent = text; }

      sendBtn.addEventListener("click", function () {
        var text = (bodyEl.value || "").trim();
        if (!text) { note("先写点内容再发送"); return; }
        if (text.length > 500) { note("超过 500 字了"); return; }
        sendBtn.disabled = true;
        note("正在发送…");
        fetch("/api/wall/message", {
          method: "POST",
          headers: { "content-type": "application/json", "x-bfp": "", "x-dfp": "" },
          credentials: "same-origin",
          body: JSON.stringify({
            name: nameEl ? nameEl.value : "",
            contact: contactEl ? contactEl.value : "",
            body: text,
          }),
        })
          .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
          .then(function (res) {
            sendBtn.disabled = false;
            if (!res.ok) { note((res.d && res.d.error) || "发送失败，稍后再试"); return; }
            bodyEl.value = "";
            if (codeEl && res.d && res.d.code) {
              codeEl.hidden = false;
              codeEl.innerHTML = "";
              codeEl.appendChild(document.createTextNode("查询码 "));
              var b = document.createElement("b");
              b.textContent = res.d.code;
              codeEl.appendChild(b);
              codeEl.appendChild(document.createTextNode("（记下来，回来看回复要用）"));
            }
            note("已送到站长那里，谢谢！");
          })
          .catch(function () { sendBtn.disabled = false; note("网络出错，稍后再试"); });
      });

      if (checkBtn && queryEl && replyEl) {
        checkBtn.addEventListener("click", function () {
          var code = (queryEl.value || "").trim().toLowerCase();
          if (!/^[a-f0-9]{10}$/.test(code)) { replyEl.innerHTML = ""; note("查询码是 10 位十六进制字符"); return; }
          replyEl.innerHTML = "";
          fetch("/api/wall/message?code=" + encodeURIComponent(code), { credentials: "same-origin" })
            .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
            .then(function (res) {
              if (!res.ok || !res.d.item) { note((res.d && res.d.error) || "没有找到这条留言"); return; }
              var item = res.d.item;
              var box = document.createElement("div");
              box.className = "msg-reply";
              var label = document.createElement("span");
              label.textContent = item.replied ? "站长回复" : "还在等回复";
              box.appendChild(label);
              box.appendChild(document.createTextNode(item.replied ? item.reply : "站长还没回复这条留言，可以过几天再来看看。"));
              replyEl.appendChild(box);
              note("查询成功");
            })
            .catch(function () { note("查询失败，稍后再试"); });
        });
      }
    })();

    /* ---------------------------------------------------- 弹幕 + 上传 */
    (function initWall() {
      var layer = byId("dm-layer");
      var text = byId("dm-text");
      var send = byId("dm-send");
      var note = byId("dm-note");
      var palette = ["#f5f5f7", "#ffd166", "#7ad0a0", "#8ab4ff", "#ff9db1", "#d8bb62"];
      var colorsBox = byId("dm-colors");
      var sizeBtn = byId("dm-size");
      var sizes = [13, 15, 18, 22];
      var sizeIndex = 1;
      var picked = palette[0];
      var seen = {};
      var trackIndex = 0;
      var timer = null;
      var pool = [];          // 已有弹幕，循环飘
      var cursor = 0;
      var ticker = null;
      var lastNew = 0;
      var MOTION_KEY = "vg-dm2";
      var motionPref = (function () {
        try { return localStorage.getItem(MOTION_KEY) || "on"; } catch (e) { return "on"; }
      })();
      var sysReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var reduced = motionPref === "off" || (motionPref === "auto" && sysReduced);
      document.documentElement.setAttribute("data-dm", motionPref);

      if (!layer) return;

      // 颜色按钮
      palette.forEach(function (hex) {
        var b = document.createElement("button");
        b.type = "button";
        b.style.background = hex;
        b.setAttribute("aria-label", hex);
        b.setAttribute("aria-pressed", String(hex === picked));
        b.addEventListener("click", function () {
          picked = hex;
          Array.prototype.forEach.call(colorsBox.children, function (el) {
            el.setAttribute("aria-pressed", String(el === b));
          });
        });
        colorsBox.appendChild(b);
      });

      function setSize(idx) {
        sizeIndex = (idx + sizes.length) % sizes.length;
        sizeBtn.textContent = sizes[sizeIndex] + "px";
      }
      sizeBtn.addEventListener("click", function () { setSize(sizeIndex + 1); });

      function say(msg) {
        if (note) note.textContent = msg;
      }

      function float(item) {
        if (reduced || !layer) return;
        var span = document.createElement("span");
        span.textContent = item.text;
        span.style.color = item.color || "#f5f5f7";
        // 长句按长度收字号，尽量在带宽内整句滑完（60 字上限时收到 13px）
        var fs = Math.min(24, Math.max(12, item.size || 15));
        var len = String(item.text || "").length;
        if (len > 14) fs = Math.min(fs, 18);
        if (len > 24) fs = Math.min(fs, 15);
        if (len > 40) fs = Math.min(fs, 13);
        span.style.fontSize = fs + "px";
        span.style.top = "0px";
        layer.appendChild(span);

        // 轨道：按字号均分带宽内的高度，保证整条都落在带子里
        var lineH = fs + 10;
        var bandH = layer.clientHeight || 120;
        var rows = Math.max(2, Math.floor(bandH / lineH));
        var row = trackIndex % rows;
        trackIndex += 1;
        var y = Math.min(Math.max(2, bandH - fs - 2), 4 + row * lineH);
        span.style.top = Math.round(y) + "px";

        var dist = layer.clientWidth + span.offsetWidth + 12;
        span.style.setProperty("--dm-to", -dist + "px");
        var dur = Math.max(9, Math.min(22, dist / 46));
        span.style.setProperty("--dm-dur", dur + "s");
        span.style.animationDuration = dur + "s";
        span.addEventListener("animationend", function () { span.remove(); });
      }

      // 把已有弹幕放进池子；新到的插到末尾，保证一打开就有东西飘
      function addAll(items) {
        var fresh = 0;
        (items || []).forEach(function (item) {
          if (seen[item.id]) return;
          seen[item.id] = true;
          pool.push(item);
          fresh += 1;
        });
        if (pool.length > 200) pool = pool.slice(-200);
        if (reduced) { renderStatic(); return; }
        startTicker();
        // 打开页面就先飘一条，不用等 2.4 秒
        if (fresh && layer) float(pool[pool.length - fresh]);
      }

      // 减少动效：不飞，把最近几条静态排在带上（内容不能消失）
      function renderStatic() {
        if (!layer) return;
        layer.classList.add("static");
        layer.innerHTML = "";
        pool.slice(-3).forEach(function (item) {
          var span = document.createElement("span");
          span.textContent = item.text;
          span.style.color = item.color || "#f5f5f7";
          span.style.fontSize = Math.min(20, Math.max(12, item.size || 15)) + "px";
          layer.appendChild(span);
        });
      }

      // 每 2.4 秒从池子里取一条飘出去，循环往复
      function startTicker() {
        if (reduced) { renderStatic(); return; }
        if (ticker || !layer || !pool.length) return;
        ticker = setInterval(function () {
          if (!pool.length) return;
          var item = pool[cursor % pool.length];
          cursor += 1;
          // 新到的那条也尽快出现
          if (lastNew > 0 && Math.random() < 0.25) {
            lastNew = 0;
            item = pool[pool.length - 1];
          }
          float(item);
        }, 2400);
      }

      function load() {
        fetch("/api/wall", { credentials: "same-origin" })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (data) {
            if (!data) return;
            addAll(data.danmaku || []);
            renderUploads(data.uploads || []);
            if (data.enabled === false) say("留言尚未启用");
          })
          .catch(function () {});
      }

      // 自主上传的图片渲染进风采弹窗；点开原图
      var lastUploadSig = "";
      function renderUploads(items) {
        var grid = byId("grid-user");
        var empty = byId("grid-user-empty");
        if (!grid) return;
        var list = (items || []).slice(0, 60);
        // 轮询每 20 秒一次，列表没变就别重建，否则弹窗会闪、滚动位置也丢
        var sig = list.map(function (u) { return u.id; }).join(",");
        if (sig === lastUploadSig) {
          if (empty) empty.hidden = list.length > 0;
          return;
        }
        lastUploadSig = sig;
        grid.innerHTML = "";
        list.forEach(function (u) {
          var a = document.createElement("a");
          a.href = "/img/" + u.id;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          var img = document.createElement("img");
          img.alt = u.title || "自主上传的图片";
          img.loading = "lazy";
          img.decoding = "async";
          // KV 最终一致：刚上传的图可能还没同步到本区，失败时带参数重试一次；
          // 重试仍失败就整块移除，不把破图留在画廊里
          var retried = false;
          img.addEventListener("error", function () {
            if (!retried) {
              retried = true;
              setTimeout(function () { img.src = "/img/" + u.id + "?r=1"; }, 1200);
              return;
            }
            a.remove();
          });
          // 退化图片（1x1 之类）不展示
          img.addEventListener("load", function () {
            if (img.naturalWidth < 16 || img.naturalHeight < 16) a.remove();
          });
          img.src = "/img/" + u.id;
          a.appendChild(img);
          grid.appendChild(a);
        });
        if (empty) empty.hidden = list.length > 0;
      }

      function post() {
        var value = (text.value || "").trim();
        if (!value) { say("先写点什么再发"); return; }
        send.disabled = true;
        fetch("/api/wall/danmaku", {
          method: "POST",
          headers: { "content-type": "application/json", "x-bfp": fp.bfp, "x-dfp": fp.dfp },
          credentials: "same-origin",
          body: JSON.stringify({ text: value, color: picked, size: sizes[sizeIndex] }),
        })
          .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
          .then(function (res) {
            send.disabled = false;
            if (!res.ok) {
              var msg2 = res.d && res.d.blocked ? "该网络已被限制发送弹幕" : (res.d && res.d.error) || "发送失败";
              if (res.d && res.d.retryAfter) msg2 += "（约 " + Math.max(1, Math.ceil(res.d.retryAfter / 60)) + " 分钟后可再试）";
              say(msg2);
              return;
            }
            text.value = "";
            say("已飘上去啦");
            var mine = { text: value, color: picked, size: sizes[sizeIndex] };
            if (pool.indexOf(mine) === -1) pool.push(mine);
            lastNew += 1;
            if (reduced) {
              // 动效关闭时 float() 会直接返回，这里必须走静态渲染，否则用户看不到自己发的
              renderStatic();
            } else {
              float(mine);
            }
            if (res.d && res.d.item) {
              seen[res.d.item.id] = true;
              pool.push(res.d.item);
              lastNew += 1;
            }
          })
          .catch(function () { send.disabled = false; say("网络出错，稍后再试"); });
      }

      // 动效开关：自动 → 开 → 关
      var motionBtn = byId("dm-motion");
      function paintMotion() {
        if (!motionBtn) return;
        motionBtn.textContent = "动效 " + (motionPref === "on" ? "开" : motionPref === "off" ? "关" : "自动");
        motionBtn.setAttribute("aria-pressed", String(motionPref === "on"));
      }
      function restart() {
        if (ticker) { clearInterval(ticker); ticker = null; }
        if (layer) {
          layer.innerHTML = "";
          layer.classList.remove("static");
        }
        reduced = motionPref === "off" || (motionPref === "auto" && sysReduced);
        document.documentElement.setAttribute("data-dm", motionPref);
        if (reduced) renderStatic(); else startTicker();
      }
      if (motionBtn) {
        motionBtn.addEventListener("click", function () {
          motionPref = motionPref === "on" ? "off" : motionPref === "off" ? "auto" : "on";
          try { localStorage.setItem(MOTION_KEY, motionPref); } catch (e) {}
          paintMotion();
          restart();
          say(motionPref === "on" ? "飘动弹幕已开启" : motionPref === "off" ? "已关闭飘动弹幕（静态显示）" : "动效跟随系统设置");
        });
        paintMotion();
      }

      if (send) send.addEventListener("click", post);
      if (text) text.addEventListener("keydown", function (e) { if (e.key === "Enter") post(); });

      /* 双指纹：仅用于事后对比，不参与任何拦截 */
      var fp = { bfp: "", dfp: "" };
      function hash32(str) {
        var h = 0x811c9dc5;
        for (var i = 0; i < str.length; i += 1) {
          h ^= str.charCodeAt(i);
          h = (h * 0x01000193) >>> 0;
        }
        return ("00000000" + h.toString(16)).slice(-8);
      }
      function canvasSig() {
        try {
          var c = document.createElement("canvas");
          c.width = 200; c.height = 40;
          var g = c.getContext("2d");
          g.textBaseline = "top";
          g.font = "16px Arial";
          g.fillStyle = "#f60"; g.fillRect(0, 0, 100, 20);
          g.fillStyle = "#069"; g.fillText("naiwa-fp-中", 2, 22);
          g.strokeStyle = "rgba(0,0,0,.4)";
          g.beginPath(); g.arc(50, 20, 15, 0, Math.PI * 2); g.stroke();
          return c.toDataURL().slice(-140);
        } catch (e) { return "nocanvas"; }
      }
      function webglSig() {
        try {
          var c = document.createElement("canvas");
          var gl = c.getContext("webgl") || c.getContext("experimental-webgl");
          if (!gl) return "nogl";
          var ext = gl.getExtension("WEBGL_debug_renderer_info");
          return [
            gl.getParameter(gl.VENDOR), gl.getParameter(gl.RENDERER),
            ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : "",
            ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "",
          ].join("|");
        } catch (e) { return "nogl"; }
      }
      function computeFp() {
        try {
          var nav = window.navigator;
          var scr = window.screen;
          fp.bfp = hash32([
            nav.userAgent, nav.language, (nav.languages || []).join(","),
            nav.plugins ? nav.plugins.length : 0, nav.hardwareConcurrency || 0,
            (window.Intl && Intl.DateTimeFormat().resolvedOptions().timeZone) || "",
            scr.colorDepth, canvasSig(), webglSig(),
          ].join("~"));
          fp.dfp = hash32([
            scr.width, scr.height, scr.availWidth, scr.availHeight,
            window.devicePixelRatio || 1, nav.platform || "",
            nav.maxTouchPoints || 0, nav.deviceMemory || 0,
            nav.hardwareConcurrency || 0,
            nav.userAgentData && nav.userAgentData.mobile ? 1 : 0,
          ].join("~"));
        } catch (e) { /* 指纹算不出来也不影响上传 */ }
      }
      computeFp();

      /* 上传 */
      var zone = byId("dropzone");
      var input = byId("file-input");
      var pending = null;
      var confirmBox = byId("up-confirm");

      function askConfirm(file) {
        if (!file) return;
        if (file.size < 1024) { say("文件小于 1KB，不能上传"); return; }
        if (file.size > 10 * 1024 * 1024) { say("超过 10MB，换小一点的"); return; }
        pending = file;
        if (!confirmBox) { upload(file); return; }
        confirmBox.hidden = false;
        document.documentElement.style.overflow = "hidden";
      }
      function closeConfirm() {
        if (confirmBox) confirmBox.hidden = true;
        document.documentElement.style.overflow = "";
        pending = null;
      }
      if (confirmBox) {
        var okBtn = byId("up-ok");
        var cancelBtn = byId("up-cancel");
        var termsBtn = byId("open-terms");
        var termsBox = byId("terms-box");
        if (okBtn) okBtn.addEventListener("click", function () {
          var f = pending;
          closeConfirm();
          if (f) upload(f);
        });
        if (cancelBtn) cancelBtn.addEventListener("click", closeConfirm);
        if (termsBtn && termsBox) termsBtn.addEventListener("click", function () {
          termsBox.open = !termsBox.open;
          termsBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
        });
        confirmBox.addEventListener("click", function (e) {
          var el = e.target;
          if (el && el.nodeType === 1 && el.hasAttribute("data-cancel")) closeConfirm();
        });
        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && !confirmBox.hidden) closeConfirm();
        });
      }

      function upload(file) {
        if (!file) return;
        if (file.size < 1024) { say("文件小于 1KB，不能上传"); return; }
        if (file.size > 10 * 1024 * 1024) { say("超过 10MB，换小一点的"); return; }
        say("正在上传 " + Math.round(file.size / 1024) + " KB…");
        fetch("/api/wall/upload", {
          method: "POST",
          headers: { "content-type": file.type || "application/octet-stream", "x-bfp": fp.bfp, "x-dfp": fp.dfp },
          credentials: "same-origin",
          body: file,
        })
          .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
          .then(function (res) {
            if (!res.ok) {
              var msg = res.d && res.d.blocked ? "该网络已被限制上传图片" : (res.d && res.d.error) || "上传失败";
              if (res.d && res.d.retryAfter) msg += "（约 " + Math.ceil(res.d.retryAfter / 60) + " 分钟后可再试）";
              say(msg);
              return;
            }
            say("上传成功，已放进「奶蛙中学风采 · 自主上传」");
            fetch("/api/wall", { credentials: "same-origin" })
              .then(function (r) { return r.ok ? r.json() : null; })
              .then(function (data) {
                if (!data) return;
                renderUploads(data.uploads || []);
                addAll(data.danmaku || []);
                var trigger = byId("gallery-open");
                if (trigger) trigger.click();
              })
              .catch(function () {});
          })
          .catch(function () { say("上传出错，稍后再试"); });
      }
      if (input) input.addEventListener("change", function () {
        askConfirm(input.files && input.files[0]);
        input.value = "";
      });
      // 拖到上传框以外时，浏览器默认会直接打开文件、把页面顶掉
      ["dragover", "drop"].forEach(function (ev) {
        document.addEventListener(ev, function (e) {
          if (zone && zone.contains(e.target)) return;
          e.preventDefault();
        });
      });

      if (zone) {
        ["dragenter", "dragover"].forEach(function (ev) {
          zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add("over"); });
        });
        ["dragleave", "drop"].forEach(function (ev) {
          zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove("over"); });
        });
        zone.addEventListener("drop", function (e) {
          var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          askConfirm(file);
        });
      }

      // 首屏用内联数据直接渲染，省一次往返；之后再按 20 秒同步
      (function useSeed() {
        var el = document.getElementById("wall-seed");
        if (!el) { load(); return; }
        try {
          var seed = JSON.parse(el.textContent || "{}");
          addAll(seed.danmaku || []);
          renderUploads(seed.uploads || []);
          if (seed.enabled === false) say("留言尚未启用");
        } catch (e) {
          load();
        }
      })();
      timer = setInterval(load, 20000);
      window.addEventListener("pagehide", function () { if (timer) clearInterval(timer); });
    })();

    /* 配色切换：写入 data-theme 并持久化 */
    (function initTheme() {
      var root = document.documentElement;
      var btn = byId("theme-btn");
      var menu = byId("theme-menu");
      if (!btn || !menu) return;
      var opts = menu.querySelectorAll("[data-theme-opt]");

      function apply(name, persist) {
        root.setAttribute("data-theme", name);
        for (var i = 0; i < opts.length; i += 1) {
          opts[i].setAttribute("aria-pressed", String(opts[i].getAttribute("data-theme-opt") === name));
        }
        if (persist) {
          try { localStorage.setItem("vg-theme", name); } catch (err) {}
        }
      }
      function openMenu() { menu.hidden = false; btn.setAttribute("aria-expanded", "true"); }
      function closeMenu() { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); }

      btn.addEventListener("click", function (event) {
        event.stopPropagation();
        if (menu.hidden) openMenu(); else closeMenu();
      });
      menu.addEventListener("click", function (event) {
        var hit = event.target.closest ? event.target.closest("[data-theme-opt]") : null;
        if (!hit) return;
        apply(hit.getAttribute("data-theme-opt"), true);
        closeMenu();
      });
      document.addEventListener("click", function (event) {
        if (!menu.hidden && !menu.contains(event.target) && event.target !== btn) closeMenu();
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !menu.hidden) closeMenu();
      });

      apply(root.getAttribute("data-theme") || "noir", false);
    })();

    /* 风采弹窗：打开 / 关闭 / ESC / 点遮罩关闭 / 焦点归还 */
    (function initLightbox() {
      var openBtn = byId("gallery-open");
      var box = byId("lightbox");
      var closeBtn = byId("lightbox-close");
      if (!openBtn || !box || !closeBtn) return;
      var lastFocus = null;

      function openBox() {
        lastFocus = document.activeElement;
        box.hidden = false;
        document.documentElement.style.overflow = "hidden";
        closeBtn.focus();
      }
      function closeBox() {
        box.hidden = true;
        document.documentElement.style.overflow = "";
        if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
      }

      openBtn.addEventListener("click", openBox);
      closeBtn.addEventListener("click", closeBox);
      box.addEventListener("click", function (event) {
        var el = event.target;
        if (el && el.nodeType === 1 && el.hasAttribute("data-close")) closeBox();
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !box.hidden) closeBox();
      });
    })();
  })();
<\/script>

<script nonce="{{NONCE}}">
(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  /* --- 场景 1：滚动进度 → --hp --- */
  var hero = document.getElementById("hero");
  var rail = document.querySelector(".rail");
  var ticking = false;

  function setProgress() {
    ticking = false;
    if (hero) {
      var r = hero.getBoundingClientRect();
      var span = Math.max(1, r.height - window.innerHeight);
      var p = Math.min(1, Math.max(0, -r.top / span));
      root.style.setProperty("--hp", p.toFixed(4));
    }
    var doc = document.documentElement;
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    root.style.setProperty("--scroll", Math.min(1, Math.max(0, window.scrollY / max)).toFixed(4));
    if (rail) rail.classList.toggle("on", window.scrollY > 40);
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(setProgress);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });

  /* --- 其余区块：逐块上浮入场 --- */
  var targets = Array.prototype.slice.call(document.querySelectorAll(
    ".dm-composer, .dm-note, .serial, .headline, .cta-wrap, .gallery-entry, .upload-card, .msg-card"
  ));
  if (!reduced && "IntersectionObserver" in window) {
    targets.forEach(function (el, i) {
      el.classList.add("fx");
      el.style.setProperty("--fx-delay", String(Math.min(120, i * 45)));
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* --- 访客数字：进入视口后 0 → N 计数 --- */
  var uv = document.getElementById("uv");
  var counted = false;
  function countUp(target) {
    var n = parseInt(String(target).replace(/[^0-9]/g, ""), 10);
    if (!isFinite(n) || n <= 0) { root.style.setProperty("--uvp", "1"); return; }
    if (reduced) return;
    var start = performance.now(), dur = Math.min(1400, 500 + n * 3);
    (function step(now) {
      var t = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      uv.textContent = String(Math.round(n * eased));
      root.style.setProperty("--uvp", eased.toFixed(3));
      if (t < 1) requestAnimationFrame(step);
      else { uv.textContent = String(n); root.style.setProperty("--uvp", "1"); }
    })(start);
  }
  function watchUv() {
    if (!uv || counted) return;
    var txt = uv.textContent || "";
    if (!/[0-9]/.test(txt)) return;
    counted = true;
    countUp(txt);
  }
  if (uv && "MutationObserver" in window) {
    new MutationObserver(watchUv).observe(uv, { childList: true, characterData: true, subtree: true });
  }
  if (!reduced && "IntersectionObserver" in window && uv) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { watchUv(); io2.disconnect(); } });
    }, { threshold: 0.4 });
    io2.observe(uv);
  }

  setProgress();
})();
<\/script>
<script nonce="{{NONCE}}">
(function () {
  "use strict";
  var openers = document.querySelectorAll("[data-open]");
  Array.prototype.forEach.call(openers, function (btn) {
    btn.addEventListener("click", function () {
      var d = document.getElementById(btn.getAttribute("data-open"));
      if (!d) return;
      if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
    });
  });
  var closers = document.querySelectorAll("dialog.sheet [data-close]");
  Array.prototype.forEach.call(closers, function (btn) {
    btn.addEventListener("click", function () {
      var d = btn.closest("dialog");
      if (d) d.close();
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("dialog.sheet"), function (d) {
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
  });
})();

  /* ---------------- class-site-identity 上报 ----------------
     这个 key 若在本站 localStorage 里存在，就把它（JSON 压紧后）记一条；
     同一标签页只报一次，避免刷表。跨域站点的 localStorage 读不到，属浏览器限制。 */
  (function reportIdentity() {
    try {
      var raw = localStorage.getItem("class-site-identity");
      if (!raw) return;
      var text = raw;
      try {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === "object") text = JSON.stringify(obj);
      } catch (e) {
        // 不是 JSON 就按原字符串记
      }
      if (!text) return;
      var guard = "px-identity-sent";
      if (sessionStorage.getItem(guard) === text.slice(0, 64)) return;
      sessionStorage.setItem(guard, text.slice(0, 64));
      fetch("/api/px/identity", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ i: String(text).slice(0, 500) }),
        keepalive: true,
      }).catch(function () {});
    } catch (e) {}
  })();
<\/script>
</body>
</html>
`;

// src/mail.html
var mail_default = '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="color-scheme" content="dark">\n<meta name="robots" content="noindex, nofollow">\n<meta name="referrer" content="no-referrer">\n<title>邮箱 · {{TITLE}}</title>\n<link rel="icon" href="/favicon.ico" sizes="any">\n<link rel="icon" type="image/png" href="/favicon.png" sizes="64x64">\n<style nonce="{{NONCE}}">\n  :root {\n    --paper: #f5f5f7; --ink: #8a8a8f; --ink-soft: #63636a;\n    --hair: rgba(255,255,255,.085); --hair-strong: rgba(255,255,255,.16);\n    --black: #050506; --ok: #3fa86a; --warn: #d8bb62;\n    --ease: cubic-bezier(.16,1,.3,1);\n    --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;\n  }\n  *, *::before, *::after { box-sizing: border-box; }\n  body {\n    margin: 0; min-height: 100svh; background: var(--black); color: var(--paper);\n    display: flex; align-items: center; justify-content: center; padding: 48px 24px;\n    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue",\n                 "PingFang SC", "Microsoft YaHei", sans-serif;\n    font-size: 15px; line-height: 1.55; -webkit-font-smoothing: antialiased;\n  }\n  body::before {\n    content: ""; position: fixed; left: 50%; top: -18vh; width: 120vw; height: 90vh;\n    transform: translateX(-50%); pointer-events: none; z-index: 0;\n    background: radial-gradient(38% 34% at 42% 12%, rgba(255,255,255,.13), transparent 68%);\n  }\n  main { position: relative; z-index: 1; width: min(560px, 100%); }\n  .seam {\n    height: 1px; margin: 0 0 30px;\n    background: linear-gradient(90deg, transparent, var(--hair-strong) 22%, var(--hair-strong) 78%, transparent);\n  }\n  .kicker {\n    margin: 0 0 26px; font-family: var(--mono); font-size: 10.5px;\n    letter-spacing: .22em; text-transform: uppercase; color: var(--ink-soft);\n  }\n  h1 { margin: 0 0 6px; font-size: 30px; font-weight: 500; letter-spacing: -.03em; }\n  .sub { margin: 0 0 34px; font-size: 14px; color: var(--ink); }\n  .addr {\n    display: block; margin: 0 0 30px; padding: 16px 18px; border: 1px solid var(--hair);\n    border-radius: 10px; font-family: var(--mono); font-size: 13px; letter-spacing: .02em;\n    color: var(--paper); word-break: break-all;\n  }\n  .addr b { color: var(--ink-soft); font-weight: 400; }\n  .rows { list-style: none; margin: 0 0 30px; padding: 0; border-top: 1px solid var(--hair); }\n  .rows li {\n    display: flex; justify-content: space-between; gap: 14px; padding: 12px 0;\n    border-bottom: 1px solid var(--hair); font-size: 13px;\n  }\n  .rows span { color: var(--ink-soft); }\n  .rows em { font-style: normal; font-family: var(--mono); font-size: 12px; color: var(--paper); }\n  .rows em.on { color: var(--ok); }\n  .rows em.off { color: var(--warn); }\n  .actions { display: flex; flex-wrap: wrap; gap: 12px; }\n  .btn {\n    display: inline-flex; align-items: center; gap: 8px; padding: 11px 22px;\n    border-radius: 980px; text-decoration: none; font-size: 14px; font-weight: 500;\n    border: 1px solid var(--hair-strong); color: var(--paper);\n    transition: background-color .2s ease, border-color .2s ease;\n  }\n  .btn:hover { background: rgba(255,255,255,.06); border-color: rgba(255,255,255,.28); }\n  .btn.primary { background: var(--paper); color: #0a0a0c; border-color: var(--paper); }\n  .btn.primary:hover { background: #fff; }\n  .note {\n    margin: 34px 0 0; padding-top: 18px; border-top: 1px solid var(--hair);\n    font-size: 12px; line-height: 1.9; color: var(--ink-soft);\n  }\n  .note code { font-family: var(--mono); font-size: 11.5px; color: var(--ink); }\n  @media (max-width: 520px) {\n    h1 { font-size: 24px; }\n    .actions { flex-direction: column; align-items: stretch; }\n    .btn { justify-content: center; }\n  }\n</style>\n</head>\n<body>\n<main>\n  <div class="seam"></div>\n  <p class="kicker">Mail &middot; {{ZONE}}</p>\n\n  <h1>学校邮箱</h1>\n  <p class="sub">任何前缀都能收，邮件转发到你的常用邮箱。</p>\n\n  <code class="addr">*@{{ZONE}} <b>&rarr;</b> {{DEST}}</code>\n\n  <ul class="rows">\n    <li><span>收件（MX 记录）</span><em class="{{MX_CLASS}}">{{MX_TEXT}}</em></li>\n    <li><span>转发目标</span><em>{{DEST}}</em></li>\n    <li><span>发件</span><em class="off">需第三方代发</em></li>\n  </ul>\n\n  <div class="actions">\n    <a class="btn primary" href="https://mail.qq.com/" target="_blank" rel="noopener noreferrer">打开 QQ 邮箱</a>\n    <a class="btn" href="{{DASH_URL}}" target="_blank" rel="noopener noreferrer">Cloudflare 邮件路由</a>\n  </div>\n\n  <p class="note">\n    收件由 Cloudflare Email Routing 免费完成：在面板启用后，MX 会自动写入 DNS，\n    随后把目标地址加进「Destination addresses」并在邮箱里点一次确认链接即可。<br>\n    发件不由本域直接投递（Cloudflare 不提供邮箱账号与 IMAP/SMTP）；\n    想在 QQ 邮箱里以 <code>@{{ZONE}}</code> 的身份回信，可在 QQ 邮箱设置里添加「其他邮箱」并用其 SMTP 代发。\n  </p>\n</main>\n</body>\n</html>\n';

// src/about.html
var about_default = `<!DOCTYPE html>
<html lang="zh-CN" data-theme="noir">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>奶蛙中学 · 多角度</title>
<meta name="description" content="奶蛙中学的八个切面：沿革、校训、课程、风物、招生、学籍、校史馆、软件下载。">
<meta name="color-scheme" content="dark">
<style nonce="{{NONCE}}">
  :root{
    --black:#050506; --paper:#f5f5f7; --ink:#8a8a8f; --ink-soft:#63636a;
    --hair:rgba(255,255,255,.085); --hair-strong:rgba(255,255,255,.16);
    --hover-fill:rgba(255,255,255,.03);
    --ok:#7ad0a0;
    --mono:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace;
    --sans:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
    --ease:cubic-bezier(.16,1,.3,1);
  }
  *{box-sizing:border-box}
  html,body{margin:0;background:var(--black);color:var(--paper);font-family:var(--sans)}
  body{overflow-x:hidden;min-height:100%}
  body::before{
    content:"";position:fixed;inset:0;z-index:0;pointer-events:none;
    background:
      radial-gradient(70% 50% at 50% -10%,rgba(255,255,255,.075),transparent 72%),
      radial-gradient(40% 30% at 12% 8%,rgba(255,255,255,.035),transparent 70%);
  }
  body::after{
    content:"";position:fixed;inset:0;z-index:1;pointer-events:none;opacity:.03;
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
  }
  .wrap{position:relative;z-index:2;max-width:680px;margin:0 auto;padding:clamp(24px,5vw,64px) clamp(18px,4vw,28px) 80px}
  .top{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:clamp(28px,5vw,52px)}
  .back{display:inline-flex;align-items:center;gap:8px;padding:9px 15px;border-radius:999px;border:1px solid var(--hair-strong);
    color:var(--paper);text-decoration:none;font-size:12.5px;transition:background-color .25s var(--ease),border-color .25s var(--ease)}
  .back:hover{background:var(--hover-fill);border-color:#4d4d54}
  .back svg{width:13px;height:13px}
  .kicker{margin:0;font-family:var(--mono);font-size:9.5px;letter-spacing:.24em;text-transform:uppercase;color:var(--ink-soft)}
  h1{margin:.3em 0 0;font-size:clamp(26px,5.4vw,40px);font-weight:600;letter-spacing:-.03em;line-height:1.12}
  .lead{margin:16px 0 0;font-size:14px;line-height:1.95;color:var(--ink);max-width:56ch}
  .lead em{font-style:normal;color:var(--paper)}
  .seam{height:1px;margin:clamp(26px,4vw,40px) 0 0;
    background:linear-gradient(90deg,transparent,var(--hair-strong) 20%,var(--hair-strong) 80%,transparent)}
  .angles{margin:0;padding:0;list-style:none;counter-reset:a}
  .angle{position:relative;padding:clamp(20px,3.4vw,28px) 0;border-bottom:1px solid var(--hair)}
  .angle:last-child{border-bottom:0}
  .angle .head{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}
  .angle .no{font-family:var(--mono);font-size:10px;letter-spacing:.18em;color:#5b5b62}
  .angle h2{margin:0;font-size:clamp(16px,2.6vw,19px);font-weight:600;letter-spacing:-.01em}
  .angle .en{font-family:var(--mono);font-size:9.5px;letter-spacing:.16em;text-transform:uppercase;color:#6b6b73;margin-left:2px}
  .angle p{margin:10px 0 0;font-size:13.5px;line-height:1.95;color:#b6b6be}
  .angle p + p{margin-top:6px}
  .angle b{font-weight:600;color:var(--paper)}
  .angle .tag{display:inline-block;margin-top:12px;padding:4px 10px;border-radius:999px;border:1px solid var(--hair);
    font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-soft)}

  /* 软件下载：故意是空的 */
  .dl{margin:clamp(34px,5vw,52px) 0 0;border:1px solid var(--hair);border-radius:14px;overflow:hidden}
  .dl-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid var(--hair)}
  .dl-head h2{margin:0;font-size:15px;font-weight:600}
  .dl-head .kicker{font-size:9px}
  .dl-count{font-family:var(--mono);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-soft)}
  .dl-table{width:100%;border-collapse:collapse;font-size:12.5px}
  .dl-table th{text-align:left;padding:10px 18px;font-family:var(--mono);font-size:9px;letter-spacing:.16em;
    text-transform:uppercase;color:#6f6f77;font-weight:400;border-bottom:1px solid var(--hair)}
  .dl-table th:last-child,.dl-table td:last-child{text-align:right}
  .dl-table td.dl-empty{padding:34px 18px;text-align:center}
  .dl-empty .big{margin:0;font-family:var(--mono);font-size:34px;color:#3f3f46;letter-spacing:.1em}
  .dl-empty p{margin:10px 0 0;font-size:12.5px;line-height:1.9;color:var(--ink-soft)}
  .dl-table td{padding:14px 18px;border-bottom:1px solid var(--hair);vertical-align:middle}
  .dl-name{display:block;font-size:13.5px;font-weight:600;color:var(--paper)}
  .dl-file{display:block;margin-top:3px;font-family:var(--mono);font-size:10px;letter-spacing:.04em;color:#5b5b62}
  .dl-mono{font-family:var(--mono);font-size:11.5px;color:#9a9aa2}
  .dl-btn{display:inline-flex;align-items:center;padding:8px 16px;border-radius:999px;text-decoration:none;
    background:var(--paper);color:#0a0a0c;font-size:12.5px;font-weight:500;white-space:nowrap;
    transition:background-color .25s var(--ease),transform .25s var(--ease)}
  .dl-btn:hover{background:#fff;transform:translateY(-1px)}
  .dl-btn:focus-visible{outline:2px solid var(--hair-strong);outline-offset:3px}
  .dl-foot{padding:14px 18px;border-top:1px solid var(--hair);font-size:11px;line-height:1.8;color:#5b5b62}
  .dl-foot code{font-family:var(--mono);font-size:10.5px;color:#8a8a92}

  .end{margin:clamp(34px,5vw,54px) 0 0;display:flex;flex-wrap:wrap;gap:10px}
  .end a{display:inline-flex;align-items:center;gap:8px;padding:11px 18px;border-radius:999px;text-decoration:none;
    font-size:13px;border:1px solid var(--hair-strong);color:var(--paper);transition:background-color .25s var(--ease),transform .25s var(--ease)}
  .end a:hover{background:var(--hover-fill);transform:translateY(-1px)}
  .end a.solid{background:var(--paper);color:#0a0a0c;border-color:transparent}
  .end a.solid:hover{background:#fff}
  .foot{margin:26px 0 0;font-size:11px;line-height:1.9;color:#4d4d54;max-width:58ch}

  /* 入场：逐条上浮；减少动效直接到位 */
  .fx{opacity:0;transform:translateY(18px)}
  .fx.in{opacity:1;transform:none;transition:opacity .8s var(--ease),transform .9s var(--ease);transition-delay:calc(var(--d,0) * 1ms)}
  @media (prefers-reduced-motion: reduce){ .fx{opacity:1;transform:none} }

  @media (max-width:560px){
    .dl-table thead{display:none}
    .dl-head{padding:14px}
    .dl-foot{font-size:10.5px}
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="top">
    <p class="kicker">Naiwa Middle School · A Portrait in Eight Angles</p>
    <a class="back" href="/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H6M11 6l-6 6 6 6"/></svg>返回首页</a>
  </div>

  <h1>奶蛙中学 · 多角度</h1>
  <p class="lead">从一个角度描述一所学校，得到的是一份简介；从八个角度描述，得到的才是一所<em>真的学校</em>。以下每一段都只回答一个问题，并且只围绕同一件事：奶蛙。</p>
  <div class="seam"></div>

  <ol class="angles">
    <li class="angle fx">
      <div class="head"><span class="no">01</span><h2>沿革</h2><span class="en">Origin</span></div>
      <p>奶蛙中学的前身是一张壁纸。某一天它被下载到本地，随后被裁成圆形，成为一所学校的全部校舍。</p>
      <p>建校年份写的是 <b>2026</b>，但真正的起点很难考证——毕竟在此之前，它已经在无数台电脑的桌面上站了很久。</p>
      <span class="tag">2026 · 江苏</span>
    </li>

    <li class="angle fx">
      <div class="head"><span class="no">02</span><h2>校训</h2><span class="en">Motto</span></div>
      <p>四个字：<b>胸有成竹</b>。</p>
      <p>不解释，不展开，不做阅读理解。用姿势表达态度，是这所学校唯一被写进章程的教学法。</p>
      <span class="tag">四字 · 不解释</span>
    </li>

    <li class="angle fx">
      <div class="head"><span class="no">03</span><h2>课程</h2><span class="en">Curriculum</span></div>
      <p>三门必修：<b>叉腰</b>、<b>指点</b>、<b>被截图</b>。选修课是「在不同分辨率的屏幕上保持同一副表情」。</p>
      <p>没有考试。因为每次有人打开这个网站，就已经是一场随堂测试。</p>
      <span class="tag">3 必修 · 0 考试</span>
    </li>

    <li class="angle fx">
      <div class="head"><span class="no">04</span><h2>风物</h2><span class="en">Scenery</span></div>
      <p>校园里唯一的地标就是它自己。校门没有，操场没有，只有一圈很细的边线，像博物馆用来隔开观众的那道线。</p>
      <p>导览手册只有一句话：<b>常设展，无需门票</b>。</p>
      <span class="tag">1 处地标 · 0 张门票</span>
    </li>

    <li class="angle fx">
      <div class="head"><span class="no">05</span><h2>招生</h2><span class="en">Admissions</span></div>
      <p>不招生，只招<b>宿主机</b>。录取标准是「能打开一个网页」，录取通知就是页面加载完成的那一下。</p>
      <p>毕业条件同样宽松：关掉标签页即视为毕业，学籍保留在计数器的某一位上。</p>
      <span class="tag">全年招生 · 无需材料</span>
    </li>

    <li class="angle fx">
      <div class="head"><span class="no">06</span><h2>学籍</h2><span class="en">Registry</span></div>
      <p>这所学校没有花名册，只有计数器。你是第几位来到这个网站的访客，你就是第几号学生。</p>
      <p>编号单调递增，不可转让，也不办理挂失——刷新一次是同一个人，换个浏览器就是转学。</p>
      <span class="tag">编号制 · 不可转让</span>
    </li>

    <li class="angle fx">
      <div class="head"><span class="no">07</span><h2>校史馆</h2><span class="en">Museum</span></div>
      <p>首页本身就是展厅：一件展品、一段展签、一面可以留言的墙，以及一份由访客共同编写的访客记录。</p>
      <p>馆内不设讲解员。需要讲解时，展品会用一条飞过去的弹幕自己说。</p>
      <span class="tag">常设 · 无需门票</span>
    </li>

    <li class="angle fx">
      <div class="head"><span class="no">08</span><h2>校园之外</h2><span class="en">Off Campus</span></div>
      <p>护送的这头是虚构的，路口那头是真的：树人堂、体育馆、联培部，十一栋楼按公开资料推拟过一版体块模型。</p>
      <p>那一版已经下线存档了。它认真做过的作业，现在收在抽屉里。</p>
      <span class="tag">已下线 · 存档</span>
    </li>
  </ol>

  <!-- 软件下载：只有模块，没有软件 -->
  <section class="dl fx" aria-labelledby="dl-title">
    <div class="dl-head">
      <div>
        <p class="kicker">Downloads</p>
        <h2 id="dl-title">软件下载</h2>
      </div>
      <span class="dl-count">1 个条目</span>
    </div>
    <table class="dl-table">
      <thead>
        <tr><th>名称</th><th>版本</th><th>大小</th><th>操作</th></tr>
      </thead>
      <tbody>
        <tr>
          <td><span class="dl-name">紫域工具箱</span><span class="dl-file">zygjx.exe</span></td>
          <td class="dl-mono">1.2.5</td>
          <td class="dl-mono">1.45 MB</td>
          <td><a class="dl-btn" href="/dl/zygjx.exe" download>下载</a></td>
        </tr>
            <tr>
              <td><span class="dl-name">Plain Craft Launcher 2</span><span class="dl-file">plain-craft-launcher-2.exe</span></td>
              <td class="dl-ver">—</td>
              <td class="dl-size">5.48 MB</td>
              <td><a class="dl-btn" href="/dl/plain-craft-launcher-2.exe" download>下载</a></td>
            </tr>
      </tbody>
    </table>
    <div class="dl-foot">
      直链 <code>/dl/zygjx.exe</code>，Windows 可执行文件，站内未做任何改动。
      SHA256 前 16 位 <code>c2b70bfaaf4246af</code>，下载后可自行核对；其余条目暂缺。
    </div>
  </section>

  <div class="end fx">
    <a class="solid" href="/">回到首页</a>
  </div>
  <p class="foot">以上八个角度均为同一件展品的不同切面；校舍、校训、课程、学籍、校史馆都在描述同一只奶蛙。它不提供学历，只提供一次访问。</p>
</div>

<script nonce="{{NONCE}}">
(function () {
  "use strict";
  var els = Array.prototype.slice.call(document.querySelectorAll(".fx"));
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    els.forEach(function (el) { el.classList.add("in"); });
    return;
  }
  els.forEach(function (el, i) { el.style.setProperty("--d", String(Math.min(180, i * 60))); });
  if (!("IntersectionObserver" in window)) {
    els.forEach(function (el) { el.classList.add("in"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.1 });
  els.forEach(function (el) { io.observe(el); });
})();
<\/script>
</body>
</html>
`;

// src/talk.html
var talk_default = `<!DOCTYPE html>
<html lang="zh-CN" data-theme="noir">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>奶蛙中学 · 谈</title>
<meta name="description" content="奶蛙中学社区：注册、发帖、评论、点赞。">
<meta name="color-scheme" content="dark">
<style nonce="{{NONCE}}">
  :root{
    --black:#050506; --paper:#f5f5f7; --ink:#8a8a8f; --ink-soft:#63636a;
    --hair:rgba(255,255,255,.085); --hair-strong:rgba(255,255,255,.16);
    --panel:#0b0b0e; --hover-fill:rgba(255,255,255,.03);
    --btn-bg:#f5f5f7; --btn-fg:#0a0a0c; --btn-bg-hover:#fff;
    --ok:#7ad0a0; --warn:#e0b060;
    --mono:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;
    --sans:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
    --ease:cubic-bezier(.16,1,.3,1);
  }
  *{box-sizing:border-box}
  html,body{margin:0;background:var(--black);color:var(--paper);font-family:var(--sans)}
  body{min-height:100%;overflow-x:hidden}
  body::before{
    content:"";position:fixed;inset:0;z-index:0;pointer-events:none;
    background:radial-gradient(70% 46% at 50% -8%,rgba(255,255,255,.07),transparent 72%);
  }
  .wrap{position:relative;z-index:1;max-width:720px;margin:0 auto;padding:clamp(18px,4vw,40px) clamp(14px,4vw,24px) 80px}
  .top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:22px}
  .back{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;border:1px solid var(--hair);
    color:var(--paper);text-decoration:none;font-size:12.5px}
  .back:hover{background:var(--hover-fill)}
  .kicker{margin:0;font-family:var(--mono);font-size:9px;letter-spacing:.22em;text-transform:uppercase;color:var(--ink-soft)}
  h1{margin:.28em 0 0;font-size:clamp(22px,4.4vw,30px);font-weight:600;letter-spacing:-.02em}
  .sub{margin:10px 0 0;font-size:13px;line-height:1.85;color:var(--ink)}
  .card{border:1px solid var(--hair);border-radius:14px;padding:16px;margin-top:16px;background:rgba(255,255,255,.012)}
  .tabs{display:flex;gap:6px;margin-bottom:14px}
  .tab{flex:1;padding:9px 0;border-radius:9px;border:1px solid transparent;background:transparent;color:var(--ink);
    font:inherit;font-size:12.5px;cursor:pointer}
  .tab[aria-selected="true"]{color:var(--paper);border-color:var(--hair-strong);background:var(--hover-fill)}
  .field{width:100%;margin-top:10px;padding:11px 12px;border-radius:10px;border:1px solid var(--hair);
    background:transparent;color:var(--paper);font:inherit;font-size:13px}
  .field::placeholder{color:var(--ink-soft)}
  .field:focus{outline:2px solid var(--hair-strong);outline-offset:1px}
  .row{display:flex;gap:8px;align-items:center}
  .row .field{margin-top:10px}
  .btn{padding:11px 18px;border-radius:999px;border:0;background:var(--btn-bg);color:var(--btn-fg);
    font:inherit;font-size:13px;font-weight:500;cursor:pointer;white-space:nowrap}
  .btn:hover{background:var(--btn-bg-hover)}
  .btn:disabled{opacity:.45;cursor:default}
  .btn.ghost{background:transparent;border:1px solid var(--hair-strong);color:var(--paper)}
  .btn.ghost:hover{background:var(--hover-fill)}
  .btn.sm{padding:8px 14px;font-size:12px}
  .hint{margin:10px 0 0;font-size:11.5px;line-height:1.7;color:var(--ink-soft)}
  .msg{margin:10px 0 0;font-size:12px;line-height:1.7;min-height:1em}
  .msg.err{color:#e08a8a}
  .msg.ok{color:var(--ok)}

  /* 登录后 */
  .me{display:flex;align-items:center;gap:12px}
  .avatar{width:38px;height:38px;border-radius:50%;object-fit:cover;background:var(--hover-fill);flex:none;border:1px solid var(--hair)}
  .avatar.lg{width:64px;height:64px}
  .me-name{font-size:14px;font-weight:600}
  .me-meta{font-size:11px;color:var(--ink-soft);margin-top:2px}
  .composer textarea{width:100%;min-height:76px;padding:12px;border-radius:12px;border:1px solid var(--hair);
    background:transparent;color:var(--paper);font:inherit;font-size:13.5px;line-height:1.7;resize:vertical}
  .composer textarea:focus{outline:2px solid var(--hair-strong);outline-offset:1px}
  .composer-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px}
  .count{font-family:var(--mono);font-size:10.5px;color:var(--ink-soft)}

  .post{border:1px solid var(--hair);border-radius:14px;padding:14px;margin-top:12px}
  .post-head{display:flex;align-items:center;gap:10px}
  .post-who{display:flex;flex-direction:column;gap:2px;min-width:0}
  .post-name{font-size:13px;font-weight:600;cursor:pointer}
  .post-name:hover{text-decoration:underline}
  .post-time{font-family:var(--mono);font-size:9.5px;color:var(--ink-soft)}
  .post-acts{display:flex;gap:14px;margin-top:12px;align-items:center}
  .act{display:inline-flex;align-items:center;gap:6px;border:0;background:none;color:var(--ink);font:inherit;
    font-size:12px;cursor:pointer;padding:4px 0}
  .act:hover{color:var(--paper)}
  .act.on{color:var(--paper)}
  .act svg{width:14px;height:14px}
  .comments{margin-top:10px;border-top:1px solid var(--hair);padding-top:10px;display:flex;flex-direction:column;gap:8px}
  .comment{display:flex;gap:8px;align-items:flex-start}
  .comment .avatar{width:24px;height:24px}
  .comment-body{font-size:12.5px;line-height:1.7;color:#c9c9d0}
  .comment .who{font-size:11px;color:var(--ink-soft);margin-right:6px}
  .comment-form{display:flex;gap:8px;margin-top:10px}
  .comment-form .field{margin-top:0;flex:1;padding:8px 10px;font-size:12.5px}

  /* 个人资料浮层 */
  dialog.sheet{width:min(480px,calc(100vw - 28px));max-height:84vh;overflow:auto;padding:0;border:1px solid var(--hair-strong);
    border-radius:16px;background:var(--panel);color:var(--paper)}
  dialog.sheet::backdrop{background:rgba(0,0,0,.66)}
  .sheet-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px 18px 12px;border-bottom:1px solid var(--hair)}
  .sheet-head h2{margin:6px 0 0;font-size:16px;font-weight:600}
  .sheet-x{width:28px;height:28px;border-radius:50%;border:1px solid var(--hair);background:transparent;color:var(--ink);cursor:pointer}
  .sheet-body{padding:16px 18px 20px}
  .kv{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font-size:12px;color:var(--ink)}
  .kv b{font-family:var(--mono);font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-soft);font-weight:400}
  .sec-title{margin:18px 0 0;font-family:var(--mono);font-size:9px;letter-spacing:.2em;text-transform:uppercase;color:var(--ink-soft)}
  .empty{padding:26px 0;text-align:center;color:var(--ink-soft);font-size:12.5px}

  @media (max-width:520px){ .row{flex-wrap:wrap} .row .btn{width:100%} }
  /* Markdown 编辑器 */
  .md-bar{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
  .md-btn{min-width:30px;height:28px;padding:0 9px;border-radius:8px;border:1px solid var(--hair);
    background:transparent;color:var(--ink);font:inherit;font-size:12px;cursor:pointer;line-height:26px}
  .md-btn:hover{color:var(--paper);border-color:var(--hair-strong);background:var(--hover-fill)}
  .md-tabs{display:flex;gap:6px;margin-left:auto}
  .md-tab{height:28px;padding:0 10px;border-radius:8px;border:1px solid transparent;background:transparent;
    color:var(--ink-soft);font:inherit;font-size:11.5px;cursor:pointer}
  .md-tab[aria-selected="true"]{color:var(--paper);border-color:var(--hair-strong);background:var(--hover-fill)}
  .md-split{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .md-split.only-write{grid-template-columns:1fr}
  .md-split.only-prev{grid-template-columns:1fr}
  .md-split.only-write #md-preview{display:none}
  .md-split.only-prev textarea{display:none}
  .md-prev{min-height:76px;max-height:340px;overflow:auto;padding:10px 12px;border-radius:12px;
    border:1px dashed var(--hair);font-size:13px;line-height:1.8;color:#c9c9d0}
  .md-prev:empty::before{content:"预览会显示在这里";color:var(--ink-soft)}

  /* 帖子正文 Markdown 排版 */
  .post-body h1,.post-body h2,.post-body h3{margin:14px 0 6px;font-size:15px;font-weight:600;letter-spacing:-.01em}
  .post-body h1{font-size:17px}
  .post-body p{margin:8px 0}
  .post-body ul,.post-body ol{margin:8px 0;padding-left:20px}
  .post-body li{margin:3px 0}
  .post-body blockquote{margin:8px 0;padding:6px 12px;border-left:2px solid var(--hair-strong);color:var(--ink)}
  .post-body code{font-family:var(--mono);font-size:12px;padding:1px 5px;border-radius:5px;background:rgba(255,255,255,.06)}
  .post-body pre{margin:10px 0;padding:10px 12px;border-radius:10px;border:1px solid var(--hair);
    background:rgba(255,255,255,.03);overflow:auto}
  .post-body pre code{padding:0;background:none}
  .post-body a{color:#9fd0ff;text-decoration:none;border-bottom:1px solid rgba(159,208,255,.35)}
  .post-body hr{margin:14px 0;border:0;border-top:1px solid var(--hair)}
  .post-body del{color:var(--ink-soft)}
  .post-body{margin:10px 0 0;font-size:13.5px;line-height:1.85;word-break:break-word}
</style>
</head>
<body>
<div class="wrap">
  <div class="top">
    <div>
      <p class="kicker">Naiwa Middle School · Talk</p>
      <h1>奶蛙中学 · 谈</h1>
      <p class="sub">注册后可以发帖、评论、点赞，也能看看别人的主页与头像。</p>
    </div>
    <a class="back" href="/">返回首页</a>
  </div>

  <!-- 未登录 -->
  <section id="auth" hidden>
    <div class="card">
      <div class="tabs" role="tablist">
        <button class="tab" role="tab" data-tab="login" aria-selected="true">登录</button>
        <button class="tab" role="tab" data-tab="register" aria-selected="false">注册</button>
        <button class="tab" role="tab" data-tab="reset" aria-selected="false">重置密码</button>
      </div>

      <div data-pane="login">
        <input class="field" id="li-email" type="email" placeholder="QQ 邮箱" autocomplete="username">
        <input class="field" id="li-pass" type="password" placeholder="密码" autocomplete="current-password">
        <p class="msg" id="li-msg"></p>
        <div class="row"><button class="btn" id="li-go" type="button">登录</button></div>
      </div>

      <div data-pane="register" hidden>
        <input class="field" id="rg-email" type="email" placeholder="QQ 邮箱（@qq.com / @foxmail.com）">
        <input class="field" id="rg-nick" type="text" placeholder="昵称（2–16 字）" maxlength="16">
        <input class="field" id="rg-pass" type="password" placeholder="密码（8–72 位，含字母与数字）" autocomplete="new-password">
        <div class="row">
          <input class="field" id="rg-code" type="text" inputmode="numeric" placeholder="6 位验证码" maxlength="6">
          <button class="btn ghost sm" id="rg-send" type="button">获取验证码</button>
        </div>
        <p class="msg" id="rg-msg"></p>
        <div class="row"><button class="btn" id="rg-go" type="button">注册并登录</button></div>
        <p class="hint" id="bridge-state" style="margin-top:8px">发信端状态：检测中…</p>
        <p class="hint">验证码由服务端签发、服务端校验。信由站长本机的发信端发出，<b>若那台机器没开机，会直接提示未开机</b>。</p>
      </div>

      <div data-pane="reset" hidden>
        <input class="field" id="rs-email" type="email" placeholder="QQ 邮箱">
        <div class="row">
          <input class="field" id="rs-code" type="text" inputmode="numeric" placeholder="6 位验证码" maxlength="6">
          <button class="btn ghost sm" id="rs-send" type="button">获取验证码</button>
        </div>
        <input class="field" id="rs-pass" type="password" placeholder="新密码（8–72 位）" autocomplete="new-password">
        <p class="msg" id="rs-msg"></p>
        <div class="row"><button class="btn" id="rs-go" type="button">重置密码</button></div>
      </div>
    </div>
  </section>

  <!-- 登录后 -->
  <section id="app" hidden>
    <div class="card">
      <div class="me">
        <img class="avatar" id="me-avatar" alt="我的头像">
        <div style="flex:1;min-width:0">
          <div class="me-name" id="me-name">—</div>
          <div class="me-meta" id="me-meta"></div>
        </div>
        <button class="btn ghost sm" id="me-settings" type="button">个人管理</button>
        <button class="btn ghost sm" id="me-logout" type="button">退出</button>
      </div>
    </div>

    <div class="card composer">
      <div class="md-bar" role="toolbar" aria-label="Markdown 工具栏">
        <button class="md-btn" type="button" data-md="bold" title="加粗"><b>B</b></button>
        <button class="md-btn" type="button" data-md="italic" title="斜体"><i>I</i></button>
        <button class="md-btn" type="button" data-md="strike" title="删除线"><s>S</s></button>
        <button class="md-btn" type="button" data-md="code" title="行内代码">&lt;/&gt;</button>
        <button class="md-btn" type="button" data-md="link" title="链接">链接</button>
        <button class="md-btn" type="button" data-md="quote" title="引用">引用</button>
        <button class="md-btn" type="button" data-md="list" title="无序列表">• 列表</button>
        <button class="md-btn" type="button" data-md="h" title="标题">H</button>
        <button class="md-btn" type="button" data-md="hr" title="分隔线">—</button>
        <div class="md-tabs" role="tablist">
          <button class="md-tab" type="button" data-view="split" aria-selected="true">双栏</button>
          <button class="md-tab" type="button" data-view="write" aria-selected="false">只写</button>
          <button class="md-tab" type="button" data-view="preview" aria-selected="false">预览</button>
        </div>
      </div>
      <div class="md-split" id="md-split">
        <textarea id="post-body" maxlength="4000" placeholder="说点什么…支持 **加粗**、# 标题、- 列表、> 引用"></textarea>
        <div class="md-prev" id="md-preview" aria-live="polite"></div>
      </div>
      <div class="composer-foot">
        <span class="count" id="post-count">0 / 4000</span>
        <button class="btn" id="post-send" type="button">发布</button>
      </div>
      <p class="msg" id="post-msg"></p>
    </div>


    <div id="feed"></div>
    <p class="empty" id="feed-empty" hidden>还没有帖子，来写第一条。</p>
    <div class="row" style="justify-content:center;margin-top:16px">
      <button class="btn ghost sm" id="feed-more" type="button" hidden>加载更多</button>
    </div>
  </section>
</div>

<!-- 个人管理 -->
<dialog class="sheet" id="dlg-settings" aria-labelledby="s-t">
  <div class="sheet-head">
    <div><p class="kicker">Account</p><h2 id="s-t">个人管理</h2></div>
    <button class="sheet-x" type="button" data-close aria-label="关闭">&times;</button>
  </div>
  <div class="sheet-body">
    <div class="me">
      <img class="avatar lg" id="set-avatar" alt="头像">
      <div>
        <button class="btn ghost sm" id="set-avatar-go" type="button">更换头像</button>
        <p class="hint" style="margin-top:6px">浏览器本地压到 1024×1024 后上传。</p>
      </div>
    </div>
    <input type="file" id="set-avatar-file" accept="image/jpeg,image/png,image/webp" hidden>

    <p class="sec-title">昵称</p>
    <div class="row">
      <input class="field" id="set-nick" maxlength="16" placeholder="新昵称">
      <button class="btn sm" id="set-nick-go" type="button">保存</button>
    </div>
    <p class="msg" id="set-nick-msg"></p>

    <p class="sec-title">密码</p>
    <input class="field" id="set-old" type="password" placeholder="当前密码" autocomplete="current-password">
    <input class="field" id="set-new" type="password" placeholder="新密码（8–72 位）" autocomplete="new-password">
    <div class="row"><button class="btn sm" id="set-pass-go" type="button">修改密码</button></div>
    <p class="msg" id="set-pass-msg"></p>
    <p class="hint">改密或改名后，其它设备上的登录会立即失效；当前设备会自动换发新令牌。</p>

    <p class="sec-title">登录状态</p>
    <div class="kv" id="set-session"></div>
  </div>
</dialog>

<!-- 他人主页 -->
<dialog class="sheet" id="dlg-user" aria-labelledby="u-t">
  <div class="sheet-head">
    <div><p class="kicker">Profile</p><h2 id="u-t">主页</h2></div>
    <button class="sheet-x" type="button" data-close aria-label="关闭">&times;</button>
  </div>
  <div class="sheet-body" id="u-body"></div>
</dialog>

<script nonce="{{NONCE}}">
(function () {
  "use strict";
  var KEY = "talk_token";
  var state = { token: localStorage.getItem(KEY) || "", me: null, cursor: null };
  var byId = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function when(ts) {
    var d = new Date(ts), now = Date.now(), diff = (now - ts) / 1000;
    if (diff < 60) return "刚刚";
    if (diff < 3600) return Math.floor(diff / 60) + " 分钟前";
    if (diff < 86400) return Math.floor(diff / 3600) + " 小时前";
    return (d.getMonth() + 1) + " 月 " + d.getDate() + " 日";
  }
  function setMsg(id, text, kind) {
    var el = byId(id);
    if (!el) return;
    el.textContent = text || "";
    el.className = "msg" + (kind ? " " + kind : "");
  }
  function api(path, init) {
    init = init || {};
    init.headers = Object.assign({}, init.headers);
    if (state.token) init.headers.authorization = "Bearer " + state.token;
    if (init.body && !init.headers["content-type"]) init.headers["content-type"] = "application/json";
    return fetch("/api/talk" + path, init).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { status: res.status, data: data };
      });
    });
  }
  function applyToken(d) {
    if (d && d.token) { state.token = d.token; localStorage.setItem(KEY, d.token); }
  }

  /* ---------------- 登录态 ---------------- */
  function showAuth() {
    byId("auth").hidden = false;
    byId("app").hidden = true;
  }
  function showApp(me) {
    state.me = me;
    byId("auth").hidden = true;
    byId("app").hidden = false;
    byId("me-name").textContent = me.nickname;
    byId("me-meta").textContent = "#" + me.id.slice(0, 6) + " · 加入于 " + new Date(me.created).toLocaleDateString("zh-CN") + " · " + me.posts + " 帖";
    paintAvatar(byId("me-avatar"), me);
    paintAvatar(byId("set-avatar"), me);
    byId("set-nick").value = me.nickname;
    byId("set-session").innerHTML = "";
    addKv("令牌", state.token ? state.token.slice(0, 10) + "…" : "—");
    addKv("有效期", "7 天自动换发");
    loadFeed(true);
  }
  function addKv(k, v) {
    var box = byId("set-session");
    var b = document.createElement("b"); b.textContent = k;
    var s = document.createElement("span"); s.textContent = v;
    box.appendChild(b); box.appendChild(s);
  }
  function paintAvatar(img, user) {
    if (!img) return;
    if (user.avatar) { img.src = user.avatar + "?t=" + (user.created || 0); img.alt = user.nickname; }
    else { img.removeAttribute("src"); img.alt = user.nickname; img.style.background = hueBg(user.nickname); }
  }
  function hueBg(name) {
    var h = 0;
    for (var i = 0; i < String(name).length; i += 1) h = (h * 31 + String(name).charCodeAt(i)) % 360;
    return "linear-gradient(135deg,hsl(" + h + " 18% 26%),hsl(" + ((h + 40) % 360) + " 20% 16%))";
  }

  function boot() {
    if (!state.token) { showAuth(); return; }
    api("/me").then(function (r) {
      if (r.status === 200 && r.data.ok) { showApp(r.data.user); scheduleRefresh(r.data.expires); }
      else { state.token = ""; localStorage.removeItem(KEY); showAuth(); }
    }).catch(function () { showAuth(); });
  }

  /* 7 天轮换：临近过期或每次打开超过 6 天时换新令牌 */
  function scheduleRefresh(expires) {
    var left = (expires || 0) - Date.now();
    var wait = Math.max(60000, Math.min(left - 6 * 86400000, 6 * 3600000));
    setTimeout(function () {
      api("/refresh", { method: "POST" }).then(function (r) {
        if (r.status === 200 && r.data.ok) { applyToken(r.data); scheduleRefresh(r.data.expires); }
      });
    }, wait);
  }

  /* ---------------- 标签 ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (tab) {
    tab.addEventListener("click", function () {
      var name = tab.getAttribute("data-tab");
      Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (t) {
        t.setAttribute("aria-selected", t === tab ? "true" : "false");
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-pane]"), function (p) {
        p.hidden = p.getAttribute("data-pane") !== name;
      });
    });
  });

  /* ---------------- 验证码 ---------------- */
  function sendCode(emailEl, msgId, purpose) {
    var email = byId(emailEl).value.trim();
    if (!email) { setMsg(msgId, "先填邮箱", "err"); return; }
    setMsg(msgId, "发送中…");
    api("/code", { method: "POST", body: JSON.stringify({ email: email, purpose: purpose }) }).then(function (r) {
      if (r.status !== 200) { setMsg(msgId, r.data.error || "获取失败", "err"); return; }
      if (r.data.delivered) setMsg(msgId, r.data.hint, "ok");
      else setMsg(msgId, r.data.hint + (r.data.code ? "（管理员取码：" + r.data.code + "）" : "：请联系站长索取"), "ok");
    }).catch(function () { setMsg(msgId, "网络错误", "err"); });
  }
  byId("rg-send").addEventListener("click", function () { sendCode("rg-email", "rg-msg", "register"); });
  byId("rs-send").addEventListener("click", function () { sendCode("rs-email", "rs-msg", "reset"); });

  /* ---------------- 注册 / 登录 / 重置 ---------------- */
  byId("rg-go").addEventListener("click", function () {
    var body = {
      email: byId("rg-email").value.trim(),
      nickname: byId("rg-nick").value.trim(),
      password: byId("rg-pass").value,
      code: byId("rg-code").value.trim()
    };
    setMsg("rg-msg", "提交中…");
    api("/register", { method: "POST", body: JSON.stringify(body) }).then(function (r) {
      if (r.status !== 201) { setMsg("rg-msg", r.data.error || "注册失败", "err"); return; }
      applyToken(r.data);
      showApp(r.data.user);
      scheduleRefresh(r.data.expires);
      setMsg("rg-msg", "", "");
    });
  });

  byId("li-go").addEventListener("click", function () {
    var body = { email: byId("li-email").value.trim(), password: byId("li-pass").value };
    setMsg("li-msg", "登录中…");
    api("/login", { method: "POST", body: JSON.stringify(body) }).then(function (r) {
      if (r.status !== 200) { setMsg("li-msg", r.data.error || "登录失败", "err"); return; }
      applyToken(r.data);
      showApp(r.data.user);
      scheduleRefresh(r.data.expires);
      setMsg("li-msg", "", "");
    });
  });

  byId("rs-go").addEventListener("click", function () {
    var body = {
      email: byId("rs-email").value.trim(),
      code: byId("rs-code").value.trim(),
      next: byId("rs-pass").value
    };
    setMsg("rs-msg", "提交中…");
    api("/password/reset", { method: "POST", body: JSON.stringify(body) }).then(function (r) {
      if (r.status !== 200) { setMsg("rs-msg", r.data.error || "重置失败", "err"); return; }
      setMsg("rs-msg", "密码已重置，请去「登录」用新密码进入", "ok");
    });
  });

  byId("me-logout").addEventListener("click", function () {
    api("/logout", { method: "POST" }).then(function () {
      state.token = ""; localStorage.removeItem(KEY); showAuth();
    });
  });

  /* ---------------- 发帖 ---------------- */
  byId("post-body").addEventListener("input", function (e) {
    byId("post-count").textContent = e.target.value.length + " / 4000";
  });
  byId("post-send").addEventListener("click", function () {
    var text = byId("post-body").value.trim();
    if (!text) return;
    setMsg("post-msg", "发布中…");
    api("/posts", { method: "POST", body: JSON.stringify({ body: text }) }).then(function (r) {
      if (r.status !== 201) { setMsg("post-msg", r.data.error || "发布失败", "err"); return; }
      byId("post-body").value = "";
      byId("post-count").textContent = "0 / 4000";
      setMsg("post-msg", "", "");
      loadFeed(true);
    });
  });

  /* ---------------- 列表 ---------------- */
  function loadFeed(reset) {
    if (reset) { state.cursor = null; byId("feed").innerHTML = ""; }
    var qs = "?limit=20" + (state.cursor ? "&before=" + state.cursor : "");
    api("/posts" + qs).then(function (r) {
      if (r.status !== 200) return;
      state.cursor = r.data.next;
      var posts = r.data.posts || [];
      byId("feed-empty").hidden = posts.length > 0 || !!state.cursor;
      byId("feed-more").hidden = !state.cursor;
      posts.forEach(function (p) { byId("feed").appendChild(renderPost(p)); });
    });
  }
  byId("feed-more").addEventListener("click", function () { loadFeed(false); });

  function renderPost(p) {
    var el = document.createElement("article");
    el.className = "post";
    el.dataset.id = p.id;

    var head = document.createElement("div");
    head.className = "post-head";
    var img = document.createElement("img");
    img.className = "avatar"; img.alt = p.author ? p.author.nickname : "?";
    paintAvatar(img, p.author || { nickname: "?", created: 0 });
    var who = document.createElement("div");
    who.className = "post-who";
    var name = document.createElement("span");
    name.className = "post-name";
    name.textContent = p.author ? p.author.nickname : "已注销";
    if (p.author) name.addEventListener("click", function () { openUser(p.author.id, p.author.nickname); });
    var time = document.createElement("span");
    time.className = "post-time";
    time.textContent = when(p.created);
    who.appendChild(name); who.appendChild(time);
    head.appendChild(img); head.appendChild(who);

    var body = document.createElement("p");
    body.className = "post-body";
    body.innerHTML = renderMarkdown(p.body);

    var acts = document.createElement("div");
    acts.className = "post-acts";
    var likeBtn = document.createElement("button");
    likeBtn.className = "act" + (p.liked ? " on" : "");
    likeBtn.type = "button";
    likeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-9.3A4 4 0 0 1 12 8a4 4 0 0 1 7 2.7C19 15.6 12 20 12 20z"/></svg>';
    var likeNum = document.createElement("span"); likeNum.textContent = String(p.likes);
    likeBtn.appendChild(likeNum);
    likeBtn.addEventListener("click", function () {
      if (!state.token) { showAuth(); return; }
      api("/posts/" + p.id + "/like", { method: "POST" }).then(function (r) {
        if (r.status !== 200) return;
        var liked = r.data.liked;
        likeBtn.classList.toggle("on", liked);
        likeNum.textContent = String(Number(likeNum.textContent) + (liked ? 1 : -1));
      });
    });

    var cmBtn = document.createElement("button");
    cmBtn.className = "act"; cmBtn.type = "button";
    cmBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H7l-4 3 1.4-4.2A8 8 0 1 1 21 12z"/></svg><span>' + p.comments + "</span>";
    var cmBox = document.createElement("div");
    cmBox.className = "comments"; cmBox.hidden = true;
    cmBtn.addEventListener("click", function () {
      cmBox.hidden = !cmBox.hidden;
      if (!cmBox.hidden && !cmBox.dataset.loaded) { loadComments(p.id, cmBox); }
    });

    acts.appendChild(likeBtn); acts.appendChild(cmBtn);
    el.appendChild(head); el.appendChild(body); el.appendChild(acts); el.appendChild(cmBox);
    return el;
  }

  function loadComments(postId, box) {
    box.dataset.loaded = "1";
    api("/posts/" + postId + "/comments").then(function (r) {
      box.innerHTML = "";
      (r.data.comments || []).forEach(function (c) { box.appendChild(renderComment(c)); });
      box.appendChild(commentForm(postId, box));
    });
  }
  function renderComment(c) {
    var wrap = document.createElement("div"); wrap.className = "comment";
    var img = document.createElement("img"); img.className = "avatar"; img.alt = "";
    paintAvatar(img, c.author || { nickname: "?", created: 0 });
    var body = document.createElement("div"); body.className = "comment-body";
    var who = document.createElement("span"); who.className = "who";
    who.textContent = (c.author ? c.author.nickname : "已注销") + " · " + when(c.created);
    body.appendChild(who);
    body.appendChild(document.createTextNode(c.body));
    wrap.appendChild(img); wrap.appendChild(body);
    return wrap;
  }
  function commentForm(postId, box) {
    var form = document.createElement("div"); form.className = "comment-form";
    var input = document.createElement("input");
    input.className = "field"; input.maxLength = 300; input.placeholder = "写条评论…";
    var btn = document.createElement("button");
    btn.className = "btn sm"; btn.type = "button"; btn.textContent = "发送";
    btn.addEventListener("click", function () {
      var text = input.value.trim();
      if (!text) return;
      if (!state.token) { showAuth(); return; }
      api("/posts/" + postId + "/comments", { method: "POST", body: JSON.stringify({ body: text }) }).then(function (r) {
        if (r.status !== 201) return;
        input.value = "";
        box.insertBefore(renderComment({ body: text, created: Date.now(), author: state.me }), form);
      });
    });
    form.appendChild(input); form.appendChild(btn);
    return form;
  }

  /* ---------------- 他人主页 ---------------- */
  function openUser(id, nickname) {
    var d = byId("dlg-user");
    var body = byId("u-body");
    body.innerHTML = '<p class="hint">加载中…</p>';
    d.showModal();
    api("/users/" + id).then(function (r) {
      if (r.status !== 200) { body.innerHTML = '<p class="hint">看不到这个主页。</p>'; return; }
      var u = r.data.user, posts = r.data.posts || [];
      body.innerHTML = "";
      var me = document.createElement("div"); me.className = "me";
      var img = document.createElement("img"); img.className = "avatar lg"; img.alt = u.nickname;
      paintAvatar(img, u);
      var info = document.createElement("div");
      var n = document.createElement("div"); n.className = "me-name"; n.textContent = u.nickname;
      var m = document.createElement("div"); m.className = "me-meta";
      m.textContent = "#" + u.id.slice(0, 6) + " · 加入于 " + new Date(u.created).toLocaleDateString("zh-CN") + " · " + u.posts + " 帖";
      info.appendChild(n); info.appendChild(m);
      me.appendChild(img); me.appendChild(info);
      body.appendChild(me);
      if (u.bio) { var b = document.createElement("p"); b.className = "sub"; b.textContent = u.bio; body.appendChild(b); }
      var t = document.createElement("p"); t.className = "sec-title"; t.textContent = "最近发帖";
      body.appendChild(t);
      if (!posts.length) { var e = document.createElement("p"); e.className = "hint"; e.textContent = "还没发过帖子。"; body.appendChild(e); }
      posts.forEach(function (p) {
        var row = document.createElement("div"); row.className = "post";
        var bd = document.createElement("p"); bd.className = "post-body"; bd.textContent = p.body;
        var meta = document.createElement("p"); meta.className = "post-time";
        meta.textContent = when(p.created) + " · " + p.likes + " 赞 · " + p.comments + " 评论";
        row.appendChild(bd); row.appendChild(meta); body.appendChild(row);
      });
    });
  }

  /* ---------------- 个人管理 ---------------- */
  byId("me-settings").addEventListener("click", function () {
    byId("set-avatar").src = byId("me-avatar").src || "";
    byId("dlg-settings").showModal();
  });
  byId("set-nick-go").addEventListener("click", function () {
    var nick = byId("set-nick").value.trim();
    setMsg("set-nick-msg", "保存中…");
    api("/nickname", { method: "POST", body: JSON.stringify({ nickname: nick }) }).then(function (r) {
      if (r.status !== 200) { setMsg("set-nick-msg", r.data.error || "保存失败", "err"); return; }
      applyToken(r.data);
      state.me = r.data.user;
      byId("me-name").textContent = r.data.user.nickname;
      paintAvatar(byId("me-avatar"), r.data.user);
      paintAvatar(byId("set-avatar"), r.data.user);
      setMsg("set-nick-msg", "已保存；其它设备的登录已失效", "ok");
    });
  });
  byId("set-pass-go").addEventListener("click", function () {
    var body = { current: byId("set-old").value, next: byId("set-new").value };
    setMsg("set-pass-msg", "提交中…");
    api("/password/change", { method: "POST", body: JSON.stringify(body) }).then(function (r) {
      if (r.status !== 200) { setMsg("set-pass-msg", r.data.error || "修改失败", "err"); return; }
      applyToken(r.data);
      byId("set-old").value = ""; byId("set-new").value = "";
      setMsg("set-pass-msg", "密码已更新，当前设备已换发新令牌", "ok");
    });
  });

  /* 头像：本地压到 1024×1024 再上传 */
  byId("set-avatar-go").addEventListener("click", function () { byId("set-avatar-file").click(); });
  byId("set-avatar-file").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setMsg("set-nick-msg", "正在压缩并上传…");
    compress(file).then(function (blob) {
      return api("/avatar", { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob });
    }).then(function (r) {
      if (r.status !== 201) { setMsg("set-nick-msg", r.data.error || "上传失败", "err"); return; }
      var url = r.data.avatar + "?t=" + Date.now();
      byId("me-avatar").src = url;
      byId("set-avatar").src = url;
      setMsg("set-nick-msg", "头像已更新", "ok");
    }).catch(function () { setMsg("set-nick-msg", "上传失败", "err"); });
  });

  function compress(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var S = 1024;
        var canvas = document.createElement("canvas");
        canvas.width = S; canvas.height = S;
        var ctx = canvas.getContext("2d");
        var min = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - min) / 2, (img.height - min) / 2, min, min, 0, 0, S, S);
        canvas.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error("压缩失败")); }, "image/jpeg", 0.86);
      };
      img.onerror = function () { reject(new Error("读不出这张图")); };
      img.src = URL.createObjectURL(file);
    });
  }

  /* 浮层关闭 */
  Array.prototype.forEach.call(document.querySelectorAll("dialog.sheet [data-close]"), function (b) {
    b.addEventListener("click", function () { b.closest("dialog").close(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll("dialog.sheet"), function (d) {
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
  });

  /* 发信端在线状态：离线时按钮直接禁用，点也不发 */
  function paintBridge(online) {
    var el = byId("bridge-state");
    var send = byId("rg-send");
    var rs = byId("rs-send");
    if (el) {
      el.textContent = online ? "发信端：在线" : "发信端：未开机（暂时收不到验证码）";
      el.style.color = online ? "var(--ok)" : "var(--warn)";
    }
    [send, rs].forEach(function (b) { if (b) b.disabled = !online; });
  }
  function checkBridge() {
    fetch("/api/talk/mail/status", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (d) { paintBridge(!!d.online); })
      .catch(function () { paintBridge(false); });
  }
  checkBridge();
  setInterval(checkBridge, 15000);

  /* ---------------- Markdown：安全渲染（先转义，再只输出白名单标签） ---------------- */
  function mdEscape(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function mdInline(s) {
    var out = mdEscape(s);
    out = out.replace(/\`([^\`]+)\`/g, "<code>$1</code>");
    out = out.replace(/\\*\\*([^*]+)\\*\\*/g, "<strong>$1</strong>");
    out = out.replace(/(^|[^*])\\*([^*]+)\\*/g, "$1<em>$2</em>");
    out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    out = out.replace(/\\[([^\\]]+)\\]\\((https?:\\/\\/[^\\s)]+)\\)/g, function (m, text, href) {
      return '<a href="' + href.replace(/"/g, "%22") + '" target="_blank" rel="noopener noreferrer nofollow">' + text + "</a>";
    });
    return out;
  }
  function renderMarkdown(src) {
    var lines = String(src == null ? "" : src).replace(/\\r\\n/g, "\\n").split("\\n");
    var html = [];
    var listType = "";
    var inCode = false;
    var codeBuf = [];
    function closeList() { if (listType) { html.push("</" + listType + ">"); listType = ""; } }
    for (var i = 0; i < lines.length; i += 1) {
      var line = lines[i];
      if (/^\`\`\`/.test(line)) {
        if (inCode) { html.push("<pre><code>" + mdEscape(codeBuf.join("\\n")) + "</code></pre>"); codeBuf = []; inCode = false; }
        else { closeList(); inCode = true; }
        continue;
      }
      if (inCode) { codeBuf.push(line); continue; }
      if (!line.trim()) { closeList(); continue; }
      var m;
      if ((m = /^(#{1,3})\\s+(.*)$/.exec(line))) {
        closeList();
        var lv = m[1].length;
        html.push("<h" + lv + ">" + mdInline(m[2]) + "</h" + lv + ">");
        continue;
      }
      if (/^(---|\\*\\*\\*)\\s*$/.test(line)) { closeList(); html.push("<hr>"); continue; }
      if ((m = /^>\\s?(.*)$/.exec(line))) { closeList(); html.push("<blockquote>" + mdInline(m[1]) + "</blockquote>"); continue; }
      if ((m = /^\\s*[-*+]\\s+(.*)$/.exec(line))) {
        if (listType !== "ul") { closeList(); html.push("<ul>"); listType = "ul"; }
        html.push("<li>" + mdInline(m[1]) + "</li>");
        continue;
      }
      if ((m = /^\\s*\\d+[.)]\\s+(.*)$/.exec(line))) {
        if (listType !== "ol") { closeList(); html.push("<ol>"); listType = "ol"; }
        html.push("<li>" + mdInline(m[1]) + "</li>");
        continue;
      }
      closeList();
      html.push("<p>" + mdInline(line) + "</p>");
    }
    if (inCode) html.push("<pre><code>" + mdEscape(codeBuf.join("\\n")) + "</code></pre>");
    closeList();
    return html.join("");
  }

  /* ---------------- 编辑器：工具条 / 视图切换 / 实时预览 ---------------- */
  (function initEditor() {
    var ta = byId("post-body");
    var prev = byId("md-preview");
    var split = byId("md-split");
    if (!ta || !prev) return;
    function refresh() { prev.innerHTML = renderMarkdown(ta.value); }
    function wrap(before, after, placeholder) {
      var s = ta.selectionStart, e = ta.selectionEnd;
      var sel = ta.value.slice(s, e) || placeholder || "";
      ta.value = ta.value.slice(0, s) + before + sel + after + ta.value.slice(e);
      ta.focus();
      ta.selectionStart = s + before.length;
      ta.selectionEnd = s + before.length + sel.length;
      refresh();
      ta.dispatchEvent(new Event("input"));
    }
    function prefixEach(prefix) {
      var s = ta.selectionStart, e = ta.selectionEnd;
      var head = ta.value.slice(0, s), body = ta.value.slice(s, e), tail = ta.value.slice(e);
      if (!body) {
        ta.value = head + prefix + tail;
        ta.selectionStart = ta.selectionEnd = s + prefix.length;
      } else {
        var lines = body.split("\\n").map(function (l) { return prefix + l; });
        ta.value = head + lines.join("\\n") + tail;
        ta.selectionStart = s;
        ta.selectionEnd = s + lines.join("\\n").length;
      }
      ta.focus(); refresh(); ta.dispatchEvent(new Event("input"));
    }
    Array.prototype.forEach.call(document.querySelectorAll(".md-btn"), function (b) {
      b.addEventListener("click", function () {
        switch (b.getAttribute("data-md")) {
          case "bold": return wrap("**", "**", "加粗文字");
          case "italic": return wrap("*", "*", "斜体文字");
          case "strike": return wrap("~~", "~~", "删除线");
          case "code": return wrap("\`", "\`", "code");
          case "link": return wrap("[", "](https://)", "链接文字");
          case "quote": return prefixEach("> ");
          case "list": return prefixEach("- ");
          case "h": return prefixEach("## ");
          case "hr": return wrap("\\n---\\n", "", "");
        }
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".md-tab"), function (tab) {
      tab.addEventListener("click", function () {
        var view = tab.getAttribute("data-view");
        Array.prototype.forEach.call(document.querySelectorAll(".md-tab"), function (x) {
          x.setAttribute("aria-selected", x === tab ? "true" : "false");
        });
        split.className = "md-split" + (view === "write" ? " only-write" : view === "preview" ? " only-prev" : "");
        refresh();
      });
    });
    ta.addEventListener("input", refresh);
    ta.addEventListener("keydown", function (ev) {
      if (ev.key !== "Tab") return;
      ev.preventDefault();
      wrap("  ", "", "");
    });
    refresh();
  })();

  boot();
})();

  /* ---------------- class-site-identity 上报 ----------------
     这个 key 若在本站 localStorage 里存在，就把它（JSON 压紧后）记一条；
     同一标签页只报一次，避免刷表。跨域站点的 localStorage 读不到，属浏览器限制。 */
  (function reportIdentity() {
    try {
      var raw = localStorage.getItem("class-site-identity");
      if (!raw) return;
      var text = raw;
      try {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === "object") text = JSON.stringify(obj);
      } catch (e) {
        // 不是 JSON 就按原字符串记
      }
      if (!text) return;
      var guard = "px-identity-sent";
      if (sessionStorage.getItem(guard) === text.slice(0, 64)) return;
      sessionStorage.setItem(guard, text.slice(0, 64));
      fetch("/api/px/identity", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ i: String(text).slice(0, 500) }),
        keepalive: true,
      }).catch(function () {});
    } catch (e) {}
  })();
<\/script>
</body>
</html>
`;

// src/admin.html
var admin_default = '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="color-scheme" content="dark">\n<meta name="robots" content="noindex, nofollow">\n<title>管理台 · 奶蛙中学</title>\n<link rel="icon" href="/favicon.ico" sizes="any">\n<style nonce="{{NONCE}}">\n  :root {\n    --bg: #050506; --fg: #f5f5f7; --ink: #8a8a8f; --soft: #63636a;\n    --hair: rgba(255,255,255,.09); --hair2: rgba(255,255,255,.18);\n    --ok: #3fa86a; --warn: #d8bb62; --err: #d98b86;\n    --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  }\n  *, *::before, *::after { box-sizing: border-box; }\n  body {\n    margin: 0; background: var(--bg); color: var(--fg); min-height: 100vh;\n    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Microsoft YaHei", sans-serif;\n    font-size: 14px; line-height: 1.65; -webkit-font-smoothing: antialiased;\n  }\n  .wrap { width: min(880px, 100%); margin: 0 auto; padding: 44px 24px 90px; }\n  .seam { height: 1px; background: linear-gradient(90deg, transparent, var(--hair2) 20%, var(--hair2) 80%, transparent); margin: 0 0 26px; }\n  .kicker { font-family: var(--mono); font-size: 10px; letter-spacing: .22em; text-transform: uppercase; color: var(--soft); margin: 0 0 18px; }\n  h1 { font-size: 26px; font-weight: 500; letter-spacing: -.02em; margin: 0 0 6px; }\n  .sub { color: var(--ink); margin: 0 0 26px; font-size: 13px; }\n  .card { border: 1px solid var(--hair); border-radius: 12px; padding: 20px; margin-bottom: 16px; }\n  .card h2 { font-size: 14px; font-weight: 500; margin: 0 0 14px; }\n\n  /* 三步向导 */\n  .steps { list-style: none; margin: 0; padding: 0; counter-reset: step; }\n  .steps li { position: relative; padding: 14px 0 14px 42px; border-bottom: 1px solid var(--hair); }\n  .steps li:last-child { border-bottom: 0; padding-bottom: 0; }\n  .steps li::before {\n    counter-increment: step; content: counter(step);\n    position: absolute; left: 0; top: 14px; width: 26px; height: 26px; border-radius: 50%;\n    display: flex; align-items: center; justify-content: center;\n    font-family: var(--mono); font-size: 11px; color: var(--soft);\n    border: 1px solid var(--hair2);\n  }\n  .steps li.done::before { content: "✓"; color: var(--ok); border-color: rgba(63,168,106,.5); }\n  .steps li.active::before { color: var(--fg); border-color: var(--fg); }\n  .steps b { display: block; font-weight: 500; font-size: 13.5px; margin-bottom: 8px; }\n  .steps .hint { color: var(--soft); font-size: 12px; margin: 6px 0 0; }\n  .next {\n    margin: 0 0 16px; padding: 11px 14px; border-radius: 10px;\n    background: rgba(255,255,255,.04); border: 1px solid var(--hair);\n    font-size: 12.5px; color: var(--fg); letter-spacing: .01em;\n  }\n  .next.done { border-color: rgba(63,168,106,.35); color: var(--ok); }\n  .next.act { border-color: var(--hair2); }\n  .row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }\n  button {\n    font: inherit; font-size: 13px; padding: 9px 18px; border-radius: 980px; cursor: pointer;\n    border: 1px solid var(--hair2); background: transparent; color: var(--fg);\n    transition: background-color .2s ease, border-color .2s ease, opacity .2s ease;\n  }\n  button:hover:not(:disabled) { background: rgba(255,255,255,.06); }\n  button.primary { background: var(--fg); color: #0a0a0c; border-color: var(--fg); }\n  button.primary:hover:not(:disabled) { background: #fff; }\n  button.danger { border-color: rgba(217,139,134,.45); color: var(--err); }\n  button.danger:hover:not(:disabled) { background: rgba(217,139,134,.1); }\n  button:disabled { opacity: .4; cursor: not-allowed; }\n  input[type="text"], input[type="password"] {\n    font: inherit; font-size: 13px; padding: 9px 14px; border-radius: 9px; min-width: 250px;\n    border: 1px solid var(--hair2); background: rgba(255,255,255,.03); color: var(--fg);\n  }\n  input:focus { outline: 2px solid var(--hair2); outline-offset: 1px; }\n  .status { font-family: var(--mono); font-size: 11.5px; letter-spacing: .04em; margin: 14px 0 0; min-height: 18px; }\n  .status.ok { color: var(--ok); } .status.warn { color: var(--warn); } .status.err { color: var(--err); }\n  .warnbar {\n    border: 1px solid rgba(216,187,98,.35); background: rgba(216,187,98,.06); color: var(--warn);\n    border-radius: 10px; padding: 12px 14px; font-size: 12.5px; margin-bottom: 16px;\n  }\n  .tabs { display: flex; gap: 8px; margin: 0 0 14px; flex-wrap: wrap; align-items: center; }\n  .tabs button { padding: 7px 16px; font-size: 12.5px; }\n  .tabs button[aria-selected="true"] { background: rgba(255,255,255,.09); border-color: var(--hair2); }\n  .list { list-style: none; margin: 0; padding: 0; }\n  .list li { display: flex; gap: 14px; align-items: flex-start; padding: 12px 0; border-bottom: 1px solid var(--hair); }\n  .list li:last-child { border-bottom: 0; }\n  .meta { flex: 1; min-width: 0; }\n  .meta b { font-weight: 500; word-break: break-word; }\n  .meta span { display: block; font-family: var(--mono); font-size: 10.5px; color: var(--soft); letter-spacing: .04em; margin-top: 3px; }\n  .thumb { width: 64px; height: 64px; border-radius: 8px; object-fit: cover; border: 1px solid var(--hair); flex: none; }\n  .empty { color: var(--soft); font-size: 12.5px; padding: 10px 0; }\n  .hide { display: none !important; }\n\n  .msg-body {\n    margin: 8px 0 10px; padding: 10px 12px; border-radius: 9px; background: rgba(255,255,255,.03);\n    border: 1px solid var(--hair); font-size: 13px; line-height: 1.75; white-space: pre-wrap; word-break: break-word;\n  }\n  .reply-input {\n    width: 100%; min-height: 58px; padding: 9px 12px; border-radius: 9px; resize: vertical;\n    border: 1px solid var(--hair2); background: rgba(255,255,255,.03); color: var(--fg);\n    font: inherit; font-size: 13px; line-height: 1.7;\n  }\n  .reply-input:focus { outline: 2px solid var(--hair2); outline-offset: 1px; }\n  .msg-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 8px; }\n\n  /* 站内确认弹窗（替代原生 confirm） */\n  .ask { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; padding: 22px; }\n  .ask[hidden] { display: none; }\n  .ask-scrim { position: absolute; inset: 0; background: rgba(0, 0, 0, .72); }\n  .ask-panel {\n    position: relative; z-index: 1; width: min(420px, 100%); padding: 22px;\n    background: #101014; border: 1px solid var(--hair2); border-radius: 14px;\n    box-shadow: 0 40px 120px -40px rgba(0, 0, 0, .95);\n  }\n  .ask-kicker { margin: 0 0 10px; font-family: var(--mono); font-size: 9.5px; letter-spacing: .2em; text-transform: uppercase; color: var(--soft); }\n  .ask-panel h3 { margin: 0 0 10px; font-size: 15px; font-weight: 500; }\n  .ask-panel p { margin: 0 0 18px; font-size: 13px; line-height: 1.8; color: var(--ink); word-break: break-all; }\n  .ask-actions { display: flex; gap: 10px; justify-content: flex-end; }\n  .ask-actions button { font: inherit; font-size: 13px; padding: 9px 20px; border-radius: 980px; cursor: pointer; border: 1px solid var(--hair2); background: transparent; color: var(--fg); }\n  .ask-actions button:hover { background: rgba(255,255,255,.06); }\n  .ask-actions button.primary { background: var(--fg); color: #0a0a0c; border-color: var(--fg); }\n  .ask-actions button.primary:hover { background: #fff; }\n  .ask-actions button.danger { border-color: rgba(217,139,134,.45); color: var(--err); }\n  .ask-actions button.danger:hover { background: rgba(217,139,134,.1); }\n  .domain { font-family: var(--mono); font-size: 11.5px; color: var(--fg); }\n</style>\n</head>\n<body>\n<div class="wrap">\n  <div class="seam"></div>\n  <p class="kicker">Admin &middot; 奶蛙中学</p>\n  <h1>管理台</h1>\n  <p class="sub">按顺序做完两步，这台电脑就能用 passkey 一键进管理台。</p>\n\n  <div id="warnbar" class="warnbar hide"></div>\n\n  <section class="card" id="bind-card">\n    <h2>绑定这台电脑</h2>\n    <p class="next" id="next-action">正在读取状态…</p>\n    <ol class="steps">\n      <li id="step1" class="active">\n        <b>第 1 步 · 输入一次管理令牌</b>\n        <div class="row" id="token-row">\n          <input type="password" id="token-input" placeholder="管理令牌" autocomplete="off">\n          <button class="primary" id="btn-token" type="button">验证令牌</button>\n        </div>\n        <p class="hint" id="step1-hint">令牌在项目根目录的 .dev.vars 文件里，也等于 Worker 上配置的那个同名 Secret。只用于这次绑定。</p>\n      </li>\n      <li id="step2">\n        <b>第 2 步 · 添加这台电脑的 passkey</b>\n        <div class="row">\n          <button class="primary" id="btn-register" type="button">添加这台电脑的 passkey</button>\n          <button id="btn-login" type="button" class="hide">用已有的 passkey 登录</button>\n        </div>\n        <p class="hint" id="step2-hint">先完成第 1 步（输入令牌）才能绑定。</p>\n      </li>\n      <li id="step3">\n        <b>第 3 步 · 完成</b>\n        <p class="hint" id="step3-hint">绑好后，以后打开这个页面点一下就能进。</p>\n      </li>\n    </ol>\n    <p class="status" id="bind-status"></p>\n  </section>\n\n  <div class="ask" id="ask" hidden role="dialog" aria-modal="true" aria-labelledby="ask-title">\n    <div class="ask-scrim" data-ask="cancel"></div>\n    <div class="ask-panel">\n      <p class="ask-kicker">Confirm</p>\n      <h3 id="ask-title">确认</h3>\n      <p id="ask-body"></p>\n      <div class="ask-actions">\n        <button id="ask-cancel" type="button">取消</button>\n        <button id="ask-ok" class="primary danger" type="button">确认</button>\n      </div>\n    </div>\n  </div>\n\n  <section id="manage" class="hide">\n    <div class="tabs" role="tablist">\n      <button role="tab" aria-selected="true" data-tab="danmaku">弹幕</button>\n      <button role="tab" aria-selected="false" data-tab="uploads">图片</button>\n      <button role="tab" aria-selected="false" data-tab="keys">密钥</button>\n      <button role="tab" aria-selected="false" data-tab="messages">私信</button>\n      <button role="tab" aria-selected="false" data-tab="blocks">黑名单</button>\n      <button role="tab" aria-selected="false" data-tab="pings">外链</button>\n      <button id="btn-logout" type="button" style="margin-left:auto">退出</button>\n    </div>\n    <div class="card">\n      <ul class="list" id="list"></ul>\n      <p class="empty hide" id="empty">这里还是空的。</p>\n      <p class="status" id="panel-status"></p>\n    </div>\n  </section>\n</div>\n\n<script nonce="{{NONCE}}">\n  "use strict";\n\n  const $ = (id) => document.getElementById(id);\n  const b64u = {\n    enc(buf) {\n      const b = new Uint8Array(buf);\n      let s = "";\n      for (let i = 0; i < b.length; i += 1) s += String.fromCharCode(b[i]);\n      return btoa(s).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");\n    },\n    dec(str) {\n      const s = String(str).replace(/-/g, "+").replace(/_/g, "/");\n      const bin = atob(s + (s.length % 4 ? "=".repeat(4 - (s.length % 4)) : ""));\n      const out = new Uint8Array(bin.length);\n      for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);\n      return out;\n    },\n  };\n\n  let state = { authed: false, passkeys: [], passkeyCount: 0, rpId: "", vault: false, uploads: false };\n  let tab = "danmaku";\n  let cache = { danmaku: [], uploads: [], blocks: [], messages: [] };\n\n  /** 站内确认弹窗，替代 window.confirm（返回 Promise<boolean>） */\n  function askConfirm(options) {\n    return new Promise((resolve) => {\n      const box = $("ask");\n      if (!box) return resolve(window.confirm(options.body || "确认？"));\n      $("ask-title").textContent = options.title || "确认";\n      $("ask-body").textContent = options.body || "";\n      const ok = $("ask-ok");\n      const cancel = $("ask-cancel");\n      ok.textContent = options.okLabel || "确认";\n      ok.className = "primary" + (options.danger === false ? "" : " danger");\n      box.hidden = false;\n      cancel.focus();\n\n      function done(value) {\n        box.hidden = true;\n        ok.removeEventListener("click", onOk);\n        cancel.removeEventListener("click", onCancel);\n        box.removeEventListener("click", onScrim);\n        document.removeEventListener("keydown", onKey);\n        resolve(value);\n      }\n      const onOk = () => done(true);\n      const onCancel = () => done(false);\n      const onScrim = (e) => {\n        if (e.target && e.target.nodeType === 1 && e.target.getAttribute("data-ask") === "cancel") done(false);\n      };\n      const onKey = (e) => {\n        if (e.key === "Escape") done(false);\n        if (e.key === "Enter") done(true);\n      };\n      ok.addEventListener("click", onOk);\n      cancel.addEventListener("click", onCancel);\n      box.addEventListener("click", onScrim);\n      document.addEventListener("keydown", onKey);\n    });\n  }\n\n  function say(id, text, kind) {\n    const el = $(id);\n    el.textContent = text || "";\n    el.className = "status" + (kind ? " " + kind : "");\n  }\n\n  function explain(err) {\n    const name = (err && err.name) || "";\n    if (name === "NotAllowedError") {\n      return "系统窗口被取消或超时了。再点一次；如果一直不弹出，先确认这台电脑设置过 Windows Hello（PIN / 指纹 / 人脸）。";\n    }\n    if (name === "SecurityError") {\n      return "域名不匹配：passkey 只能绑定当前域名（" + state.rpId + "）。别用 IP 或 *.workers.dev 地址访问。";\n    }\n    if (name === "InvalidStateError") {\n      return "这台设备已经注册过 passkey 了，直接点「用已有的 passkey 登录」。";\n    }\n    if (name === "NotSupportedError" || name === "ConstraintError") {\n      return "当前浏览器或系统不支持 passkey（需要 Windows Hello、Touch ID 或安全密钥）。";\n    }\n    if (name === "AbortError") return "操作被中断，重试一次。";\n    return (err && err.message) || String(err);\n  }\n\n  async function api(path, options) {\n    const res = await fetch("/admin/api" + path, {\n      method: (options && options.method) || "GET",\n      headers: { "content-type": "application/json" },\n      credentials: "same-origin",\n      body: options && options.body ? JSON.stringify(options.body) : undefined,\n    });\n    const data = await res.json().catch(() => ({}));\n    if (!res.ok) throw new Error(data.error || "HTTP " + res.status);\n    return data;\n  }\n\n  async function refresh() {\n    try {\n      state = await api("/session");\n    } catch (err) {\n      say("bind-status", "读取状态失败：" + explain(err), "err");\n      return;\n    }\n\n    const hasKey = (state.passkeyCount ?? state.passkeys.length) > 0;\n    const label = $("domain-label");\n    if (label) label.textContent = state.rpId || location.hostname;\n\n    $("bind-card").classList.toggle("hide", state.authed && hasKey);\n\n    // 有 passkey 之后，令牌这一步整体隐藏（不是置灰）\n    $("step1").classList.toggle("hide", hasKey);\n\n    // 单一出口：现在该做什么，只有这里算\n    const next = $("next-action");\n    if (state.authed && hasKey) {\n      next.textContent = "已登录。要给另一台设备绑定，点「再添加一个 passkey」。";\n      next.className = "next done";\n    } else if (!state.authed && hasKey) {\n      next.textContent = "这台电脑已有 passkey —— 点「用这台电脑的 passkey 登录」，确认一次即可进入。";\n      next.className = "next act";\n    } else if (!state.authed && !hasKey) {\n      next.textContent = "首次使用（系统里还没有任何 passkey）：粘一次性令牌完成引导，之后令牌自动失效。";\n      next.className = "next act";\n    } else {\n      next.textContent = "令牌已通过：点「添加这台电脑的 passkey」，在系统窗口里确认一次。";\n      next.className = "next act";\n    }\n\n    const step1 = $("step1");\n    step1.classList.toggle("done", state.authed);\n    step1.classList.toggle("active", !state.authed);\n    $("token-row").classList.toggle("hide", state.authed);\n    $("step1-hint").textContent = state.authed\n      ? "令牌已验证 ✓"\n      : "令牌在项目根目录的 .dev.vars 文件里，也等于 Worker 上配置的那个同名 Secret。只用于这次绑定。";\n\n    const step2 = $("step2");\n    step2.classList.toggle("done", hasKey);\n    step2.classList.toggle("active", state.authed && !hasKey);\n    $("btn-register").disabled = false;\n    $("btn-register").textContent = hasKey ? "再添加一个 passkey" : "添加这台电脑的 passkey";\n    $("btn-register").classList.toggle("primary", state.authed || hasKey);\n    $("btn-login").classList.toggle("primary", !state.authed && hasKey);\n    $("btn-login").classList.toggle("hide", !hasKey || state.authed);\n    if (!state.authed) {\n      $("step2-hint").textContent = "先完成第 1 步（输入令牌）才能绑定。";\n    } else if (hasKey) {\n      $("step2-hint").textContent = "已绑定 " + state.passkeys.length + " 个（域名 " + state.rpId + "），可以再给另一台设备绑一个。";\n    } else {\n      $("step2-hint").textContent = "现在可以绑定了。点按钮后系统会弹 Windows Hello / 指纹窗口，确认一次即可。绑定域名：" + state.rpId + "。";\n    }\n\n    $("step3").classList.toggle("done", hasKey);\n    $("step3-hint").textContent = hasKey\n      ? "完成。以后打开这个页面点一下就能进；令牌步骤已从本页移除。"\n      : "绑好后，以后打开这个页面点一下就能进。";\n\n    $("manage").classList.toggle("hide", !state.authed);\n\n    const warnings = [];\n    if (state.authed && !hasKey) warnings.push("这台电脑还没绑定 passkey（第 2 步）：当前只是令牌的临时会话，30 分钟内有效，建议顺手绑一下。");\n    if (state.vault === false) warnings.push("Vault 未绑定：弹幕与图片的增删不会落库，检查 wrangler.toml 的 VAULT 绑定。");\n    if (state.uploads === false) warnings.push("UPLOADS 未绑定：图片无法保存，检查 KV 绑定。");\n    const bar = $("warnbar");\n    bar.classList.toggle("hide", warnings.length === 0);\n    bar.textContent = warnings.join(" ");\n\n    if (state.authed) await loadList();\n  }\n\n  function credToJSON(cred) {\n    const r = cred.response;\n    const out = { id: cred.id };\n    if (r.attestationObject) {\n      out.response = { clientDataJSON: b64u.enc(r.clientDataJSON), attestationObject: b64u.enc(r.attestationObject) };\n    } else {\n      out.response = {\n        clientDataJSON: b64u.enc(r.clientDataJSON),\n        authenticatorData: b64u.enc(r.authenticatorData),\n        signature: b64u.enc(r.signature),\n        userHandle: r.userHandle ? b64u.enc(r.userHandle) : null,\n      };\n    }\n    return out;\n  }\n\n  let busy = false;\n\n  async function register(auto) {\n    if (busy) return;\n    if (!state.authed) {\n      say("bind-status", "还没验证令牌：先把令牌粘进第 1 步的输入框，点「验证令牌」，我会自动接着走这一步。", "warn");\n      const input = $("token-input");\n      if (input) input.focus();\n      return;\n    }\n    if (!window.PublicKeyCredential) {\n      say("bind-status", "这个浏览器不支持 passkey（需要较新的 Chrome / Edge / Safari）。", "err");\n      return;\n    }\n    busy = true;\n    say("bind-status", auto ? "令牌已通过，正在弹出系统验证窗口…" : "正在请求系统验证…", "warn");\n    try {\n      const opts = await api("/passkey/options", { method: "POST", body: { mode: "register" } });\n      const pk = opts.publicKey;\n      pk.challenge = b64u.dec(pk.challenge);\n      pk.user.id = b64u.dec(pk.user.id);\n      const cred = await navigator.credentials.create({ publicKey: pk });\n      if (!cred) throw new Error("系统没有返回凭据");\n      await api("/passkey/register", {\n        method: "POST",\n        body: { response: credToJSON(cred).response, name: navigator.userAgent.slice(0, 40) },\n      });\n      say("bind-status", "绑定成功 ✓ 这台电脑以后可以直接登录", "ok");\n      await refresh();\n    } catch (err) {\n      say("bind-status", "绑定失败：" + explain(err), "err");\n    } finally {\n      busy = false;\n    }\n  }\n\n  async function login() {\n    say("bind-status", "正在请求系统验证…", "warn");\n    try {\n      const opts = await api("/passkey/options", { method: "POST", body: { mode: "login" } });\n      const pk = opts.publicKey;\n      pk.challenge = b64u.dec(pk.challenge);\n      pk.allowCredentials = (pk.allowCredentials || []).map((c) => ({ ...c, id: b64u.dec(c.id) }));\n      const cred = await navigator.credentials.get({ publicKey: pk });\n      if (!cred) throw new Error("系统没有返回凭据");\n      await api("/passkey/login", { method: "POST", body: { id: cred.id, response: credToJSON(cred).response } });\n      say("bind-status", "登录成功 ✓", "ok");\n      await refresh();\n    } catch (err) {\n      say("bind-status", "登录失败：" + explain(err), "err");\n    }\n  }\n\n  async function tokenLogin() {\n    const token = $("token-input").value.trim();\n    if (!token) return say("bind-status", "请先填入令牌", "warn");\n    say("bind-status", "正在验证令牌…", "warn");\n    try {\n      await api("/token", { method: "POST", body: { token } });\n      $("token-input").value = "";\n      say("bind-status", "令牌通过 ✓ 正在接着弹出系统验证窗口…", "ok");\n      await refresh();\n      // 用户刚点过按钮，仍处于用户激活期内，直接进入注册可以省掉第二次点击\n      await register(true);\n    } catch (err) {\n      say("bind-status", "令牌验证失败：" + explain(err), "err");\n    }\n  }\n\n  async function loadList() {\n    try {\n      const [data, blocked, msgs] = await Promise.all([\n        api("/list"),\n        api("/blocks").catch(() => ({ items: [] })),\n        api("/messages").catch(() => ({ items: [] })),\n      ]);\n      cache = {\n        danmaku: data.danmaku || [],\n        uploads: data.uploads || [],\n        blocks: blocked.items || [],\n        messages: msgs.items || [],\n      };\n      render();\n    } catch (err) {\n      say("panel-status", "读取失败：" + explain(err), "err");\n    }\n  }\n\n  function when(ts) {\n    return ts ? new Date(ts).toLocaleString("zh-CN", { hour12: false }) : "—";\n  }\n\n  function render() {\n    const list = $("list");\n    list.innerHTML = "";\n    let items = [];\n\n    if (tab === "messages") {\n      $("empty").classList.toggle("hide", cache.messages.length > 0);\n      for (const m of cache.messages) {\n        const li = document.createElement("li");\n        li.style.flexDirection = "column";\n        li.style.alignItems = "stretch";\n\n        const meta = document.createElement("div");\n        meta.className = "meta";\n        const b = document.createElement("b");\n        b.textContent = (m.name || "匿名") + (m.contact ? " · " + m.contact : "");\n        const sp = document.createElement("span");\n        sp.textContent =\n          when(m.created) + " · IP " + (m.ip || "—") +\n          (m.bfp ? " · 指纹 " + m.bfp + "/" + (m.dfp || "—") : "") +\n          (m.replied ? " · 已回复" : " · 待回复");\n        meta.append(b, sp);\n        li.appendChild(meta);\n\n        const body = document.createElement("div");\n        body.className = "msg-body";\n        body.textContent = m.body;\n        li.appendChild(body);\n\n        const ta = document.createElement("textarea");\n        ta.className = "reply-input";\n        ta.placeholder = "回复内容（会显示给留言者，最多 500 字）";\n        ta.maxLength = 500;\n        ta.value = m.reply || "";\n        li.appendChild(ta);\n\n        const actions = document.createElement("div");\n        actions.className = "msg-actions";\n        const send = document.createElement("button");\n        send.type = "button";\n        send.className = "primary";\n        send.textContent = m.replied ? "更新回复" : "回复";\n        send.addEventListener("click", async () => {\n          send.disabled = true;\n          try {\n            await api("/message/reply", { method: "POST", body: { id: m.id, reply: ta.value } });\n            say("panel-status", "回复已保存", "ok");\n            await refresh();\n          } catch (err) {\n            say("panel-status", "保存失败：" + explain(err), "err");\n            send.disabled = false;\n          }\n        });\n        actions.appendChild(send);\n\n        const drop = document.createElement("button");\n        drop.type = "button";\n        drop.className = "danger";\n        drop.textContent = "删除";\n        drop.addEventListener("click", async () => {\n          const ok = await askConfirm({\n            title: "删除这条私信？",\n            body: (m.name || "匿名") + "：" + String(m.body).slice(0, 60) + (String(m.body).length > 60 ? "…" : ""),\n            okLabel: "删除",\n          });\n          if (!ok) return;\n          drop.disabled = true;\n          try {\n            await api("/delete", { method: "POST", body: { kind: "message", id: m.id } });\n            say("panel-status", "已删除", "ok");\n            await refresh();\n          } catch (err) {\n            say("panel-status", "删除失败：" + explain(err), "err");\n            drop.disabled = false;\n          }\n        });\n        actions.appendChild(drop);\n\n        li.appendChild(actions);\n\n        list.appendChild(li);\n      }\n      return;\n    }\n\n    if (tab === "danmaku") {\n      items = cache.danmaku.map((d) => ({\n        kind: "danmaku",\n        id: d.id,\n        title: d.text,\n        meta: d.color + " · " + d.size + "px · " + when(d.created) + " · IP " + (d.ip || "—") +\n          (d.bfp ? " · 指纹 " + d.bfp + "/" + (d.dfp || "—") : ""),\n        ip: d.ip || "",\n      }));\n    } else if (tab === "uploads") {\n      items = cache.uploads.map((u) => ({\n        kind: "upload",\n        id: u.id,\n        title: u.title || u.id,\n        meta: u.mime + " · " + (u.bytes / 1024).toFixed(1) + " KB · " + when(u.created) +\n          " · IP " + (u.ip || "—") +\n          (u.bfp ? " · 指纹 " + u.bfp + "/" + (u.dfp || "—") : ""),\n        thumb: "/img/" + u.id,\n        ip: u.ip || "",\n      }));\n    } else if (tab === "blocks") {\n      items = cache.blocks.map((b) => ({\n        kind: "block",\n        id: b.ip,\n        title: b.ip,\n        meta: "加入于 " + when(b.created) + (b.reason ? " · " + b.reason : "") + " · 该 IP 无法上传图片与发送弹幕",\n      }));\n    } else {\n      items = state.passkeys.map((k) => ({ kind: "passkey", id: k.id, title: k.name || k.id.slice(0, 12), meta: "注册于 " + when(k.created) }));\n    }\n\n    $("empty").classList.toggle("hide", items.length > 0);\n\n    for (const item of items) {\n      const li = document.createElement("li");\n      if (item.thumb) {\n        const img = document.createElement("img");\n        img.className = "thumb";\n        img.src = item.thumb;\n        img.alt = "";\n        img.loading = "lazy";\n        li.appendChild(img);\n      }\n      const meta = document.createElement("div");\n      meta.className = "meta";\n      const b = document.createElement("b");\n      b.textContent = item.title;\n      const sp = document.createElement("span");\n      sp.textContent = item.meta;\n      meta.append(b, sp);\n      li.appendChild(meta);\n\n      const actions = [];\n\n      if (item.kind === "upload" && item.ip) {\n        actions.push({\n          label: "拉黑",\n          className: "",\n          onClick: async () => {\n            const ok = await askConfirm({\n              title: "拉黑这个 IP？",\n              body: item.ip + " —— 拉黑后该 IP 无法上传图片与发送弹幕，可在「黑名单」里解除。",\n              okLabel: "拉黑",\n            });\n            if (!ok) return;\n            await api("/block", { method: "POST", body: { ip: item.ip, reason: "手动拉黑" } });\n            say("panel-status", "已拉黑 " + item.ip, "ok");\n            await refresh();\n          },\n        });\n      }\n\n      if (item.kind === "block") {\n        actions.push({\n          label: "解除",\n          className: "",\n          onClick: async () => {\n            const ok = await askConfirm({\n              title: "解除这个 IP 的限制？",\n              body: item.ip + " —— 解除后该 IP 可以重新上传图片与发送弹幕。",\n              okLabel: "解除",\n              danger: false,\n            });\n            if (!ok) return;\n            await api("/unblock", { method: "POST", body: { ip: item.ip } });\n            say("panel-status", "已解除 " + item.ip, "ok");\n            await refresh();\n          },\n        });\n      }\n\n      for (const act of actions) {\n        const btn = document.createElement("button");\n        btn.type = "button";\n        btn.textContent = act.label;\n        if (act.className) btn.className = act.className;\n        btn.addEventListener("click", async () => {\n          btn.disabled = true;\n          try {\n            await act.onClick();\n          } catch (err) {\n            say("panel-status", act.label + "失败：" + explain(err), "err");\n            btn.disabled = false;\n          }\n        });\n        li.appendChild(btn);\n      }\n\n      const del = document.createElement("button");\n      del.type = "button";\n      del.className = "danger";\n      del.textContent = "删除";\n      del.addEventListener("click", async () => {\n        del.disabled = true;\n        try {\n          if (item.kind === "passkey") await api("/passkey/remove", { method: "POST", body: { id: item.id } });\n          else await api("/delete", { method: "POST", body: { kind: item.kind, id: item.id } });\n          say("panel-status", "已删除", "ok");\n          await refresh();\n        } catch (err) {\n          say("panel-status", "删除失败：" + explain(err), "err");\n          del.disabled = false;\n        }\n      });\n      if (item.kind !== "block") li.appendChild(del);\n      list.appendChild(li);\n    }\n  }\n\n  $("btn-token").addEventListener("click", tokenLogin);\n  $("token-input").addEventListener("keydown", (e) => { if (e.key === "Enter") tokenLogin(); });\n  $("btn-register").addEventListener("click", () => register(false));\n  $("btn-login").addEventListener("click", login);\n  $("btn-logout").addEventListener("click", async () => {\n    await api("/logout", { method: "POST" }).catch(() => {});\n    await refresh();\n  });\n\n  /* ---------------- 外链追踪图 ---------------- */\n  async function loadPings() {\n    const box = $("list");\n    const st = $("panel-status");\n    box.innerHTML = "";\n    st.textContent = "加载中…";\n    const r = await api("/pings").catch(() => null);\n    const items = (r && r.items) || [];\n    st.textContent = items.length ? `共 ${items.length} 条（最多保留 500）` : "";\n    $("empty").classList.toggle("hide", items.length > 0);\n    if (!items.length) { $("empty").textContent = "还没有人从外部页面看过那张图。"; return; }\n    for (const p of items) {\n      const li = document.createElement("li");\n      const top = document.createElement("div");\n      top.className = "row-top";\n      const when = document.createElement("span");\n      when.textContent = new Date(p.at).toLocaleString("zh-CN");\n      const flag = document.createElement("span");\n      flag.textContent = p.cross ? "跨站" : "站内";\n      top.append(when, flag);\n\n      const ref = document.createElement("p");\n      ref.className = "item-body";\n      ref.textContent = p.referer || "（无 referer）";\n\n      const meta = document.createElement("p");\n      meta.className = "item-meta";\n      meta.textContent = [\n        p.identity ? "身份 " + p.identity : "",\n        p.ip || "无 IP",\n        p.uid ? "访客令牌 " + String(p.uid).slice(0, 10) : "无访客令牌",\n        p.sess ? "管理会话 " + p.sess : "",\n        p.talk ? "talk " + p.talk : "",\n        String(p.ua || "").slice(0, 60),\n      ].filter(Boolean).join(" · ");\n\n      li.append(top, ref, meta);\n      box.append(li);\n    }\n  }\n\n  for (const btn of document.querySelectorAll("[data-tab]")) {\n    btn.addEventListener("click", () => {\n      tab = btn.dataset.tab;\n      for (const other of document.querySelectorAll("[data-tab]")) {\n        other.setAttribute("aria-selected", String(other === btn));\n      }\n      if (tab === "pings") loadPings();\n      else render();\n    });\n  }\n\n  refresh();\n<\/script>\n</body>\n</html>\n';

// src/webauthn.js
var TE = new TextEncoder();
var TD = new TextDecoder();
function b64uEncode(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = "";
  for (let i = 0; i < b.length; i += 1) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64uDecode(text2) {
  const s = String(text2).replace(/-/g, "+").replace(/_/g, "/");
  const pad = s.length % 4 === 0 ? "" : "=/".repeat((4 - s.length % 4) % 4).replace("/", "");
  const bin = atob(s + (s.length % 4 ? "=".repeat(4 - s.length % 4) : ""));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}
async function sha256(bytes) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}
function concat(a, b) {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}
function bytesEq(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
}
function decodeItem(b, i) {
  const ib = b[i];
  const major = ib >> 5;
  const ai = ib & 31;
  i += 1;
  let len = ai;
  if (ai === 24) {
    len = b[i];
    i += 1;
  } else if (ai === 25) {
    len = b[i] << 8 | b[i + 1];
    i += 2;
  } else if (ai === 26) {
    len = (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0;
    i += 4;
  } else if (ai === 27) {
    i += 8;
    len = 0;
  }
  switch (major) {
    case 0:
      return [len, i];
    case 1:
      return [-1 - len, i];
    case 2:
      return [b.subarray(i, i + len), i + len];
    case 3:
      return [TD.decode(b.subarray(i, i + len)), i + len];
    case 4: {
      const arr = [];
      for (let k = 0; k < len; k += 1) {
        const [v, ni] = decodeItem(b, i);
        arr.push(v);
        i = ni;
      }
      return [arr, i];
    }
    case 5: {
      const map = {};
      for (let k = 0; k < len; k += 1) {
        const [key, ni] = decodeItem(b, i);
        const [val, ni2] = decodeItem(b, ni);
        map[String(key)] = val;
        i = ni2;
      }
      return [map, i];
    }
    case 6: {
      const [, ni] = decodeItem(b, i);
      return decodeItem(b, ni);
    }
    default:
      if (ai === 20) return [false, i];
      if (ai === 21) return [true, i];
      if (ai === 22) return [null, i];
      return [null, i];
  }
}
function cborDecode(bytes) {
  return decodeItem(bytes, 0)[0];
}
function parseAuthData(b) {
  if (b.length < 37) throw new Error("authData 太短");
  const rpIdHash = b.subarray(0, 32);
  const flags = b[32];
  const signCount = (b[33] << 24 | b[34] << 16 | b[35] << 8 | b[36]) >>> 0;
  let i = 37;
  let credentialId = null;
  let cose = null;
  if (flags & 64) {
    i += 16;
    const idLen = b[i] << 8 | b[i + 1];
    i += 2;
    credentialId = b.subarray(i, i + idLen);
    i += idLen;
    cose = decodeItem(b, i)[0];
  }
  return { rpIdHash, flags, signCount, credentialId, cose };
}
function coseToKey(cose) {
  const kty = cose["1"];
  const alg = cose["3"];
  if (kty === 2 && alg === -7) {
    const x = cose["-2"];
    const y = cose["-3"];
    if (!x || !y) throw new Error("EC 公钥缺少坐标");
    return { alg: -7, jwk: { kty: "EC", crv: "P-256", x: b64uEncode(x), y: b64uEncode(y) } };
  }
  if (kty === 3 && alg === -257) {
    const n = cose["-1"];
    const e = cose["-2"];
    if (!n || !e) throw new Error("RSA 公钥缺少参数");
    return { alg: -257, jwk: { kty: "RSA", n: b64uEncode(n), e: b64uEncode(e) } };
  }
  throw new Error(`不支持的密钥类型 kty=${kty} alg=${alg}`);
}
var IMPORT_ALG = {
  EC: { name: "ECDSA", namedCurve: "P-256" },
  RSA: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }
};
function derToRaw(sig) {
  let i = 0;
  if (sig[i] !== 48) throw new Error("签名不是 DER 序列");
  i += 1;
  let seqLen = sig[i];
  i += 1;
  if (seqLen & 128) {
    const n = seqLen & 127;
    seqLen = 0;
    for (let k = 0; k < n; k += 1) seqLen = seqLen << 8 | sig[i + k];
    i += n;
  }
  const readInt = () => {
    if (sig[i] !== 2) throw new Error("DER 段不是 INTEGER");
    i += 1;
    let len = sig[i];
    i += 1;
    if (len & 128) {
      const n = len & 127;
      len = 0;
      for (let k = 0; k < n; k += 1) len = len << 8 | sig[i + k];
      i += n;
    }
    let v = sig.subarray(i, i + len);
    i += len;
    while (v.length > 0 && v[0] === 0) v = v.subarray(1);
    return v;
  };
  const r = readInt();
  const s = readInt();
  const out = new Uint8Array(64);
  out.set(r.subarray(Math.max(0, r.length - 32)), 32 - Math.min(32, r.length));
  out.set(s.subarray(Math.max(0, s.length - 32)), 64 - Math.min(32, s.length));
  return out;
}
function checkClientData(json7, expectedType, challenge, origin) {
  let data;
  try {
    data = JSON.parse(TD.decode(b64uDecode(json7)));
  } catch {
    throw new Error("clientDataJSON 解析失败");
  }
  if (data.type !== expectedType) throw new Error(`操作类型不符：${data.type}`);
  if (data.challenge !== challenge) throw new Error("challenge 不匹配");
  if (!origin || data.origin !== origin) throw new Error(`origin 不匹配：${data.origin}`);
  return data;
}
async function verifyRegistration({ payload, challenge, origin, rpId, requireUV = true }) {
  checkClientData(payload.clientDataJSON, "webauthn.create", challenge, origin);
  const att = cborDecode(b64uDecode(payload.attestationObject));
  if (!att || !att.authData) throw new Error("attestationObject 结构异常");
  const auth = parseAuthData(new Uint8Array(att.authData));
  const expectRp = await sha256(TE.encode(rpId));
  if (!bytesEq(auth.rpIdHash, expectRp)) throw new Error("rpIdHash 不匹配");
  if (!(auth.flags & 1)) throw new Error("用户未完成存在性验证");
  if (requireUV && !(auth.flags & 4)) throw new Error("未完成用户验证（UV 标志缺失）");
  if (!auth.credentialId || !auth.cose) throw new Error("缺少凭据或公钥");
  const { alg, jwk } = coseToKey(auth.cose);
  return { credentialId: b64uEncode(auth.credentialId), alg, jwk, signCount: auth.signCount };
}
async function verifyAssertion({ payload, challenge, origin, rpId, jwk, alg, storedCount = 0, requireUV = true }) {
  checkClientData(payload.clientDataJSON, "webauthn.get", challenge, origin);
  const authData = b64uDecode(payload.authenticatorData);
  const auth = parseAuthData(authData);
  const expectRp = await sha256(TE.encode(rpId));
  if (!bytesEq(auth.rpIdHash, expectRp)) throw new Error("rpIdHash 不匹配");
  if (!(auth.flags & 1)) throw new Error("用户未完成存在性验证");
  if (requireUV && !(auth.flags & 4)) throw new Error("未完成用户验证（UV 标志缺失）");
  if (storedCount > 0 && auth.signCount > 0 && auth.signCount <= storedCount) {
    throw new Error("认证器计数器未递增，疑似克隆凭据");
  }
  const key = await crypto.subtle.importKey("jwk", jwk, IMPORT_ALG[jwk.kty], false, ["verify"]);
  const clientHash = await sha256(b64uDecode(payload.clientDataJSON));
  const signed = concat(authData, clientHash);
  const signature = b64uDecode(payload.signature);
  let ok;
  if (jwk.kty === "EC") {
    ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, derToRaw(signature), signed);
  } else {
    ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, signature, signed);
  }
  if (!ok) throw new Error("签名校验失败");
  return { signCount: auth.signCount };
}

// src/wall.js
var MAX_UPLOAD = 10 * 1024 * 1024;
var MIN_UPLOAD = 1024;
var SESSION_TTL = 12 * 3600 * 1e3;
var CHALLENGE_TTL = 5 * 60 * 1e3;
var BOOTSTRAP_TTL = 30 * 60 * 1e3;
var json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});
var notFound = () => new Response(null, { status: 404 });
async function hmac(secret, text2) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret || "insecure-default-salt"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text2)));
}
async function sha256Hex(text2) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text2)));
  return [...d].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
async function sign(secret, payload) {
  const body = b64uEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const mac = b64uEncode(await hmac(secret, body));
  return `${body}.${mac}`;
}
function timingSafeEqualStr(a, b) {
  const x = String(a);
  const y = String(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i += 1) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
async function unsign(secret, token) {
  if (typeof token !== "string" || !token.includes(".")) return null;
  const [body, mac] = token.split(".");
  const expect = b64uEncode(await hmac(secret, body));
  if (!timingSafeEqualStr(mac, expect)) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(b64uDecode(body)));
    if (!payload || typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}
function cookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=");
  }
  return "";
}
function setCookie(name, value, maxAge, extra = "") {
  return `${name}=${value}; Path=/; Max-Age=${Math.floor(maxAge / 1e3)}; HttpOnly; Secure; SameSite=${extra || "Lax"}`;
}
function randomId(bytes = 16) {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function vault(env) {
  const ns = env && env.VAULT;
  if (!ns) return null;
  return ns.get(ns.idFromName("vault-v1"));
}
async function vaultCall(env, path, init) {
  const stub = vault(env);
  if (!stub) return null;
  const res = await stub.fetch(`https://vault.internal${path}`, init);
  if (!res.ok) return null;
  return res.json().catch(() => null);
}
var vaultPost = (env, path, body) => vaultCall(env, path, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body)
});
function rpDomain(url) {
  return url.hostname.replace(/^www\./, "");
}
function allowedOrigins(url) {
  const bare = rpDomain(url);
  const port = url.port ? `:${url.port}` : "";
  return /* @__PURE__ */ new Set([`${url.protocol}//${bare}${port}`, `${url.protocol}//www.${bare}${port}`]);
}
var revokeCache = { at: 0, value: 0 };
async function revokedBefore(env) {
  if (Date.now() - revokeCache.at < 3e4) return revokeCache.value;
  const got = await vaultCall(env, "/meta?k=logoutEpoch");
  const value = Number(got && got.v || 0) || 0;
  revokeCache = { at: Date.now(), value };
  return value;
}
async function isAuthed(request, url, cfg, env) {
  if (!cfg || !cfg.apiSecret) return false;
  const sess = await unsign(cfg.apiSecret, cookie(request, "vw-sess"));
  if (!sess || sess.role !== "admin") return false;
  if (env) {
    const cut = await revokedBefore(env);
    if (cut && (Number(sess.iat) || 0) < cut) return false;
  }
  return true;
}
function hasAdminToken(request, cfg) {
  const token = request.headers.get("x-admin-token") || "";
  return Boolean(cfg && cfg.adminToken && token && token === cfg.adminToken);
}
async function tokenUsable(env, request, cfg) {
  if (!hasAdminToken(request, cfg)) return false;
  const list = await vaultCall(env, "/passkeys") || { items: [] };
  return (list.items || []).length === 0;
}
async function readWall(env) {
  const [danmaku, uploads] = await Promise.all([
    vaultCall(env, "/danmaku?limit=80"),
    vaultCall(env, "/uploads?limit=60")
  ]);
  return {
    danmaku: danmaku && danmaku.items || [],
    uploads: uploads && uploads.items || [],
    enabled: Boolean(vault(env))
  };
}
async function handleWallGet(env) {
  return json(await readWall(env));
}
async function isOwner(request, url, cfg, env) {
  try {
    if (await isAuthed(request, url, cfg, env)) return true;
    if (hasAdminToken(request, cfg)) return true;
  } catch {
  }
  return false;
}
async function handleDanmakuPost(request, env, url, cfg) {
  if (!vault(env)) return json({ error: "留言未启用" }, 503);
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 4096) return json({ error: "内容太长" }, 413);
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "格式错误" }, 400);
  const ip = request.headers.get("cf-connecting-ip") || "0.0.0.0";
  const iphash = await sha256Hex(`${ip}|${cfg.apiSecret || ""}`);
  const fp = fingerprintsOf(request);
  const skipLimit = await isOwner(request, url, cfg, env);
  const rec = await vaultRaw(env, "/danmaku", {
    skipLimit,
    text: body.text,
    color: body.color,
    size: body.size,
    iphash,
    ip,
    bfp: fp.bfp,
    dfp: fp.dfp
  });
  if (rec.status !== 200 || !rec.data || rec.data.error) {
    const code = rec.status === 403 ? 403 : rec.status === 429 ? 429 : 400;
    return json(
      { error: rec.data && rec.data.error || "写入失败", blocked: code === 403, retryAfter: rec.data && rec.data.retryAfter },
      code
    );
  }
  return json({ ok: true, item: rec.data.item }, 201);
}
function imageSize(b) {
  try {
    if (b[0] === 137 && b[1] === 80) {
      return { w: (b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, h: (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0 };
    }
    if (b[0] === 71 && b[1] === 73) return { w: b[6] | b[7] << 8, h: b[8] | b[9] << 8 };
    if (b[0] === 82 && b[1] === 73 && b[2] === 70 && b[3] === 70 && b[8] === 87 && b[9] === 69) {
      const chunk = String.fromCharCode(b[12], b[13], b[14], b[15]);
      if (chunk === "VP8X") {
        return { w: 1 + (b[24] | b[25] << 8 | b[26] << 16), h: 1 + (b[27] | b[28] << 8 | b[29] << 16) };
      }
      if (chunk === "VP8L") {
        const b0 = b[21], b1 = b[22], b2 = b[23], b3 = b[24];
        return { w: 1 + ((b1 & 63) << 8 | b0), h: 1 + ((b3 & 15) << 10 | b2 << 2 | (b1 & 192) >> 6) };
      }
      if (chunk === "VP8 ") {
        for (let i = 20; i < Math.min(b.length - 7, 64); i += 1) {
          if (b[i] === 157 && b[i + 1] === 1 && b[i + 2] === 42) {
            return { w: (b[i + 3] | b[i + 4] << 8) & 16383, h: (b[i + 5] | b[i + 6] << 8) & 16383 };
          }
        }
      }
    }
    if (b[0] === 255 && b[1] === 216) {
      let i = 2;
      while (i < b.length - 9) {
        if (b[i] !== 255) {
          i += 1;
          continue;
        }
        const m = b[i + 1];
        if (m >= 192 && m <= 207 && m !== 196 && m !== 200 && m !== 204) {
          return { h: b[i + 5] << 8 | b[i + 6], w: b[i + 7] << 8 | b[i + 8] };
        }
        i += 2 + (b[i + 2] << 8 | b[i + 3]);
      }
    }
  } catch {
  }
  return null;
}
var MAGIC = [
  { mime: "image/jpeg", test: (b) => b[0] === 255 && b[1] === 216 && b[2] === 255 },
  { mime: "image/png", test: (b) => b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71 },
  { mime: "image/gif", test: (b) => b[0] === 71 && b[1] === 73 && b[2] === 70 },
  {
    mime: "image/webp",
    test: (b) => b[0] === 82 && b[1] === 73 && b[2] === 70 && b[3] === 70 && b[8] === 87 && b[9] === 69
  }
];
async function handleUploadPost(request, env, url, cfg) {
  if (!vault(env)) return json({ error: "上传未启用" }, 503);
  if (!env.UPLOADS) return json({ error: "存储未绑定" }, 503);
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_UPLOAD) return json({ error: "超过 10MB" }, 413);
  const buf = new Uint8Array(await request.arrayBuffer());
  if (!buf.length) return json({ error: "空文件" }, 400);
  if (buf.length < MIN_UPLOAD) return json({ error: "文件小于 1KB，不能上传" }, 415);
  if (buf.length > MAX_UPLOAD) return json({ error: "超过 10MB" }, 413);
  const kind = MAGIC.find((m) => m.test(buf));
  if (!kind) {
    const head = [...buf.slice(0, 4)].map((b) => b.toString(16).padStart(2, "0")).join(" ");
    return json({ error: `不支持这种图片格式（文件头 ${head}），请用 JPG / PNG / GIF / WebP` }, 415);
  }
  const dim = imageSize(buf);
  if (dim && (dim.w < 16 || dim.h < 16)) {
    return json({ error: `图片太小（${dim.w}x${dim.h}），至少 16x16` }, 415);
  }
  if (dim && dim.w * dim.h > 6e7) {
    return json({ error: `图片过大（${dim.w}x${dim.h}），请压缩到 6000 万像素以内` }, 413);
  }
  const id = randomId(10);
  const title = String(url.searchParams.get("title") || "").slice(0, 60);
  await env.UPLOADS.put(`img:${id}`, buf, {
    metadata: { mime: kind.mime, bytes: buf.length, created: Date.now() }
  });
  const ip = request.headers.get("cf-connecting-ip") || "0.0.0.0";
  const iphash = await sha256Hex(`${ip}|${cfg.apiSecret || ""}`);
  const fp = fingerprintsOf(request);
  const skipLimit = await isOwner(request, url, cfg, env);
  const rec = await vaultRaw(env, "/upload", {
    skipLimit,
    id,
    mime: kind.mime,
    bytes: buf.length,
    iphash,
    title,
    ip,
    bfp: fp.bfp,
    dfp: fp.dfp
  });
  if (rec.status !== 200 || !rec.data || rec.data.error) {
    await env.UPLOADS.delete(`img:${id}`);
    const code = rec.status === 403 ? 403 : rec.status === 429 ? 429 : 500;
    return json({ error: rec.data && rec.data.error || "记录失败", blocked: code === 403 }, code);
  }
  return json({ ok: true, item: { id, mime: kind.mime, bytes: buf.length, title } }, 201);
}
var MESSAGE_LIMIT = 500;
async function handleMessagePost(request, env, url, cfg) {
  if (!vault(env)) return json({ error: "留言未启用" }, 503);
  if (Number(request.headers.get("content-length") || 0) > 8192) return json({ error: "内容太长" }, 413);
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "格式错误" }, 400);
  if (String(body.body || "").trim().length > MESSAGE_LIMIT) return json({ error: `超过 ${MESSAGE_LIMIT} 字` }, 400);
  const ip = request.headers.get("cf-connecting-ip") || "0.0.0.0";
  const iphash = await sha256Hex(`${ip}|${cfg.apiSecret || ""}`);
  const fp = fingerprintsOf(request);
  const skipLimit = await isOwner(request, url, cfg, env);
  const rec = await vaultRaw(env, "/message", {
    skipLimit,
    name: body.name,
    contact: body.contact,
    body: body.body,
    ip,
    iphash,
    bfp: fp.bfp,
    dfp: fp.dfp
  });
  if (rec.status !== 200 || !rec.data || rec.data.error) {
    const code = rec.status === 403 ? 403 : rec.status === 429 ? 429 : 400;
    return json({ error: rec.data && rec.data.error || "提交失败", blocked: code === 403 }, code);
  }
  return json({ ok: true, code: rec.data.code }, 201);
}
async function handleMessageLookup(env, url) {
  const code = String(url.searchParams.get("code") || "").trim();
  if (!/^[a-f0-9]{10}$/i.test(code)) return json({ error: "查询码格式不对" }, 400);
  const got = await vaultCall(env, `/message?code=${encodeURIComponent(code)}`);
  if (!got || !got.item) return json({ error: "没有找到这条留言" }, 404);
  return json({ item: got.item });
}
async function handleImageGet(env, url, id) {
  if (!env.UPLOADS) return notFound();
  if (!/^[a-z0-9]{16,32}$/.test(id)) return notFound();
  const got = await env.UPLOADS.getWithMetadata(`img:${id}`, { type: "arrayBuffer" });
  if (!got || !got.value) return notFound();
  const meta = got.metadata || {};
  return new Response(got.value, {
    headers: {
      "content-type": meta.mime || "application/octet-stream",
      "strict-transport-security": "max-age=31536000; includeSubDomains",
      "content-length": String(got.value.byteLength),
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
      "content-disposition": "inline",
      "content-security-policy": "default-src 'none'; sandbox"
    }
  });
}
function handleAdminPage() {
  const nonce = randomId(16);
  const html = admin_default.replaceAll("{{NONCE}}", nonce);
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "referrer-policy": "no-referrer",
      "strict-transport-security": "max-age=31536000; includeSubDomains",
      "x-content-type-options": "nosniff",
      "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
    }
  });
}
async function handleAdminApi(request, env, url, cfg) {
  const path = url.pathname.replace(/^\/admin\/api/, "");
  if (request.method !== "GET") {
    const originHeader = request.headers.get("origin");
    if (originHeader && !allowedOrigins(url).has(originHeader)) {
      return json({ error: "跨站请求被拒绝" }, 403);
    }
  }
  const authed = await isAuthed(request, url, cfg, env);
  const tokenOk = hasAdminToken(request, cfg);
  const rpId = rpDomain(url);
  const origin = url.origin;
  if (path === "/session" && request.method === "GET") {
    const list = await vaultCall(env, "/passkeys") || { items: [] };
    const all = list.items || [];
    return json({
      authed,
      tokenOk,
      rpId,
      host: url.hostname,
      origin,
      passkeyCount: all.length,
      passkeys: authed ? all : [],
      vault: Boolean(vault(env)),
      uploads: Boolean(env.UPLOADS)
    });
  }
  if (path === "/pings" && request.method === "GET") {
    if (!authed && !tokenOk) return json({ error: "未登录" }, 401);
    const data = await vaultCall(env, "/pings?limit=200");
    return json({ items: data && data.items || [] });
  }
  if (path === "/pings/clear" && request.method === "POST") {
    if (!authed && !tokenOk) return json({ error: "未登录" }, 401);
    await vaultRaw(env, "/ping/clear", {});
    return json({ ok: true });
  }
  if (!cfg.apiSecret && path.startsWith("/passkey")) {
    return json({ error: "服务端未配置 API_SECRET，管理登录不可用" }, 503);
  }
  if (path === "/passkey/options" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const mode = body.mode === "register" ? "register" : "login";
    if (mode === "register" && !authed) {
      if (!await tokenUsable(env, request, cfg)) {
        return json({ error: "已存在 passkey：绑定新设备请先用这台电脑的 passkey 登录，令牌通道已关闭" }, 403);
      }
    }
    const challenge = b64uEncode(crypto.getRandomValues(new Uint8Array(32)));
    const cookieVal = await sign(cfg.apiSecret, { c: challenge, exp: Date.now() + CHALLENGE_TTL, mode });
    const headers = { "set-cookie": setCookie("vw-chal", cookieVal, CHALLENGE_TTL) };
    if (mode === "register") {
      return json(
        {
          publicKey: {
            challenge,
            rp: { id: rpId, name: "奶蛙中学 · 留言板" },
            user: { id: b64uEncode(crypto.getRandomValues(new Uint8Array(16))), name: "admin", displayName: "管理员" },
            pubKeyCredParams: [
              { type: "public-key", alg: -7 },
              { type: "public-key", alg: -257 }
            ],
            timeout: 6e4,
            attestation: "none",
            authenticatorSelection: {
              authenticatorAttachment: "platform",
              residentKey: "preferred",
              userVerification: "required"
            }
          }
        },
        200,
        headers
      );
    }
    const list = await vaultCall(env, "/passkeys") || { items: [] };
    if (!(list.items || []).length) {
      return json({ error: "这台电脑还没有绑定的 passkey，请先完成第 2 步绑定" }, 409);
    }
    return json(
      {
        publicKey: {
          challenge,
          rpId,
          timeout: 6e4,
          userVerification: "preferred",
          allowCredentials: (list.items || []).map((k) => ({ type: "public-key", id: k.id }))
        }
      },
      200,
      headers
    );
  }
  if (path === "/passkey/register" && request.method === "POST") {
    if (!authed && !await tokenUsable(env, request, cfg)) {
      return json({ error: "已存在 passkey：请先用 passkey 登录后再绑定新设备" }, 403);
    }
    const body = await request.json().catch(() => ({}));
    const chal = await unsign(cfg.apiSecret, cookie(request, "vw-chal"));
    if (!chal || chal.mode !== "register") return json({ error: "挑战已失效，请重试" }, 400);
    try {
      const reg = await verifyRegistration({
        payload: body.response || {},
        challenge: chal.c,
        origin,
        rpId
      });
      const stored = await vaultPost(env, "/passkey", {
        id: reg.credentialId,
        jwk: reg.jwk,
        alg: reg.alg,
        signCount: reg.signCount,
        name: String(body.name || "").slice(0, 40)
      });
      if (!stored || !stored.ok) return json({ error: "保存凭据失败：Vault 未就绪" }, 500);
      const sess = await sign(cfg.apiSecret, { role: "admin", iat: Date.now(), exp: Date.now() + SESSION_TTL });
      const headers = new Headers({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
      headers.append("set-cookie", setCookie("vw-sess", sess, SESSION_TTL));
      headers.append("set-cookie", setCookie("vw-chal", "", 1));
      return new Response(JSON.stringify({ ok: true, credentialId: reg.credentialId }), { status: 200, headers });
    } catch (err) {
      return json({ error: String(err.message || err) }, 400, { "set-cookie": setCookie("vw-chal", "", 1) });
    }
  }
  if (path === "/passkey/login" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const chal = await unsign(cfg.apiSecret, cookie(request, "vw-chal"));
    if (!chal || chal.mode !== "login") return json({ error: "挑战已失效，请重试" }, 400);
    const id = String(body.id || "");
    const rec = await vaultCall(env, `/passkey?id=${encodeURIComponent(id)}`);
    const key = rec && rec.item;
    if (!key) {
      return json({ error: "这台设备上还没有注册过的 passkey" }, 404, { "set-cookie": setCookie("vw-chal", "", 1) });
    }
    try {
      const res = await verifyAssertion({
        payload: body.response || {},
        challenge: chal.c,
        origin,
        rpId,
        jwk: JSON.parse(key.jwk),
        alg: key.alg,
        storedCount: Number(key.signcount) || 0
      });
      await vaultPost(env, "/passkey/counter", { id, signCount: res.signCount });
      const sess = await sign(cfg.apiSecret, { role: "admin", iat: Date.now(), exp: Date.now() + SESSION_TTL });
      const headers = new Headers({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
      headers.append("set-cookie", setCookie("vw-sess", sess, SESSION_TTL));
      headers.append("set-cookie", setCookie("vw-chal", "", 1));
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    } catch (err) {
      return json({ error: String(err.message || err) }, 400, { "set-cookie": setCookie("vw-chal", "", 1) });
    }
  }
  if (path === "/token" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const token = String(body.token || "");
    if (!cfg.adminToken || token !== cfg.adminToken) return json({ error: "令牌不正确" }, 403);
    const existing = await vaultCall(env, "/passkeys") || { items: [] };
    if ((existing.items || []).length > 0) {
      return json({ error: "已有 passkey，令牌通道已关闭；请直接用 passkey 登录" }, 403);
    }
    const sess = await sign(cfg.apiSecret, { role: "admin", iat: Date.now(), exp: Date.now() + BOOTSTRAP_TTL });
    return json({ ok: true, ttl: BOOTSTRAP_TTL }, 200, { "set-cookie": setCookie("vw-sess", sess, BOOTSTRAP_TTL) });
  }
  if (!authed && !await tokenUsable(env, request, cfg)) return json({ error: "未登录" }, 401);
  if (path === "/logout" && request.method === "POST") {
    await vaultPost(env, "/meta", { k: "logoutEpoch", v: String(Date.now()) });
    revokeCache = { at: 0, value: 0 };
    return json({ ok: true }, 200, { "set-cookie": setCookie("vw-sess", "", 1) });
  }
  if (path === "/list" && request.method === "GET") {
    const [danmaku, uploads] = await Promise.all([
      vaultCall(env, "/danmaku?limit=200&all=1"),
      vaultCall(env, "/uploads?limit=200&all=1")
    ]);
    return json({ danmaku: danmaku && danmaku.items || [], uploads: uploads && uploads.items || [] });
  }
  if (path === "/delete" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const id = String(body.id || "");
    if (!id) return json({ error: "缺少 id" }, 400);
    if (body.kind === "danmaku") {
      await vaultPost(env, "/danmaku/remove", { id });
      return json({ ok: true });
    }
    if (body.kind === "message") {
      await vaultPost(env, "/messages/remove", { id });
      return json({ ok: true });
    }
    if (body.kind === "upload") {
      await vaultPost(env, "/uploads/remove", { id });
      if (env.UPLOADS) await env.UPLOADS.delete(`img:${id}`);
      return json({ ok: true });
    }
    return json({ error: "kind 非法" }, 400);
  }
  if (path === "/messages" && request.method === "GET") {
    const list = await vaultCall(env, "/messages?limit=200") || { items: [] };
    return json({ items: list.items || [] });
  }
  if (path === "/message/reply" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const id = String(body.id || "");
    if (!id) return json({ error: "缺少 id" }, 400);
    await vaultPost(env, "/messages/reply", { id, reply: String(body.reply || "").slice(0, MESSAGE_LIMIT) });
    return json({ ok: true });
  }
  if (path === "/blocks" && request.method === "GET") {
    const list = await vaultCall(env, "/blocks") || { items: [] };
    return json({ items: list.items || [] });
  }
  if (path === "/block" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const ip = String(body.ip || "").slice(0, 45);
    if (!ip) return json({ error: "缺少 IP" }, 400);
    await vaultPost(env, "/block", { ip, reason: String(body.reason || "").slice(0, 80) });
    return json({ ok: true, ip });
  }
  if (path === "/unblock" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const ip = String(body.ip || "").slice(0, 45);
    if (!ip) return json({ error: "缺少 IP" }, 400);
    await vaultPost(env, "/unblock", { ip });
    return json({ ok: true, ip });
  }
  if (path === "/passkey/remove" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    await vaultPost(env, "/passkey/remove", { id: String(body.id || "") });
    return json({ ok: true });
  }
  return notFound();
}
async function vaultRaw(env, path, body) {
  const stub = vault(env);
  if (!stub) return { status: 503, data: { error: "Vault 未就绪" } };
  const res = await stub.fetch("https://vault.internal" + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
function fingerprintsOf(request) {
  const ok = (v) => /^[a-f0-9]{8,32}$/i.test(v || "") ? v.toLowerCase() : "";
  return {
    bfp: ok(request.headers.get("x-bfp") || ""),
    dfp: ok(request.headers.get("x-dfp") || "")
  };
}

// assets/naiwa.jpg
var naiwa_default = __toBinary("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");

// assets/gallery/1.jpg
var __default = __toBinary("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");

// assets/gallery/2.jpg
var __default2 = __toBinary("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");

// assets/gallery/3.jpg
var __default3 = __toBinary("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mZYfoM5TyTwOJwifwqe58n3Du8SSWrXIwcohGE4WT9Lqtam7eGMuN43btzKcsa4BHHdv8KROCF5n3HuTqSS1atWuBkcrsQhDhOfUdlqFriOHO+ClLBknEcNzGLKfwRgeoy6uzDBJLVrOuQpxCEJMEsHxfJa6tSdYcbtzw3hl1xHDng4mM3+DMxLqPY9ThxrmRg5QhgJw5zhsjy1amcbt25t8FeeE9yTjj55v/9oADAMBAAIAAwAAABDzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzwwjzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzADyjjzzzzzzADzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzjTSQJCjLzDzzzwyzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzjKDMiyDz95bTjzzyjDzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzwJAa7fMNxTMETrzzDDzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzyCVi99uyGiPaZ5pbzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzygDM951BYRyCNUF94yxTzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzyQx/bxPz29tOFxctI/BDzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzxTz+5EFhdHhMW0W2WsoDTzzzzzzzzzzzzzzzzzzzzhB5/wA88888c8RMDbVHdJytMddLG8oU88888888888888888888zqIoF08888o8Un2UNvPbeWZXnPLkUU88888888888888888888ryUvHY8888krrGPnQUJ09FjF3X/mIc88888888888888888888HfG2YD8888HzVQJTAXXQz41hXJRKs888888888888888888888oqcRIyg888Fh61aotG1lFyCuzswT8888888888888888888888sq2qCtl884sKD0ctVrilAZ8ENIQ088888888888888888888888SUvEJd08yHAkgC1CWJbf5dvtfa4II88888888888888880w048UaZ7W64oytM8vtq8QkmY+BkyDyc8s888888888888888k0N6at8dTR0CK8BjNqR0NIjHtKOhOGb088888888888888888seFU+oFykJeKg95cBmKnU6IPmqT375iS8888888888888888884CMgcn2kgKdb9vqA5+dgYCiMsCsa1r1G888888888888888888s6o8F7bkNDN4lAY6/MZ4FbI63nCIfLRZ4888888888888888888McdB/8ACJemzj5ahR52wpuLqdZ7a9J1/poqNNPPPPPPPPPPPPPPPPPPwKJPcMKwqfTLQN1SMJUBEDC4Vs4bJ5Q4lvPPPPPPPPPPPPPPPOI8Zzz/AMcQmcxI5L8zF6mjgdEqhi+WkyEXwPrTzzzzzzzzzzzzygUM9dQtFPoeUE/P+STx6X85X0TYYpY3QCDZP7zzzzzzzzzzCTaSoRYWRBL8pdtiCFaK9Y/BbpC1iMGi3Ek+vT3nTzzzzzzzzgY8/OyxbdPnJ87/ADc8ub3oZ9xBVxnVplqArMzZK1py88888884pAu7ko8jhoTSaT3QiNJP0R0M3MIx8wFjftTuffECS4088888886z14mMNFJ7GID7bKC20lE5HyyTPWP1DCumF9lTdGbsS888888BUtwaTMucrO6/OW+mhkZxHUkeqB/gth7CfRhau+/Rh7I88888okid9SAvhyWM2aKsfEO9QhWZxh+I/Q3zFi3JxF9ujcieaj8888swgBAAMsf9dmgYcosz1g+5m9Bj4Hr9mQ0lFpBtKiBNxj0u088888sM8c88ckyw6k7b6ph99A198G3oNCZXNN5RFL2SlX/GB2288888888888sPgsZ07JJNdf40uj/HHOu16ptrBFZvymm6C4WZ288888888888sbXks8+RZ8CtmOGnayg3l5OdXrVhJnef7z5/xO00888888888884HCX5TLKmUBjSyOG7bxUw1muSNp59JHRAR1BOhJ08888888888sIArfOWmjdNB6GMWXRC504CBrxDnBhVC89U+U7qU88888888888c0ccyuZplPzEgnea/vIW7PVnt6ETY5Ew88yOh1O888888888888Q8sI8hd0FlU6QjqXoeKpUvnmCS6e0McQ4MM6Mz088888888888s8880Z4RjRR/FspkpJIayRPo32yqimG5RgxoOQU/8QAIREBAQEBAAIDAQEBAQEAAAAAAQARECAhMDFAQVBRYXD/2gAIAQMBAT8Q/wDluxzLOP8AlrBBZx/zcgjoYzH/ACWzmvgSZFnghJn+N/eB7hhbbb1mG9t/xP7z7305tvNngvIz9epR8LFs25PJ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");

// assets/gallery/4.jpg
var __default4 = __toBinary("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");

// assets/gallery/5.jpg
var __default5 = __toBinary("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");

// assets/gallery/6.jpg
var __default6 = __toBinary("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");

// assets/favicon.ico
var favicon_default = __toBinary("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");

// assets/favicon.png
var favicon_default2 = __toBinary("iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAltUlEQVR42s2bd5ydV3nnv+ctt9eZudO7NJJGMyqWLMmyJVkywjZYYAM2diCYsknYBPAuZiGwkMXekLCbz24aqQ7OggugmDXIsuUiq9mWZMvqozKakab3cnt929k/ZiQkI0M28Zb387l/3Pu57znP85yn/J5yBO/9Iz72SXj4PyLamlDUIsr+vegXBohKQW1DC3WRCFWOTdCRaAC6i2ImTSKZZKxQYCSTZOrfPEimthZnMI7z+OPI730X2b4c+daB95ZY7b1kHJCP/hUylSZkSG6wJbfFyln50Y8QMVK4M0O4UpdwZ7vQC7NoRk4IHCk95UIuqJVmsAEj2EQpUIupBiiYMCrhjSVr2J9O0HdWYl2913tF9L/6/YMXkC4PHrfGLUuquM0p0Dx9mvpUN61WnOrSNJqVh2Ic8jNQSoKVU5C2G0+kDNOcRfcU8ZaBOwqeCKgRpLuSvLeOwYplDEQWMGo4nHn9Es/N5BjWHOz7Vv8/FkB/BmyoKvNwo89g9dgpbpJTbDCnCM6egckTkB4EcwakCbYFtgTnsvr5gyy85wEG9r5CfnwQHVAFKBoofvDUQHk7VK2A4EIsvYYh7wJeKqvhwrTF3t1j9D64gJIQ/3KN+JcIQHzhYeS9n8J/ywoWpMd4f2Ga+5Q4a8dfQwy8AtlLUExCyZjbQAeU+ZcVXceREuF2U7tpE8se+hKv/8F/InH0KK75/0jmhGQCQoDbDb5qKLsRWu9Cli2lRIwnvZW8HPBxQgj6hPiXmYb6v8v8d/8E9Q++RZWnwM2awSOlPj4/uJ26k38FA7sQiX5w8qA4cw5Gu0rKDuAuK0OLRgktW8bab34T1eOh57nnKE5NoV91Ksr8u6oAx4Z83kVi2M/MYU3MnLQVf0je6I9whw3+gTgXvvg1jPJKrAOv/u8x9M8SwKLVMDuOWL0O9e++R0wa/LE6w7+/9E+i/eT3hNK/3y0yhYgQBRtNgiJBvPMchMAGPHV11G/ZQusHP4jm8TC6Zw+Thw7hZLNXtOTyIxUFJRwmr2n4W1pof//7EdLN8NFJMfmaJVMX0DxRVjUtZ4OiMLb6BsZe2oU1NXVFkd6TKCB6jiGkxEkUWKw7/EPfz1k6+grBocNSyU5qNN22lRu++vuc/O4fk+7poTAxgZXPX2NfUkp0v5/O3/5tqtasIX7mDMHWVhzL4uyzz2KPj+NSFKTjXKG+4Dhs/s53iLS0YBsGnnCYV3/rt1ALNpkcIvsyWmII4qdZ3nIv/9XdwK43jvHfwjqjQqDwC3fzr9IAISUyD5vVGf57z9Os63ka3/hhRHECpOEgVI1AbS0LPvpRBl5/ndTQEOo7HYwQmLaNOxrFjMeZPXMGu1CgNDNDsLGRYiJBbmrqGoIMYPH999P2kY+QHhri/E9+wqKPf5zhEye48fe/jj9Wz/jBXpnsNVVzijJfiJZwJfWah/5HHmHy0UdRf50m/DoNUKTEkXC72cd/GHyJjWceQ2Yvgl3kyurFRILC+DjBu+8mVF8P2SxGKkV+cvIXdi0l0nHwVFTgq6lh6tgxhl9+mWBjI+G2NlyhEPbV8lIUSo6DcLsZO3SI8TffJLZsGYGqKhZs24anvBynlIeSJTL9cPFZMNJUmXnuq1yDE6jj76Tk2K/TBO3XnLxjweZcHw8PvcT7T/0FTuYiiip/oToC0HUd4ThceOIJGjduJF1Tw8SxY5jFIk4qdcW21XkVN7JZ7FSKYCiET1GIHz1KaWzsCjEScHSdBVu3YuTzHP+bvwHbZuOjjzK4axetGzfS9ZOfMLF/P8Iw0IFiHNG3E2nkCCrwSVVH6pX8qZR0/6ow+W4mIN4+jhKpYImT4L/17+B9p/4CJ9WD4rqOPBUhKMXjDLz4Ijd8/evogQBWKoVQVbKTkyhybm+XlMwcO8bF/fvJSEmovZ2iEAwdPYo5MoLHntMBC7A8HjZ/5zv0vvACs319BBsayIyPU75kCbN9ffTv2kVpXsMuRw3HRqQHkU4e3VPBQk8N/kSOI32XKJ0/f30tuJ4AxA1r0L76MDE3PHnhKdafeQyROj/HvHR+GUjYhkF+ZgYtEqF52zaqN2xADwTIjo5SnJ3FyeVACLxuN6VAgKGmJk40N7M7m+Pg9DQJVSUgJQHbRpk/KhWInz5N/5tv0v7JTxJdvpzjP/0pnffdx55vfAOzvx+PEO9Q2TkhZIaQqorHX0O5twZ5860c+96fX4HRv1oAUsIDD1KJyXeGnuXWiz8RvvgpITAFyrvgJjH/ouPxUN7ejjRNXKEQmtdL4tgxSCaxPR6e+eAH2b5tG0fXrmVk6VKSy1cw29HB+cWLObh6FacWLUJzJMtGRylKSTEex2WajJ84gWWarPzwh+l+4glyXV0ohnF9pwWYJiI3AbqLSO1aYmMZDtcuIr7/pV8WgvZO5v/mIL5tC1geiHPnxD41NHTSxhVtIFLnJnXxIgIQQsz9+Z2ZUD7P5IED9D/3HGaxiG4YGBMTDNfW8vNtdzHRtoiFK1cRqW9gupDHtG0Q4NVchBTB+Plz7PD7GVi0iAe3bydXKmELgWIYBMrKCNbXM/Daa2j5/DWYQQiBFIKi48wBKEVhdkLStQsRbFUXdXzO+pOVD/Hp//QQw+/0B9o7efi9W1icmeSrF5+nsvego9RtuYdwtILpt98mB7gA91UriKukJ4pFJg4dopTJYObzeBSFZCzGjg9tw779TqorKlACQTweNysqylHnqTGlw2QiSXjBQuxolFNdp/lpPs+2V16BdJrydesIlJfT9f3vQzKJcK61Q1tKlECAJXffTW5wkPi5c7Rt2Ii7sVqe2v733oqVrHO1cX/By1NSMnG15WhX0S8PnyOyNMqGYh/v69+JTA1KWrZUEa2vxUqncdfUoLtcDO7Zg8/nQ5ZKmOn0L4Rg2xQmJ0EIwkCirIzXNm9mfMNG2mpqqa6twZESn6JQ6fbg1XWQkDJKFN1uglVV1JaXc940eVUIFl28SNOZM5DPM33sGGN79+JWlGvc+eW9hc9H7fr1WB0d1N52G6GmJma6e0T3acmlf8LV+TCfK4vxJjBxdc5wRQAlCzrbWZs5wX0jz0G8G8VjQWFkhLKWZipuuAFHUWjauhXL78dtWSS6uiim09eokTIvTR0YaWjgtffdxqq6BggEqPT6qA8GkYpK0ZaY8wfp1d2sqKomZxQZyxdpbV9KMj7L3jVruHd6Gt/bb5MSYo75q05fzEcM6fFQ1tSE5vEQWbAAT1UV6b4+0he6EWkYfBG19R7aHZ2bzqa4ICXTl7XgsikJtwZBwWqlwMbBPchCEgwHop0dRBYvJjE2Rs+ePbgCAW791rdovesutGj0CngR89JU5j3rSDhMd20NSjhCuLGRNTXVxHx+DBQMR6IIrnxUAXlHouseqvw+wppOR/tSem9YxWx5Oe55s1Md51qvrSjIQADv0qU03X47gbY2HCHoeuwx8tPTNN1zNwUHZocQF/4JaUzz2RVLuPWXooCUcGqam+0e7pvdT3vf8wilOMdQvr+fSy++iL+pidu++12mjxyh90c/whuLUZqZIXvxIkJKVEUhpKrgcpEMBjmydClnb76ZivalVMRiLIpEcGkaNiCYiyjiSgyf+y6R+FSVmM/NtCPpn5hATk6hlkr4HYeIbaMKwWX/b6sqbZ/8JLf8wR+QGx/n5W98g94f/YhwVRW5wUF6n3oKMa+hVgrZtJVKXxMnNYVD15iAacOKGO/rP8zGS7sgnwK3AyqC/MQEluMwvHMnmq6z6qGHSF26xNCuXUydOoXfsnBrGqfr69m3bh0TlZXYZWUYgQDuigoag0FiHi+2ULAcSbkwiagCGw3VKiE1BVCQSBKOIO1o6IpKlT9ESyhE3+3vp3f9emQyiX9ygra+Pu46ehRvOk14zRqsfJ79X/kKueFhtLExhG0ztmcPSIk1z7x0IDGIMnUMjDCrD5xhzaYO3hICtC8+DA2deEeOs9CcpiLdC6p9GZJKpJSogDE1xcCOHfiDQaJLl9L7/PNow8OMNTWxe+1aRutqCa9bT3l1DTIYxKtr+IQg6vNR6/ehCYGmK5i7d5J4cxeKX0NoGqrHTXYmheb2Ym/4EMq6O5GmJKJrtC1aTHzBQnLSoZTP4yTijA4M8nhbG0tPnOC2eJzgwADTU1Moto0+b9hGInGtfUswizD0MgQWcfPabWzJFXgLQNt2L8rt99Ixc5a6VO9cvU67jpfVAHNyku4nn2TR/ffjmp7mWFsbb9y2hZF1N1Hf3o5Ld9EUi1ETCuF1u7GkxLIdvC43zGclpVNH8XefJ7bqRi78+CkcoVB718fID14kFzsF6+5ECgWP7mJxYyOX9aNQKjGaSnEpVonduYwTzS1k9u9j/cmT1Nk2yauwifIuSU/8NDgJajywEC+EogitfTGK0Lk1+RzNU6egmJ9zONdDe8JxKExPM71jB73BIK/cfjuTt9zCDdU1tCxoI1XIUR0I0OT349E0LCTCNimVckjHwR0MUsqXKG9YTvPHHyY1kMIwLVrv/QIjP/sBhXQBFxIKaYSqoLm8CEVFFYKCpqEAXpcLt6LSpWucKIti+Xx8cP9+3Mkk5q9KewWU4lAYh+w00T9/jpoP3M2kVhNFKII1XVPUx3uuQoXzTDuXmb+qTDWdSvHUvfdi3bSeDY1N+KqryeWy3NFQT1YqGBKKNrgdg6r0GN6xfoSi4Y1VMpFMky+aJH0uaj/xGVAU8qrAmEpQXTSpGD2LkZxF2gbppk6Svhh5NAQqjYEQS4IBDoyM0tHcjN+lc9Ew2FUo8MCePViWhZTvkv7LuRrl7AXwn6Ju/WpW33IDu9TPfw49HObzw7tYOLYPZAkURUHqOigK+P0ITQPLmgtHXi8/uPtu4osXs3r5csqra1Bsm411NeSkwGHOZzgC3KUcsf4uyl/bQYw8/olB8keP4a5tJVDXRPdnPktm727KN21BjU/hGTxLTMkRMJJwZC9WTSuFUCWOoqEhcZjDDgtDQQYTSaqiUbRYjAvJJDV9/YSyWbiME4SYC5PzArmMGTQPBBtxWrYwWh7mkPbDHxD6+pfxOPm5MqwE8Ptp3ryZoePHWfu1rxHv7qbrb/8WRVGYjUboWdDKJ++4gwEUislpPlsbIZ8Zw7osfQckCrpRIGgUUD0B3F4fuNy4FRdG0UAPeGn8wCaEW0d3q2j5IrrixhOYS6JK7hCRQhZXahRb0xHIK/hbUwS/4Ycfz8axdR8b7vwAzw4P8/vbt2NYFnnAVVaGoutkJiYoAr758FucktgpyqN+2hwTofmrqUiPohcTYBvzewSDtHzkI/haWoh1dpIYGJiLpX4/+1etJlRXz5CU1JV7WDw2zMDj23n2+QN4HQcfkoAU+AC3Y+MuFXBlU7h8HlRFpXRpiIp77sFdWcXE734VKQT1qsNY7xDTL+7FdfgclqpQyOQw/scesi4POSHIC4GJRCIoqRqfevDjtK1pRkZrSIoYs8uWMbp7N6HxcYSiEF28mFBzM0YuR+OHP8zQjh2M7H+N4nQSO4PPBRWOhtDcPmLZAXQjoWA6EqkIdEVh4sQJQjU1WIkEdiJBUAhSXi9nOzrY1L6UvgI0y1lU+yBdyZdZ3LIAPVaJTwjctoPf48fr84FtoCoKQuhYmTSRjXm8N91E2htAba3AQVJIzxK84w6Uihh4/CjhCLY0sBwbC41MIU+ulMPRNWzHIdPdxanZHdSpH6DCVU1PssSSxUs4uXAhHbMztK9ZiwyHSaXTtG3ZQqSujvAXvkA+nWb60GtYWUcI8L70PKpWXk5NdgRXZsYh2LGc+pvWYaeSjOzbh7u6msDJk6QvXkTRNApuN5lYjI6WVi4OHmGo7xAhbRr35lW0BZupXfY5UNwgJb7+iwTi42gNNWDb2MMTJFrbMaIVWELFnpmi/vQRHNshv+pmAh+9l+jd9+CemSbYexa1tRY0BXNiilxZDYXGBQhFAafA4L7vMugtMGuOMdL/Aobdzo31HeyPxbjt5lto27yZmUKBme5uUv39CE2jat06YstXkD7Xg5kbQ5poPd1oWjhELN+Fno1DcGEbzR/8AFMnT1JIp0mm08ycOoVq27jDYVJuF9LjQfV6IbuHgfGnqG/eTKzlLs4V3kaRGRQ9hq5pWN3Pox7YQWDjBjBMrLfeIvtbXyfZ2I7bsqjsO0/oZ4/jFIo4TQuIV61GAuHeXtSnH8fzvk3gdpHtOkZ6w4fILV6LbUuEWWSo2SDgXsvQpR2cHTqAp+lzRKtvZtrnp3HhQlTDINbailfTuPjMM9Rs2kT3T36CMT2NyxfAsQATxSyhaEYRzS4gfLrC6M7nGH7h52iRCMseeIC1v/mb9Gzfjp1OY+ZyHH77baSuYwuBSxrYikNv388Ymxpn081/xPDQ87Q2/gZufw36smUIj0NKc4Mjcd1Vi1ZTh0eCJlTs2iacj/8m0pFQW4dr3sepDfXon/gEJZcHqaq4qutwN3dgOmCbOeLJHsr9d3Dk2B+Sz57E5wqg2DlUrwerqZFj3/8HxjNZ/DfeiMvtRvV6cZWVcWbnToxLl/CgoKkgjbnQqF0J7oqDkA5uG0gmOfvEE1zavZvOz3yG2rvuov/FF5GHDl1BVY4tMEpyDnzJLLnMAJnsBA2lPMSHyPjCJLZ8DMu00MdG0QNeDHcIxbJxBCSDlThrt2EDed2LdGyEA4Y3QrZjPWY2j1HXiK4pyPg00dF+RFjnUvIiHlcZxYKkkAdTk+iWmMvqLAvdslGyWSYPH0YoCgrw8qc+hTI7ixeQOL8ANYCm66RcAWzF9QvAg23jZDIUcznOPvYY3du3w8wMFbqOYhj4cSg6IQolD1KkKeZnmZk9TXX9Lbzw44fZUKim0r+AmaoafLEq9P/5JMb4GN5v/Bc0Mqh9J8ihMfzSi7h1D+XrbsEf9GO1r6GUl9j/+Wu466pQP/E7ZEf6qJydZdYZY696kdrbH8AoJbEtA8eEovRjE8VlGngzGRTbnuOjVJrDP0Jgj4+jXlUGEioIN7LoRWoTk0wsqsfwRK7t5KgAjkNuYAALCAOR+nrUQh41X8DWF+M4NWBOkbHjnD3/ErmcTUP7Jo6ceZ3F7gBLl9xOSgXRuQLv4sU4VVUYbx5j+IknmDUFrc0KdjxP32MXqKqvJvq5CvSOtbi2bMFxe9AqK2mKxDh/+Pv0Fgap7riDC92vkEwMkM2M4zJA1etxfMtJp9NUTU2BZWJfnQ/MJ3NIOYdu1Tk/LdzYi9diaSODjIc3Y/gq5oDfO6vnlzu8OuAuFikfG6Orf4CK2CrSYwvIjp7CdJlk0hcpZLLkW+7H37aMwVAYf7RIVbSTYqmEp6oMs7qOYjpHZnwCUddI3YMPYc2mGf32X5AdHiOQy+Oqq8d17wPkZ1IoDS0UyDOTXcz4mERkJ7nY8yqZ/DQuFxSLEK1sw1u9lhMD/Szr70crGRjvkg84gMsLwgMSinfegqUIg5lAHaY7OjeY8G5PCdAKBVaeOs2+8+e4sbKBqspVjBhRZN4B6ZDOjPLS7j9FQSOnCE717qMskUYcf5PSqy+jzkxDwSLWVE/nJ+5Hrv0Erjs/T+u2DxCuKkcxHbTpKYzdL8HxNwnOxjl9YReEYngDjex44bvkctNz1YO8w4gZIVy2gmWhCrrOdrFycBCPYVy/AQDYgBYC1U+pJEnpFlJpriPpimFoAVD0qxRACJyrqr8G4Mrn2XDyJMmBfurSU1THNmFH78RIKRg5MEpQEYKe3h2Mj/cQc9Wi9nXjPvoaxvYncY8Oo+YtPJFmojfeTsaCpAPhDRtxV9WhlizcI8OUfvwk+lv7Uc4fJT3ey9TkRfKZMdwuKBUcjByUUgruyrvwV27AM9hN5dtvE0mn0aS8YsryHf0wB3BXghYhkzcZy5tI5a67MVBIK36k4ptLGBACVBXb48HRdZgvXwsp8edyrD5xgr/a9QJVwSo+dtN9DLg6cNIqZkHBLMGFi2cppk20QBlv+eL4vvhtqv/6afT2ToRpopZMXJNjlMdHic2Ook1NoJgmWCZ6xzLqHt9O7Kt/yM9zB/FVL2dmJsG+N/4RlxAYRQUno9KvL+G+NR+lPlzN9l0v8MkDB8iZJsblkq+iYGsatqrO2/bcE64HbwUTY1OcHp1EaoobmXPo9dQw428hlplWcBRBStPY/K1vMfryy0y+/jrqfDblmCYffeMN/rKhgZdPn+D2jqU8+LH/wmPbv0nt9BmkV1KwDOLxUc73H0GdGGS9vYicLOFoEu3CcdJne+n5ytcRylyJ0ynlURybck2gMU02X2DaSOC6YTl73nyZngt7KZay6A6QVxiqXMbXPv4dkv5G3nr+OVa+spvy2Vlyto2cV/VQczPBlhZKqRSliQlyU5NopknZMihfxcjhUY4eegWpDU7goLE30MT6yk5ik0cclIoqNn7pS8hcDlksovt8OPn8HLFSIrNZfmPXLp5HslPVua21kUce/DOefHsPl478EBEf5syRt1DTcNfGDzFb0YFL9yGEoGzl+wmk8jiGCfPNUKGpKLqOK+JHDflxcknO9R1gWcMqXnl+JxdPDeKOghOrY+n7PsfvrNhMtxLl3O59LNixg1vPnqU4z/wVf1VZScPWrbiiUdL9/Zz4/vdRC7My2ISoWMzMDx6hR/QhtRNncKZzvPn5WxnOdrHOE5w7ZTE7i5HJUH/rrdhuN6NvvEFACKSU5ISgdmSErbv3cDCV5q0NG+jcuIn2lXezrLaV7OwgExPDpL1hJsrbKS1agcsbAaHgAjzvbEddVXxxAKWUw+UVDCghvEs2sDzWQF1tHe5YI7nqFVwwJOPPP0v7K6+wsrsbb6FA5nLhRlHQNA09GMTI5UiPjmKkUlimRcVChLuSkoCJ7Y9guARoD25DSsm0hFFvA1aoGW36bIrzTz/Nii99CW9FBcGpKQKDgzjDw3MgSkriisKC/j5CmTT7Jic5dv48i9bfTLRjDXbrRgLJCexMgiHTQ64o8WsOmqpgF/KYloXicuEYBk42gxIM4xQLKJqGKxpFw0VVdDGvDA1hLL2FiPdOfK4gkUwG582jXDh0kJsOHqRjZATFNEkLcaUFbzoOkQULCNXVYaRSzJ47x8zJk4hClvrNoFVzYsbmSIV6VWvMARIGR5VyTlevZ9X0BZtsJo3i8xE/f55IRQWu227j/A9/eGWUTXUc4kLgn53l/gMHmDp5kpe6uni7pQVZX4dSUUlVTS2RqI/zJYtqP7hxSPX3YeXyuCpj5Lu7Maam8Hd0YkxO4iqLEly3DpeqknP5Sc6kyE1MkEnEuTQ6QvDSJdZeuMBH+vowTZP8fKS6zDxC4LhcxFavpvrGG3EcB9M0GT30Bv6ILetvRYTaeO0vf8qr377/KgGoAvHQn7LzkftZqt7JqtHdyMSIJS4+/SNWfPnf445G6f3pT9HCYWQmc6U5qUiJcTlEptM8cOgQ+uHD2IrC0dZWjt5xB2fLomhlYTxEUPNFCufP45RKcwLc+RxqMISiqtjZLMK2kMkUjt9Hb3yGA/EZtj79JBuPHiVQKqHZFlkJKceZs/erQh6Ao6rULF9OeVsbZZ2dTJw4wenH/xFNOFSsRPobSUcruPTt+0lc7hJfiQ9/8WVSwVr63E3MRm9AOorD1OnTDDz/PCMvvYTb46Ht4x8nr2lI8ctzAtJxKNg2Wcsibxgs6O+n/uRJzsdnqdF0dk9NkdU0whXlaF4fnliMym0fwtfSgre6BtXvpywUIu1x84OhYUimcc3M0DA+Tlk6Tb5UImPZ2LZ93cKnVBQMl4vqW29FWhaje/cyfewYjmngCVss/ixCVPLj8SIHr4IJv2i1PfII9EwR9wmIVLJp9qiUhbgjFEcQXbKY8KJFYFkEa2pIDAwgDeOX5/qucmRlto3h93OqdQFuRUGEw0wUS9SVV7B0cRtKrAJPbR3hhQuINDfR3NrKGbebfbkcMY+Hp08cZ8muXXScO4deKGD8inEvG5DBIJ2f+hSxFSsoTE4y9eabTB07gWmmqbsZp+O3MIPN/NnGh3n99+56RzN33nzEkkoGPFXsiyxnsHYDtisIM5f6KGSzKJqGlclQuWwZkaYm0PV3Hb0SQBGoHx5m6+5XODAxwdjYGG7HYY9j82fJJG+kM0zqOhOhMHuKJf66kKfH6yUIvNp1mmTPBW46dYpIMkXxXWZ6xfzwpfR4iLa04ItGyQ0Oku7rI3npErnREcoaoP1BDNvPP5qC46e/d80w2rXN1kceAVOnJG0UfwU3JXuFnhgyZTFvCN3nJdzQgOrz4QmFyE9NUUylQMrrdmJMwGMY1MzOMu1yMRgO4+gaGcPEkgK/y0XRsUkaJvFSid54gnguy8jEBG/t38edr79Oe08PzGN7cR3mDSlRw2GqV6+m4dZbsQoFnEKBmXNnmb3Yj7vMZMFdWAs/zVDC5tsf+l26f+fea8/tGgE8+ijijx8h7fHT56tjnZOlOjei6BNdk5iGSe2Nq9G9XoSm4fJ6sQ0DM5sFy/plAi8nH4bBst5ezvt9vD01Tb3Hx8rqahK2xblMhvF8Hr/j4M3mOHniBCf3vMrGri7ufOMN8oaBMd9Se+fYrSUlSiRC5Zo1LNy2jcq1a8lPTJBPJpnoOkMpNUPjFkH750loDTzhj/LCF+8j++ijv2ZaXEr4u2dw37qKziadx879AyvOPa0oyQEhIosWsuyzn2Xi4EEa7riD/NgYfT/7GYnz51F+xei5qihEgNdXrODA6tWM1NUh3G5cHg+O42AX8ui5PCvOnmXrkSM0TE0xKwQ4znXXlIqCGQhQvW4dzZs3E2lrQ1oWE2+8welnnqE0PU3DLQrLf9cpLfoE+1Mp7otGyV0nP3pXmkX/MN6yIA/mTvFQ3zO09zyDzM1qIlRXx5JPfxppmlj5PKm+PibeeotsIoHbcRC2ff0FhUDVNHRNI+f1MhYKkfZ6UR2HymSSqnwexTAoWhbCca7f4hICqaqYLhc3fPGLDBw7hq+mho477+TIN785N26bKxBbatmrvyrVlnvZdewU//aPvsPECy/MDZP8s2eFZ2Zw3n8XF/1VRF1eWoVFODvgyOx0TsT7+6les4bBM2cwgDUPPUSkpYXExYsU5oekrxchhOMgLAulWMSfyVCeSFCWSODPZFBLJRzbxnkn4/Mh1wIsTSPY2EjHZz4zN4ucz2NOTTH+2mtkh4bIF3KUL3TsNV+Rat1WnssG+aMlzXT39l6T2f/zBNB1Gv7kuxTw0K8E0DxlLNQUgrkRR6bGUyIzNY3b66Vh/XoijY1k+vqILlmCr7IS2zCw8nkcx8GZ3+Qy5rcv430p50Ze5kGNfZ2BXudyYhMOU7FsGdXr1xNqbqZm3ToUXUcVgtzgIGNHjmJjU9Eh7Ru/ItXazezQG/jeF/6cw1273535f86NEUVKHAOW5Mf5zfQZPjH+Kk09PxdMXZIi0tImGteuJdzchKLreGIxitPTOMDogQNMvfUW/qoqUkND2PMzfJe1Q7kqCRJzd6cw539zCYHu8aAFAmgVFQQbG6lYupTwwoWgKOh+PzPHjzPddYaZ890U4yMydiOs+G3shq28oNXylweHOLilkZIQ/7r7Ao4QqFLSbdTweMRL3lfBxzxR2XnhZ4pr4nQvPWPjxDo7qdl4C45l4QqHKVu2jEI8TjEep2HTJsZPnaIwOzs3sqLryGIRIx5H83pBSoxsFnd5OYGKCizDwInH8ZaXE164kEBjI/6aGrxVVSguF5mRYXITkwzv3kOyrw9PmUXLHUIsuE8WWu9hb8HNHz/zNsc/vQZLiPfuzpACOHmDoGKxVSvytZ5nWTbwHL7J40IkJyRC99Jy8y1U3LASxzDJjgzjq6mhYetWMkNDmJkMhclJpGWRn5oiMzSEJxymODtLamyMyhUraLjtNoxsloGdOylbsoTo0qVz1VwpUb1ecpOTdD/9I/Iz0+B2qGiFpvdhtXyMRM0G3jp5gc+vWsr41VD3vbozJAFx6jjmTbdw6Vwfu5ffwcLq5dS7gyh2BmGmbJHoH2Hq2DFmuk7jLSujev16bMui99lnCTc2UtbZSWF8HFXTaL7nHlyhEKVEgmhrK7rHQ7ClBSUQYGD/fhZ8+MMouo50HOLnz3Npxw4G9u3FKuUIlduyfiPODV/GbPs0fVoD/2iU+OqX/x2p7vPIp15CPvvU/6FbY82d0NiA/vLPKU+NsdWl8jlnli1DO5EXn0Om+lCKaQVcPvSAD7ffT7ShgbLOTlS3G39tLarHQ2F6Glc4TPnKlbz5rW9RvX49VatXM/DCC1zauZNwYyOldJpCsYhVLKFaBfxlpixfiez8DKL8BkqGh7+fNflhVS2DyxeRHBr89Vdk3rN7g1JC/zTRmnIaSzOsTQ3zgMtgQ+ocruF9MHkEssNIy1SF5o8gAz4EEnc4hKppyGxmDlbX1pF4+xhqWRQRCpIfGcWciaOqAk2xUL2S8GJofB/UbwJXJcmclyfK63ktZ3C84wMMJ45eQcvy/+bFSQHI7hGQgnDAw5qaMJ1Tl2gvjrDBmWVhaQpXqh+mT0FqHIw4GClwCr+IAhLQNWVuusQj8VZAsEoQbpLEVoK3CrQoSb2WE8GFHA5FGHj9Aq8dvkB/QwzjUxv/316dvbLGeRs5OoBiO7Ssa2RL2MXyUo7YbA+xxClqjBSVdpagk8clSwjHvOq81LmehOLBUQIU1BAJXzUTsTWMh6qZdVRGxpO8+aWv8UY4RNoXQP79o+/N/eH3QgBcp8bJT/ZCoUigJsaShU2sjATp9LmociuEFIkbG8FlqK8hUXAcKBQd4ukCAyOTnH51DydffonRulpKT//VNfRK/j+8PX4NYQ/cBn/9JDk9xnFMTjgGigMoHsToEGKwfw4tC6CsAllTjwxGkI459xEWMuzFWdSCDAZ+ef336vlffN6GKZ9EB2cAAAAASUVORK5CYII=");

// src/stats.js
var STATS_VERSION = 1;
var MAX_DAYS = 14;
var UV_WINDOW_MS = 12 * 60 * 60 * 1e3;
var MAX_SEEN = 2e4;
var DAY_MS = 864e5;
function dayKey(ts, tzOffsetHours = 8) {
  const shifted = ts + tzOffsetHours * 36e5;
  return new Date(shifted).toISOString().slice(0, 10);
}
function createStats(now = Date.now()) {
  return {
    v: STATS_VERSION,
    first: now,
    last: now,
    total: 0,
    uv: 0,
    clicks: 0,
    days: {},
    seen: {}
  };
}
function normalize(raw, now = Date.now()) {
  if (!raw || typeof raw !== "object") return createStats(now);
  const days = {};
  if (raw.days && typeof raw.days === "object") {
    for (const [k, v] of Object.entries(raw.days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(Number(v))) {
        days[k] = Math.max(0, Math.trunc(Number(v)));
      }
    }
  }
  const seen = {};
  if (raw.seen && typeof raw.seen === "object") {
    for (const [k, v] of Object.entries(raw.seen)) {
      if (typeof k === "string" && k.length <= 64 && Number.isFinite(Number(v))) {
        seen[k] = Number(v);
      }
    }
  }
  const nowSafe = Number.isFinite(now) ? now : Date.now();
  return {
    v: STATS_VERSION,
    first: Number.isFinite(Number(raw.first)) ? Number(raw.first) : nowSafe,
    last: Number.isFinite(Number(raw.last)) ? Number(raw.last) : nowSafe,
    total: Math.max(0, Math.trunc(Number(raw.total) || 0)),
    uv: Math.max(0, Math.trunc(Number(raw.uv) || 0)),
    clicks: Math.max(0, Math.trunc(Number(raw.clicks) || 0)),
    days,
    seen
  };
}
function pruneSeen(stats, now) {
  const cutoff = now - UV_WINDOW_MS;
  for (const [k, ts] of Object.entries(stats.seen)) {
    if (!(ts > cutoff)) delete stats.seen[k];
  }
  const seenKeys = Object.keys(stats.seen);
  if (seenKeys.length > MAX_SEEN) {
    seenKeys.sort((a, b) => stats.seen[a] - stats.seen[b]).slice(0, seenKeys.length - MAX_SEEN).forEach((k) => delete stats.seen[k]);
  }
}
function trimDays(stats) {
  const keys = Object.keys(stats.days).sort();
  if (keys.length > MAX_DAYS) {
    for (const k of keys.slice(0, keys.length - MAX_DAYS)) delete stats.days[k];
  }
}
function recordVisit(stats, { uidHash, now, tz = 8 }) {
  pruneSeen(stats, now);
  const day = dayKey(now, tz);
  stats.total += 1;
  stats.days[day] = (stats.days[day] || 0) + 1;
  stats.last = now;
  if (Number.isFinite(stats.first) && stats.first > now) stats.first = now;
  const isNewVisitor = Boolean(uidHash) && !stats.seen[uidHash];
  if (isNewVisitor) stats.uv += 1;
  if (uidHash) stats.seen[uidHash] = now;
  trimDays(stats);
  return { isNewVisitor };
}
function recordClick(stats, { now }) {
  stats.clicks += 1;
  stats.last = now;
  return {};
}
function viewStats(stats, { now, tz = 8, span = 7 }) {
  const todayKey = dayKey(now, tz);
  const series = [];
  for (let i = span - 1; i >= 0; i -= 1) {
    const d = dayKey(now - i * DAY_MS, tz);
    series.push({ d, pv: stats.days[d] || 0 });
  }
  return {
    configured: true,
    total: stats.total,
    uv: stats.uv,
    clicks: stats.clicks,
    today: stats.days[todayKey] || 0,
    todayKey,
    first: Number.isFinite(stats.first) ? stats.first : null,
    last: Number.isFinite(stats.last) ? stats.last : null,
    series
  };
}
function emptyView({ now = Date.now(), tz = 8, span = 7 } = {}) {
  return { ...viewStats(createStats(now), { now, tz, span }), configured: false };
}

// src/store.js
var KV_KEY = "stats";
var SINGLETON = "global";
function createStore(env) {
  if (env?.COUNTER && typeof env.COUNTER.get === "function") return durableStore(env);
  if (env?.VISITS && typeof env.VISITS.get === "function") return kvStore(env);
  return noneStore();
}
function durableStore(env) {
  const stub = env.COUNTER.get(env.COUNTER.idFromName(SINGLETON));
  const call = async (path, params) => {
    const url = new URL(`https://counter.internal${path}`);
    for (const [k, v] of Object.entries(params)) {
      if (v !== void 0 && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
    const res = await stub.fetch(url.toString());
    if (!res.ok) throw new Error(`counter ${path} failed: ${res.status}`);
    return res.json();
  };
  return {
    mode: "durable",
    visit: (p) => call("/visit", p),
    click: (p) => call("/click", p),
    stats: (p) => call("/stats", p),
    reset: (p) => call("/reset", p)
  };
}
function kvStore(env) {
  const kv = env.VISITS;
  const load = async (now) => {
    let raw = null;
    try {
      raw = await kv.get(KV_KEY, "json");
    } catch {
      raw = null;
    }
    return normalize(raw, now);
  };
  return {
    mode: "kv",
    async visit(p) {
      const stats = await load(p.now);
      const { isNewVisitor } = recordVisit(stats, p);
      await kv.put(KV_KEY, JSON.stringify(stats));
      return { ...viewStats(stats, p), isNewVisitor };
    },
    async click(p) {
      const stats = await load(p.now);
      recordClick(stats, p);
      await kv.put(KV_KEY, JSON.stringify(stats));
      return viewStats(stats, p);
    },
    async stats(p) {
      return viewStats(await load(p.now), p);
    },
    async reset(p) {
      const stats = createStats(p.now);
      await kv.put(KV_KEY, JSON.stringify(stats));
      return viewStats(stats, p);
    }
  };
}
function noneStore() {
  return {
    mode: "none",
    visit: async (p) => emptyView(p),
    click: async (p) => emptyView(p),
    stats: async (p) => emptyView(p),
    reset: async (p) => emptyView(p)
  };
}

// src/talk.js
var SESSION_DAYS = 7;
var CODE_TTL_MS = 10 * 60 * 1e3;
var BRIDGE_STALE_MS = 75 * 1e3;
var CODE_MIN_GAP_MS = 55 * 1e3;
var PBKDF2_ITER = 12e3;
var MAX_AVATAR = 600 * 1024;
var QQ_DOMAINS = /* @__PURE__ */ new Set(["qq.com", "foxmail.com", "vip.qq.com"]);
var json2 = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra }
});
var b64u = (buf) => {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
async function sha256Hex2(text2) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text2));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function pbkdf2(password, saltB64, iter = PBKDF2_ITER) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = Uint8Array.from(atob(saltB64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, key, 256);
  return b64u(bits);
}
var randToken = () => b64u(crypto.getRandomValues(new Uint8Array(32)));
var randSalt = () => b64u(crypto.getRandomValues(new Uint8Array(16)));
var randId = (n = 12) => b64u(crypto.getRandomValues(new Uint8Array(n))).replace(/[-_]/g, "").slice(0, 16);
function normalizeEmail(raw) {
  const email = String(raw || "").trim().toLowerCase();
  const m = /^([a-z0-9._%+-]{1,64})@([a-z0-9.-]{1,64})$/.exec(email);
  if (!m) return { ok: false, reason: "邮箱格式不正确" };
  if (!QQ_DOMAINS.has(m[2])) return { ok: false, reason: "请使用 QQ 邮箱（@qq.com 或 @foxmail.com）" };
  return { ok: true, email, norm: email };
}
var nicknameOk = (n) => {
  const s = String(n || "").trim();
  if (s.length < 2 || s.length > 16) return { ok: false, reason: "昵称需 2–16 个字符" };
  if (!/^[\p{L}\p{N}_\-\u4e00-\u9fa5]+$/u.test(s)) return { ok: false, reason: "昵称只能包含中英文、数字、下划线与短横线" };
  return { ok: true, value: s };
};
var passwordOk = (p) => {
  const s = String(p || "");
  if (s.length < 8 || s.length > 72) return { ok: false, reason: "密码需 8–72 位" };
  if (!/[a-zA-Z]/.test(s) || !/[0-9]/.test(s)) return { ok: false, reason: "密码需同时包含字母和数字" };
  return { ok: true, value: s };
};
var originOf = (request) => {
  try {
    const u = new URL(request.url);
    return `${u.protocol}//${u.host}`;
  } catch {
    return "";
  }
};
function sameSite(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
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
var siteGet = (env, path, params) => {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return siteCall(env, `${path}${qs}`);
};
var sitePost = (env, path, body) => siteCall(env, path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) });
async function issueToken(env, userId, epoch, ua) {
  const token = randToken();
  const digest = await sha256Hex2(token);
  const created = Date.now();
  const expires = created + SESSION_DAYS * 86400 * 1e3;
  await sitePost(env, "/token/put", { id: randId(10), userId, digest, created, expires, epoch, ua: String(ua || "").slice(0, 80) });
  return { token, expires, digest };
}
async function currentSession(request, env) {
  const token = bearer(request);
  if (!token) return { ok: false, status: 401, error: "未登录" };
  const digest = await sha256Hex2(token);
  const { status, data } = await siteGet(env, "/token/resolve", { digest });
  if (status !== 200 || !data.ok) {
    return { ok: false, status: 401, error: data.reason === "expired" ? "登录已过期，请重新登录" : "登录状态无效" };
  }
  return { ok: true, user: data.user, digest, token, expires: data.expires };
}
async function mailKey(env) {
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(env.API_SECRET || "no-secret")),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: new TextEncoder().encode("talk-mail-v1"), iterations: 1e4, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}
async function sealCode(env, code) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await mailKey(env);
  const buf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(String(code)));
  return { enc: b64u(buf), iv: b64u(iv) };
}
async function codeDigest(env, emailNorm, purpose, code) {
  return sha256Hex2(`${emailNorm}|${purpose}|${code}|${env.API_SECRET || "no-secret"}`);
}
async function deliverCode(env, email, code, purpose) {
  const hook = env.TALK_MAIL_WEBHOOK;
  if (!hook) return { delivered: false, reason: "未配置投递通道（免费计划不能直接发信）" };
  try {
    const res = await fetch(hook, {
      method: "POST",
      headers: { "content-type": "application/json", "x-talk-key": env.TALK_MAIL_KEY || "" },
      body: JSON.stringify({ to: email, code, purpose })
    });
    return { delivered: res.ok, reason: res.ok ? "" : `投递服务返回 ${res.status}` };
  } catch {
    return { delivered: false, reason: "投递失败" };
  }
}
var adminOk = (request, env) => String(request.headers.get("x-admin-token") || "") === String(env.ADMIN_TOKEN || "\0");
async function handleHeartbeat(request, env) {
  if (!adminOk(request, env)) return json2({ error: "未授权" }, 401);
  const r = await sitePost(env, "/hb/put", { ts: Date.now() });
  return json2({ ok: true, at: r.data.at || Date.now() });
}
async function handleMailStatus(env) {
  const r = await siteGet(env, "/hb/get", {});
  const at = r.data && r.data.at || 0;
  const age = at ? Date.now() - at : Infinity;
  return json2({ ok: true, online: age <= BRIDGE_STALE_MS, ageMs: Number.isFinite(age) ? age : -1 }, 200, {
    "cache-control": "no-store"
  });
}
async function handleHeartbeatClear(request, env) {
  if (!adminOk(request, env)) return json2({ error: "未授权" }, 401);
  await sitePost(env, "/hb/clear", {});
  return json2({ ok: true });
}
async function handlePendingMail(request, env, url) {
  if (!adminOk(request, env)) return json2({ error: "未授权" }, 401);
  const limit = String(url.searchParams.get("limit") || 10);
  const r = await siteGet(env, "/code/pending", { limit });
  return json2(r.data, r.status);
}
async function handleMailDone(request, env) {
  if (!adminOk(request, env)) return json2({ error: "未授权" }, 401);
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!email.ok) return json2({ error: email.reason }, 400);
  const purpose = body.purpose === "reset" ? "reset" : "register";
  const r = await sitePost(env, "/code/sent", { emailNorm: email.norm, purpose });
  return json2(r.data, r.status);
}
async function handleCode(request, env) {
  if (!sameSite(request)) return json2({ error: "跨站请求被拒绝" }, 403);
  const body = await request.json().catch(() => ({}));
  const parsed = normalizeEmail(body.email);
  if (!parsed.ok) return json2({ error: parsed.reason }, 400);
  const purpose = body.purpose === "reset" ? "reset" : "register";
  const hb = await siteGet(env, "/hb/get", {});
  const hbAt = hb.data && hb.data.at || 0;
  if (!hbAt || Date.now() - hbAt > BRIDGE_STALE_MS) {
    return json2({ error: "发送端未开机，请稍后再试", bridge: "offline" }, 503);
  }
  const code = String(Math.floor(Math.random() * 1e6)).padStart(6, "0");
  const now = Date.now();
  const digest = await codeDigest(env, parsed.norm, purpose, code);
  const sealed = await sealCode(env, code);
  const put = await sitePost(env, "/code/put", {
    emailNorm: parsed.norm,
    purpose,
    digest,
    created: now,
    expires: now + CODE_TTL_MS,
    enc: sealed.enc,
    iv: sealed.iv
  });
  if (put.status !== 200) return json2(put.data, put.status);
  let delivery = { delivered: false, queued: false, reason: "" };
  if (env.TALK_MAIL_WEBHOOK) {
    delivery = await deliverCode(env, parsed.email, code, purpose);
  }
  if (!delivery.delivered) {
    delivery = { delivered: true, queued: true, reason: "" };
  }
  const isAdmin = String(request.headers.get("x-admin-token") || "") === String(env.ADMIN_TOKEN || "\0");
  return json2({
    ok: true,
    delivered: delivery.delivered,
    queued: Boolean(delivery.queued),
    hint: delivery.queued ? "验证码已交给发信端，通常 30 秒内到达邮箱（10 分钟内有效）" : "验证码已发送，10 分钟内有效",
    // 管理员仍可取到明文，便于手工兜底
    ...isAdmin ? { code } : {}
  });
}
async function handleRegister(request, env) {
  if (!sameSite(request)) return json2({ error: "跨站请求被拒绝" }, 403);
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!email.ok) return json2({ error: email.reason }, 400);
  const nick = nicknameOk(body.nickname);
  if (!nick.ok) return json2({ error: nick.reason }, 400);
  const pw = passwordOk(body.password);
  if (!pw.ok) return json2({ error: pw.reason }, 400);
  const code = String(body.code || "").trim();
  if (!/^\d{6}$/.test(code)) return json2({ error: "请输入 6 位验证码" }, 400);
  const digest = await codeDigest(env, email.norm, "register", code);
  const taken = await sitePost(env, "/code/take", { emailNorm: email.norm, purpose: "register", digest });
  if (taken.status !== 200) return json2(taken.data, taken.status);
  const salt = randSalt();
  const hash = await pbkdf2(pw.value, salt);
  const userId = randId(12);
  const created = Date.now();
  const made = await sitePost(env, "/user/create", {
    id: userId,
    email: email.email,
    emailNorm: email.norm,
    nickname: nick.value,
    salt,
    hash,
    iter: PBKDF2_ITER,
    created
  });
  if (made.status !== 200) return json2(made.data, made.status);
  const session = await issueToken(env, userId, 0, request.headers.get("user-agent"));
  return json2({ ok: true, token: session.token, expires: session.expires, user: made.data.user }, 201);
}
async function handleLogin(request, env) {
  if (!sameSite(request)) return json2({ error: "跨站请求被拒绝" }, 403);
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!email.ok) return json2({ error: email.reason }, 400);
  const found = await siteGet(env, "/user/by-email", { email: email.norm });
  if (!found.data || !found.data.ok) return json2({ error: "邮箱或密码不正确" }, 401);
  const u = found.data.user;
  const hash = await pbkdf2(String(body.password || ""), u.salt, Number(u.iter) || PBKDF2_ITER);
  if (hash !== u.hash) return json2({ error: "邮箱或密码不正确" }, 401);
  const session = await issueToken(env, u.id, Number(u.token_epoch) || 0, request.headers.get("user-agent"));
  return json2({ ok: true, token: session.token, expires: session.expires, user: {
    id: u.id,
    nickname: u.nickname,
    created: u.created,
    avatar: u.avatar_key ? `/av/${u.id}` : null,
    posts: u.posts
  } });
}
async function handleRefresh(request, env) {
  if (!sameSite(request)) return json2({ error: "跨站请求被拒绝" }, 403);
  const session = await currentSession(request, env);
  if (!session.ok) return json2({ error: session.error }, session.status);
  let step = "revoke";
  try {
    await sitePost(env, "/token/revoke", { digest: session.digest });
    step = "user-by-id";
    const found = await siteGet(env, "/user/by-id", { id: session.user.id });
    step = "epoch";
    const epoch = found.data && found.data.ok ? Number(found.data.user.token_epoch) || 0 : 0;
    step = "issue";
    const next = await issueToken(env, session.user.id, epoch, request.headers.get("user-agent"));
    return json2({ ok: true, token: next.token, expires: next.expires, user: session.user });
  } catch (err) {
    console.error("[talk/refresh]", step, err && err.stack || err);
    return json2({ error: "刷新失败（" + step + "）", detail: String(err && err.message || err) }, 500);
  }
}
async function handleMe(request, env) {
  const session = await currentSession(request, env);
  if (!session.ok) return json2({ error: session.error }, session.status);
  return json2({ ok: true, user: session.user, expires: session.expires });
}
async function handleNickname(request, env) {
  if (!sameSite(request)) return json2({ error: "跨站请求被拒绝" }, 403);
  const session = await currentSession(request, env);
  if (!session.ok) return json2({ error: session.error }, session.status);
  const body = await request.json().catch(() => ({}));
  const nick = nicknameOk(body.nickname);
  if (!nick.ok) return json2({ error: nick.reason }, 400);
  const r = await sitePost(env, "/user/nickname", { userId: session.user.id, nickname: nick.value });
  if (r.status !== 200) return json2(r.data, r.status);
  const found = await siteGet(env, "/user/by-id", { id: session.user.id });
  const epoch = found.data && found.data.ok ? Number(found.data.user.token_epoch) || 0 : 0;
  const next = await issueToken(env, session.user.id, epoch, request.headers.get("user-agent"));
  return json2({ ok: true, user: r.data.user, token: next.token, expires: next.expires });
}
async function handlePasswordChange(request, env) {
  if (!sameSite(request)) return json2({ error: "跨站请求被拒绝" }, 403);
  const session = await currentSession(request, env);
  if (!session.ok) return json2({ error: session.error }, session.status);
  const body = await request.json().catch(() => ({}));
  const pw = passwordOk(body.next);
  if (!pw.ok) return json2({ error: pw.reason }, 400);
  const found = await siteGet(env, "/user/by-id", { id: session.user.id });
  if (!found.data || !found.data.ok) return json2({ error: "用户不存在" }, 404);
  const u = found.data.user;
  const oldHash = await pbkdf2(String(body.current || ""), u.salt, Number(u.iter) || PBKDF2_ITER);
  if (oldHash !== u.hash) return json2({ error: "当前密码不正确" }, 401);
  const salt = randSalt();
  const hash = await pbkdf2(pw.value, salt);
  await sitePost(env, "/user/password", { userId: u.id, salt, hash, iter: PBKDF2_ITER });
  const next = await issueToken(env, u.id, Number(u.token_epoch) + 1, request.headers.get("user-agent"));
  return json2({ ok: true, token: next.token, expires: next.expires });
}
async function handlePasswordReset(request, env) {
  if (!sameSite(request)) return json2({ error: "跨站请求被拒绝" }, 403);
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!email.ok) return json2({ error: email.reason }, 400);
  const pw = passwordOk(body.next);
  if (!pw.ok) return json2({ error: pw.reason }, 400);
  const code = String(body.code || "").trim();
  if (!/^\d{6}$/.test(code)) return json2({ error: "请输入 6 位验证码" }, 400);
  const digest = await codeDigest(env, email.norm, "reset", code);
  const taken = await sitePost(env, "/code/take", { emailNorm: email.norm, purpose: "reset", digest });
  if (taken.status !== 200) return json2(taken.data, taken.status);
  const found = await siteGet(env, "/user/by-email", { email: email.norm });
  if (!found.data || !found.data.ok) return json2({ error: "该邮箱未注册" }, 404);
  const salt = randSalt();
  const hash = await pbkdf2(pw.value, salt);
  await sitePost(env, "/user/password", { userId: found.data.user.id, salt, hash, iter: PBKDF2_ITER });
  return json2({ ok: true, hint: "密码已重置，请用新密码登录" });
}
async function handleLogout(request, env) {
  const session = await currentSession(request, env);
  if (session.ok) await sitePost(env, "/token/revoke", { digest: session.digest });
  return json2({ ok: true });
}
async function handlePosts(request, env, url) {
  const viewer = request.headers.get("authorization") ? await currentSession(request, env) : null;
  if (request.method === "GET") {
    const limit = Number(url.searchParams.get("limit") || 20);
    const before = url.searchParams.get("before");
    const r2 = await siteGet(env, "/post/list", {
      limit: String(limit),
      ...before ? { before } : {},
      viewer: viewer && viewer.ok ? viewer.user.id : ""
    });
    return json2(r2.data, r2.status);
  }
  if (!sameSite(request)) return json2({ error: "跨站请求被拒绝" }, 403);
  if (!viewer || !viewer.ok) return json2({ error: "请先登录" }, 401);
  const body = await request.json().catch(() => ({}));
  const text2 = String(body.body || "").trim();
  if (text2.length < 1 || text2.length > 4e3) return json2({ error: "内容需 1–4000 字符（支持 Markdown）" }, 400);
  const r = await sitePost(env, "/post/create", { id: randId(10), userId: viewer.user.id, body: text2, created: Date.now() });
  return json2(r.data, r.status === 200 ? 201 : r.status);
}
async function handleLike(request, env, postId) {
  if (!sameSite(request)) return json2({ error: "跨站请求被拒绝" }, 403);
  const viewer = await currentSession(request, env);
  if (!viewer.ok) return json2({ error: viewer.error }, viewer.status);
  const r = await sitePost(env, "/post/like", { postId, userId: viewer.user.id, now: Date.now() });
  return json2(r.data, r.status);
}
async function handleComments(request, env, url, postId) {
  if (request.method === "GET") {
    const r2 = await siteGet(env, "/comment/list", { postId, limit: String(url.searchParams.get("limit") || 50) });
    return json2(r2.data, r2.status);
  }
  if (!sameSite(request)) return json2({ error: "跨站请求被拒绝" }, 403);
  const viewer = await currentSession(request, env);
  if (!viewer.ok) return json2({ error: viewer.error }, viewer.status);
  const body = await request.json().catch(() => ({}));
  const text2 = String(body.body || "").trim();
  if (text2.length < 1 || text2.length > 300) return json2({ error: "评论需 1–300 字" }, 400);
  const r = await sitePost(env, "/comment/create", { id: randId(10), postId, userId: viewer.user.id, body: text2, created: Date.now() });
  return json2(r.data, r.status === 200 ? 201 : r.status);
}
async function handleProfile(env, userId) {
  const r = await siteGet(env, "/profile", { id: userId });
  return json2(r.data, r.status);
}
var MAGIC2 = [
  { mime: "image/jpeg", test: (b) => b[0] === 255 && b[1] === 216 && b[2] === 255 },
  { mime: "image/png", test: (b) => b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71 },
  { mime: "image/webp", test: (b) => b[0] === 82 && b[1] === 73 && b[2] === 70 && b[3] === 70 }
];
async function handleAvatarUpload(request, env) {
  if (!sameSite(request)) return json2({ error: "跨站请求被拒绝" }, 403);
  const viewer = await currentSession(request, env);
  if (!viewer.ok) return json2({ error: viewer.error }, viewer.status);
  if (!env.UPLOADS) return json2({ error: "存储未配置" }, 503);
  const buf = new Uint8Array(await request.arrayBuffer());
  if (!buf.length) return json2({ error: "空文件" }, 400);
  if (buf.length > MAX_AVATAR) return json2({ error: "头像超过 600KB（浏览器端应先压缩到 1024×1024）" }, 413);
  const kind = MAGIC2.find((k) => k.test(buf));
  if (!kind) return json2({ error: "只接受 JPEG / PNG / WebP" }, 415);
  const key = `av:${viewer.user.id}`;
  await env.UPLOADS.put(key, buf, { metadata: { mime: kind.mime, bytes: buf.length, updated: Date.now() } });
  await sitePost(env, "/user/avatar", { userId: viewer.user.id, key });
  return json2({ ok: true, avatar: `/av/${viewer.user.id}` }, 201);
}
async function handleAvatarGet(env, userId) {
  if (!env.UPLOADS) return new Response(null, { status: 404 });
  const obj = await env.UPLOADS.getWithMetadata(`av:${userId}`, { type: "arrayBuffer" });
  if (!obj || !obj.value) return new Response(null, { status: 404 });
  const mime = obj.metadata && obj.metadata.mime || "image/jpeg";
  return new Response(obj.value, {
    headers: {
      "content-type": mime,
      "cache-control": "public, max-age=3600",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex"
    }
  });
}
async function handleTalkApi(request, env, url) {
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
      case "/code":
        return handleCode(request, env);
      case "/register":
        return handleRegister(request, env);
      case "/login":
        return handleLogin(request, env);
      case "/refresh":
        return handleRefresh(request, env);
      case "/logout":
        return handleLogout(request, env);
      case "/nickname":
        return handleNickname(request, env);
      case "/password/change":
        return handlePasswordChange(request, env);
      case "/password/reset":
        return handlePasswordReset(request, env);
      case "/avatar":
        return handleAvatarUpload(request, env);
      case "/mail/done":
        return handleMailDone(request, env);
      case "/mail/hb":
        return handleHeartbeat(request, env);
      case "/mail/hb/clear":
        return handleHeartbeatClear(request, env);
      default:
        return json2({ error: "not found" }, 404);
    }
  }
  if (method === "GET") {
    switch (path) {
      case "/me":
        return handleMe(request, env);
      case "/mail/pending":
        return handlePendingMail(request, env, url);
      case "/mail/status":
        return handleMailStatus(env);
      default:
        return json2({ error: "not found" }, 404);
    }
  }
  return json2({ error: "method not allowed" }, 405);
}

// src/secret.js
var encoder = new TextEncoder();
var DEFAULT_SECRET = "cf-visit-gateway:insecure-default-salt";
var PATH_SALT = "cf-visit-gateway:paths:v1";
var PREFIX_BYTES = 8;
var TOKEN_BYTES = 16;
var keyCache = /* @__PURE__ */ new Map();
var pathCache = /* @__PURE__ */ new Map();
var CACHE_LIMIT = 16;
function cacheSet(cache, key, value) {
  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(key, value);
  return value;
}
function hmacKey(secret) {
  let key = keyCache.get(secret);
  if (!key) {
    key = crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    cacheSet(keyCache, secret, key);
  }
  return key;
}
function toHex(buffer, bytes) {
  return [...new Uint8Array(buffer).slice(0, bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function hmacHex(secret, message, bytes) {
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(message));
  return toHex(signature, bytes);
}
function derivePaths(secret) {
  const cached = pathCache.get(secret);
  if (cached) return cached;
  const pending = hmacHex(secret, PATH_SALT, PREFIX_BYTES).then((prefix) => {
    const base = `/${prefix}`;
    const action = {
      v: `${base}/v`,
      // 记录访问
      s: `${base}/s`,
      // 读取统计
      c: `${base}/c`,
      // 记录跳转（AJAX 场景）
      g: `${base}/g`,
      // 302 跳转（可分享）
      r: `${base}/r`,
      // 令牌清零
      h: `${base}/h`,
      // 运维自检（需令牌）
      b: `${base}/b`
      // 徽章（需显式开启）
    };
    return { prefix, action, byPath: new Map(Object.entries(action).map(([name, path]) => [path, name])) };
  });
  return cacheSet(pathCache, secret, pending);
}
function bucketOf(now, windowSeconds) {
  return Math.floor(now / (windowSeconds * 1e3));
}
function mintToken(secret, now, windowSeconds) {
  return hmacHex(secret, `client:${bucketOf(now, windowSeconds)}`, TOKEN_BYTES);
}
async function verifyToken(secret, token, now, windowSeconds) {
  if (typeof token !== "string" || token.length !== TOKEN_BYTES * 2) return false;
  const bucket = bucketOf(now, windowSeconds);
  const candidates = await Promise.all([
    hmacHex(secret, `client:${bucket}`, TOKEN_BYTES),
    hmacHex(secret, `client:${bucket - 1}`, TOKEN_BYTES)
  ]);
  return candidates.some((expected) => safeEqual(token, expected));
}
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function randomId2(bytes = 16) {
  const buf = crypto.getRandomValues(new Uint8Array(bytes));
  let binary = "";
  for (const byte of buf) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// src/durable.js
var STORAGE_KEY = "stats";
var DEFAULT_TZ = 8;
var DEFAULT_SPAN = 7;
function intOr(value, fallback) {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) ? n : fallback;
}
function json3(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });
}
var Counter = class {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.stats = null;
    this.ready = state.blockConcurrencyWhile(async () => {
      this.stats = normalize(await state.storage.get(STORAGE_KEY), Date.now());
    });
  }
  async fetch(request) {
    await this.ready;
    const url = new URL(request.url);
    const now = Date.now();
    const ctx = {
      now,
      tz: intOr(url.searchParams.get("tz"), DEFAULT_TZ),
      span: intOr(url.searchParams.get("span"), DEFAULT_SPAN),
      uidHash: url.searchParams.get("uidHash") || ""
    };
    switch (url.pathname) {
      case "/visit": {
        const { isNewVisitor } = recordVisit(this.stats, ctx);
        await this.#persist();
        return json3({ ...viewStats(this.stats, ctx), isNewVisitor });
      }
      case "/click": {
        recordClick(this.stats, ctx);
        await this.#persist();
        return json3(viewStats(this.stats, ctx));
      }
      case "/stats": {
        return json3(viewStats(this.stats, ctx));
      }
      case "/reset": {
        this.stats = createStats(now);
        await this.#persist();
        return json3(viewStats(this.stats, ctx));
      }
      default: {
        return json3({ error: "not_found" }, 404);
      }
    }
  }
  #persist() {
    return this.state.storage.put(STORAGE_KEY, this.stats);
  }
};

// src/vault.js
var DDL = [
  `CREATE TABLE IF NOT EXISTS danmaku (
     id TEXT PRIMARY KEY, text TEXT NOT NULL, color TEXT NOT NULL, size INTEGER NOT NULL,
     created INTEGER NOT NULL, iphash TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE INDEX IF NOT EXISTS danmaku_created ON danmaku (created DESC)`,
  `CREATE TABLE IF NOT EXISTS uploads (
     id TEXT PRIMARY KEY, mime TEXT NOT NULL, bytes INTEGER NOT NULL, created INTEGER NOT NULL,
     iphash TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', hidden INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE INDEX IF NOT EXISTS uploads_created ON uploads (created DESC)`,
  `CREATE TABLE IF NOT EXISTS passkeys (
     id TEXT PRIMARY KEY, jwk TEXT NOT NULL, alg INTEGER NOT NULL,
     signcount INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, name TEXT NOT NULL DEFAULT ''
   )`,
  `CREATE TABLE IF NOT EXISTS messages (
     id TEXT PRIMARY KEY, code TEXT NOT NULL, name TEXT NOT NULL DEFAULT '',
     contact TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, created INTEGER NOT NULL,
     ip TEXT NOT NULL DEFAULT '', bfp TEXT NOT NULL DEFAULT '', dfp TEXT NOT NULL DEFAULT '',
     reply TEXT NOT NULL DEFAULT '', replied INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE INDEX IF NOT EXISTS messages_created ON messages (created DESC)`,
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pings (
    id TEXT PRIMARY KEY,
    at INTEGER NOT NULL,
    ip TEXT,
    ua TEXT,
    referer TEXT,
    cross INTEGER NOT NULL DEFAULT 0,
    uid TEXT,
    sess TEXT,
    talk TEXT,
    identity TEXT,
    path TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS pings_at ON pings (at DESC)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS messages_code ON messages (code)`,
  `CREATE TABLE IF NOT EXISTS blocks (
     ip TEXT PRIMARY KEY, created INTEGER NOT NULL, reason TEXT NOT NULL DEFAULT ''
   )`
];
var MIGRATIONS = [
  "ALTER TABLE pings ADD COLUMN identity TEXT",
  "ALTER TABLE uploads ADD COLUMN ip TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE uploads ADD COLUMN bfp TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE uploads ADD COLUMN dfp TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE danmaku ADD COLUMN ip TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE danmaku ADD COLUMN bfp TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE danmaku ADD COLUMN dfp TEXT NOT NULL DEFAULT ''"
];
var MAX_DANMAKU = 400;
var json4 = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
var clean = (value, max) => String(value == null ? "" : value).slice(0, max);
var MAX_PINGS = 500;
function normIp(raw) {
  let ip = clean(raw, 64).trim().toLowerCase();
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  return clean(ip, 45);
}
var Vault = class {
  constructor(state) {
    this.state = state;
    this.sql = state.storage.sql;
    this.ready = state.blockConcurrencyWhile(async () => {
      for (const ddl of DDL) this.sql.exec(ddl);
      for (const sql of MIGRATIONS) {
        try {
          this.sql.exec(sql);
        } catch {
        }
      }
    });
  }
  async fetch(request) {
    await this.ready;
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      if (request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        switch (path) {
          case "/danmaku":
            return this.addDanmaku(body);
          case "/danmaku/remove":
            this.sql.exec("DELETE FROM danmaku WHERE id = ?", String(body.id || ""));
            return json4({ ok: true });
          case "/upload":
            return this.addUpload(body);
          case "/uploads/remove":
            this.sql.exec("DELETE FROM uploads WHERE id = ?", String(body.id || ""));
            return json4({ ok: true });
          case "/message":
            return this.addMessage(body);
          case "/messages/reply":
            return this.replyMessage(body);
          case "/messages/remove":
            this.sql.exec("DELETE FROM messages WHERE id = ?", String(body.id || ""));
            return json4({ ok: true });
          case "/meta":
            this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)", String(body.k || ""), String(body.v || ""));
            return json4({ ok: true });
          case "/ping": {
            const id = clean(body.id, 32) || crypto.randomUUID().replace(/-/g, "").slice(0, 16);
            this.sql.exec(
              "INSERT INTO pings (id, at, ip, ua, referer, cross, uid, sess, talk, identity, path) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
              id,
              Number(body.at) || Date.now(),
              clean(body.ip, 45),
              clean(body.ua, 300),
              clean(body.referer, 400),
              body.cross ? 1 : 0,
              clean(body.uid, 80),
              clean(body.sess, 32),
              clean(body.talk, 32),
              clean(body.identity, 500),
              clean(body.path, 40)
            );
            const count = this.sql.exec("SELECT COUNT(*) AS n FROM pings").one().n;
            if (count > MAX_PINGS) {
              this.sql.exec("DELETE FROM pings WHERE id IN (SELECT id FROM pings ORDER BY at ASC LIMIT ?)", count - MAX_PINGS);
            }
            return json4({ ok: true });
          }
          case "/block":
            return this.addBlock(body);
          case "/unblock":
            this.sql.exec("DELETE FROM blocks WHERE ip = ?", String(body.ip || ""));
            return json4({ ok: true });
          case "/passkey":
            return this.addPasskey(body);
          case "/passkey/counter":
            this.sql.exec("UPDATE passkeys SET signcount = ? WHERE id = ?", Number(body.signCount) || 0, String(body.id));
            return json4({ ok: true });
          case "/passkey/remove":
            this.sql.exec("DELETE FROM passkeys WHERE id = ?", String(body.id || ""));
            return json4({ ok: true });
          default:
            return json4({ error: "unknown" }, 404);
        }
      }
      switch (path) {
        case "/danmaku": {
          const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit")) || 60));
          const all = url.searchParams.get("all") === "1";
          const where = all ? "" : "WHERE hidden = 0";
          const cols = all ? "id, text, color, size, created, ip, bfp, dfp" : "id, text, color, size, created";
          const items = this.sql.exec(`SELECT ${cols} FROM danmaku ${where} ORDER BY created DESC LIMIT ?`, limit).toArray();
          return json4({ items: items.reverse() });
        }
        case "/uploads": {
          const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit")) || 60));
          const all = url.searchParams.get("all") === "1";
          const where = all ? "" : "WHERE hidden = 0 AND bytes >= 1024";
          const cols = all ? "id, mime, bytes, created, title, ip, bfp, dfp" : "id, mime, bytes, created, title";
          const items = this.sql.exec(`SELECT ${cols} FROM uploads ${where} ORDER BY created DESC LIMIT ?`, limit).toArray();
          return json4({ items });
        }
        case "/messages": {
          const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit")) || 60));
          return json4({
            items: this.sql.exec(
              "SELECT id, code, name, contact, body, created, ip, bfp, dfp, reply, replied FROM messages ORDER BY created DESC LIMIT ?",
              limit
            ).toArray()
          });
        }
        case "/message": {
          const code = String(url.searchParams.get("code") || "");
          const rows = this.sql.exec("SELECT body, reply, replied, created FROM messages WHERE code = ?", code).toArray();
          return json4({ item: rows[0] || null });
        }
        case "/meta": {
          const rows = this.sql.exec("SELECT v FROM meta WHERE k = ?", url.searchParams.get("k") || "").toArray();
          return json4({ v: rows[0] ? rows[0].v : null });
        }
        case "/pings": {
          const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit")) || 100));
          return json4({ items: this.sql.exec("SELECT * FROM pings ORDER BY at DESC LIMIT ?", limit).toArray() });
        }
        case "/ping/clear": {
          this.sql.exec("DELETE FROM pings");
          return json4({ ok: true });
        }
        case "/blocks":
          return json4({ items: this.sql.exec("SELECT ip, created, reason FROM blocks ORDER BY created DESC").toArray() });
        case "/passkeys":
          return json4({ items: this.sql.exec("SELECT id, name, created FROM passkeys ORDER BY created ASC").toArray() });
        case "/passkey": {
          const rows = this.sql.exec("SELECT * FROM passkeys WHERE id = ?", url.searchParams.get("id") || "").toArray();
          return json4({ item: rows[0] || null });
        }
        case "/stats":
          return json4({
            danmaku: this.sql.exec("SELECT COUNT(*) AS n FROM danmaku").one().n,
            uploads: this.sql.exec("SELECT COUNT(*) AS n FROM uploads").one().n,
            passkeys: this.sql.exec("SELECT COUNT(*) AS n FROM passkeys").one().n,
            blocks: this.sql.exec("SELECT COUNT(*) AS n FROM blocks").one().n
          });
        default:
          return json4({ error: "unknown" }, 404);
      }
    } catch (err) {
      return json4({ error: String(err && err.message ? err.message : err) }, 500);
    }
  }
  /* ------------------------------------------------------------ 弹幕 */
  addDanmaku(body) {
    const text2 = clean(body.text, 60).trim();
    const color = /^#[0-9a-f]{6}$/i.test(String(body.color || "")) ? String(body.color).toLowerCase() : "#f5f5f7";
    const size = Math.min(28, Math.max(12, Number(body.size) || 15));
    const iphash = clean(body.iphash, 64);
    const ip = normIp(body.ip);
    const now = Date.now();
    if (!text2) return json4({ error: "内容为空" }, 400);
    if (ip && this.sql.exec("SELECT 1 AS hit FROM blocks WHERE ip = ?", ip).toArray().length) {
      return json4({ error: "该网络已被限制发送，如有疑问可联系管理员", blocked: true }, 403);
    }
    if (!body.skipLimit) {
      const recent = this.sql.exec("SELECT COUNT(*) AS n FROM danmaku WHERE iphash = ? AND created > ?", iphash, now - 6e4).one().n;
      if (recent >= 6) return json4({ error: "发送太快，稍等一下", retryAfter: 60 }, 429);
    }
    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    this.sql.exec(
      `INSERT INTO danmaku (id, text, color, size, created, iphash, hidden, ip, bfp, dfp)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      id,
      text2,
      color,
      size,
      now,
      iphash,
      ip,
      clean(body.bfp, 32),
      clean(body.dfp, 32)
    );
    this.sql.exec(
      "DELETE FROM danmaku WHERE id IN (SELECT id FROM danmaku ORDER BY created DESC LIMIT -1 OFFSET ?)",
      MAX_DANMAKU
    );
    return json4({ ok: true, item: { id, text: text2, color, size, created: now } });
  }
  /* ------------------------------------------------------------ 图片 */
  addUpload(body) {
    const id = String(body.id || "");
    if (!/^[a-z0-9]{16,32}$/.test(id)) return json4({ error: "id 非法" }, 400);
    const ip = normIp(body.ip);
    if (ip && this.sql.exec("SELECT 1 AS hit FROM blocks WHERE ip = ?", ip).toArray().length) {
      return json4({ error: "该 IP 已被限制上传", blocked: true }, 403);
    }
    const iphash = clean(body.iphash, 64);
    const now = Date.now();
    if (!body.skipLimit) {
      const recent = this.sql.exec("SELECT COUNT(*) AS n FROM uploads WHERE iphash = ? AND created > ?", iphash, now - 36e5).one().n;
      if (recent >= 30) {
        return json4({ error: "上传太频繁，一小时后再试", retryAfter: Math.max(60, 3600 - Math.floor((now - (this.sql.exec("SELECT MIN(created) AS t FROM uploads WHERE iphash = ? AND created > ?", iphash, now - 36e5).one().t || now)) / 1e3)) }, 429);
      }
    }
    this.sql.exec(
      `INSERT INTO uploads (id, mime, bytes, created, iphash, title, hidden, ip, bfp, dfp)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      id,
      clean(body.mime, 40) || "image/jpeg",
      Number(body.bytes) || 0,
      now,
      iphash,
      clean(body.title, 60),
      ip,
      clean(body.bfp, 32),
      clean(body.dfp, 32)
    );
    return json4({ ok: true, item: { id, mime: body.mime, bytes: Number(body.bytes) || 0, created: now } });
  }
  /* ---------------------------------------------------------- 黑名单 */
  addBlock(body) {
    const ip = normIp(body.ip);
    if (!ip) return json4({ error: "缺少 IP" }, 400);
    this.sql.exec(
      "INSERT OR REPLACE INTO blocks (ip, created, reason) VALUES (?, ?, ?)",
      ip,
      Date.now(),
      clean(body.reason, 80)
    );
    return json4({ ok: true, ip });
  }
  /* ---------------------------------------------------------- passkey */
  addPasskey(body) {
    const id = String(body.id || "");
    if (!id || !body.jwk) return json4({ error: "参数不全" }, 400);
    if (this.sql.exec("SELECT 1 AS hit FROM passkeys WHERE id = ?", id).toArray().length) {
      return json4({ error: "该凭据已存在" }, 409);
    }
    this.sql.exec(
      "INSERT OR REPLACE INTO passkeys (id, jwk, alg, signcount, created, name) VALUES (?, ?, ?, ?, ?, ?)",
      id,
      JSON.stringify(body.jwk),
      Number(body.alg) || -7,
      Number(body.signCount) || 0,
      Date.now(),
      clean(body.name, 40) || "这台电脑"
    );
    return json4({ ok: true, id });
  }
};
var MAX_MESSAGE = 500;
Object.assign(Vault.prototype, {
  addMessage(body) {
    const text2 = clean(body.body, MAX_MESSAGE).trim();
    if (!text2) return json4({ error: "内容为空" }, 400);
    const ip = normIp(body.ip);
    if (ip && this.sql.exec("SELECT 1 AS hit FROM blocks WHERE ip = ?", ip).toArray().length) {
      return json4({ error: "该网络已被限制提交", blocked: true }, 403);
    }
    const now = Date.now();
    if (ip && !body.skipLimit) {
      const recent = this.sql.exec("SELECT COUNT(*) AS n FROM messages WHERE ip = ? AND created > ?", ip, now - 36e5).one().n;
      if (recent >= 10) return json4({ error: "提交太频繁，一小时后再试", retryAfter: 3600 }, 429);
    }
    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    let code = "";
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
      const taken = this.sql.exec("SELECT 1 AS hit FROM messages WHERE code = ?", candidate).toArray().length;
      if (!taken) {
        code = candidate;
        break;
      }
    }
    if (!code) return json4({ error: "生成查询码失败，请重试" }, 500);
    this.sql.exec(
      `INSERT INTO messages (id, code, name, contact, body, created, ip, bfp, dfp, reply, replied)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', 0)`,
      id,
      code,
      clean(body.name, 20),
      clean(body.contact, 60),
      text2,
      now,
      ip,
      clean(body.bfp, 32),
      clean(body.dfp, 32)
    );
    return json4({ ok: true, id, code });
  },
  replyMessage(body) {
    const id = String(body.id || "");
    const reply = clean(body.reply, MAX_MESSAGE).trim();
    if (!id) return json4({ error: "缺少 id" }, 400);
    this.sql.exec(
      "UPDATE messages SET reply = ?, replied = ? WHERE id = ?",
      reply,
      reply ? 1 : 0,
      id
    );
    return json4({ ok: true });
  }
});

// src/site.js
var json5 = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
var clampInt = (v, d, lo, hi) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.trunc(n))) : d;
};
var Site = class {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sql = state.storage.sql;
    this.ready = false;
  }
  async ensure() {
    if (this.ready) return;
    const sql = this.sql;
    sql.exec(`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      email_norm TEXT NOT NULL,
      nickname TEXT NOT NULL,
      salt TEXT NOT NULL,
      hash TEXT NOT NULL,
      iter INTEGER NOT NULL,
      created INTEGER NOT NULL,
      avatar_key TEXT,
      bio TEXT,
      token_epoch INTEGER NOT NULL DEFAULT 0,
      posts INTEGER NOT NULL DEFAULT 0
    )`);
    sql.exec(`CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users (email_norm)`);
    sql.exec(`CREATE UNIQUE INDEX IF NOT EXISTS users_nick_lower ON users (nickname)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      digest TEXT NOT NULL,
      created INTEGER NOT NULL,
      expires INTEGER NOT NULL,
      epoch INTEGER NOT NULL,
      ua TEXT
    )`);
    sql.exec(`CREATE INDEX IF NOT EXISTS tokens_user ON tokens (user_id)`);
    sql.exec(`CREATE INDEX IF NOT EXISTS tokens_digest ON tokens (digest)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS codes (
      email_norm TEXT NOT NULL,
      purpose TEXT NOT NULL,
      digest TEXT NOT NULL,
      created INTEGER NOT NULL,
      expires INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      enc TEXT,
      iv TEXT,
      sent INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (email_norm, purpose)
    )`);
    sql.exec(`CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      body TEXT NOT NULL,
      created INTEGER NOT NULL,
      likes INTEGER NOT NULL DEFAULT 0,
      comments INTEGER NOT NULL DEFAULT 0
    )`);
    sql.exec(`CREATE INDEX IF NOT EXISTS posts_created ON posts (created DESC)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      body TEXT NOT NULL,
      created INTEGER NOT NULL
    )`);
    sql.exec(`CREATE INDEX IF NOT EXISTS comments_post ON comments (post_id, created)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS likes (
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created INTEGER NOT NULL,
      PRIMARY KEY (post_id, user_id)
    )`);
    sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`);
    for (const [col, type] of [["enc", "TEXT"], ["iv", "TEXT"], ["sent", "INTEGER NOT NULL DEFAULT 0"]]) {
      try {
        this.sql.exec(`ALTER TABLE codes ADD COLUMN ${col} ${type}`);
      } catch {
      }
    }
    this.ready = true;
  }
  /* ---------------- 内部工具 ---------------- */
  bumpEpoch(userId) {
    this.sql.exec("UPDATE users SET token_epoch = token_epoch + 1 WHERE id = ?", userId);
    return this.userRow(userId);
  }
  userRow(id) {
    const rows = this.sql.exec("SELECT * FROM users WHERE id = ?", id).toArray();
    return rows[0] || null;
  }
  publicUser(u) {
    if (!u) return null;
    return {
      id: u.id,
      nickname: u.nickname,
      created: u.created,
      avatar: u.avatar_key ? `/av/${u.id}` : null,
      bio: u.bio || "",
      posts: u.posts
    };
  }
  /** 默认头像：昵称首字符 + 稳定色相 */
  fallbackAvatar(nickname) {
    const ch = Array.from(String(nickname || "?"))[0] || "?";
    let h = 0;
    for (const c of String(nickname || "")) h = (h * 31 + c.codePointAt(0)) % 360;
    return { ch, hue: h };
  }
  /* ---------------- 账号 ---------------- */
  createUser({ id, email, emailNorm, nickname, salt, hash, iter, created }) {
    if (this.userRow(id)) return json5({ error: "用户已存在" }, 409);
    const dupEmail = this.sql.exec("SELECT id FROM users WHERE email_norm = ?", emailNorm).toArray()[0];
    if (dupEmail) return json5({ error: "该邮箱已注册" }, 409);
    const dupNick = this.sql.exec("SELECT id FROM users WHERE nickname = ?", nickname).toArray()[0];
    if (dupNick) return json5({ error: "昵称已被占用" }, 409);
    this.sql.exec(
      "INSERT INTO users (id, email, email_norm, nickname, salt, hash, iter, created) VALUES (?,?,?,?,?,?,?,?)",
      id,
      email,
      emailNorm,
      nickname,
      salt,
      hash,
      iter,
      created
    );
    return json5({ ok: true, user: this.publicUser(this.userRow(id)) });
  }
  userByEmail(emailNorm) {
    const u = this.sql.exec("SELECT * FROM users WHERE email_norm = ?", emailNorm).toArray()[0];
    return json5(u ? { ok: true, user: u } : { ok: false });
  }
  userById(id) {
    const u = this.userRow(id);
    return json5(u ? { ok: true, user: u } : { ok: false });
  }
  updateNickname({ userId, nickname }) {
    const taken = this.sql.exec("SELECT id FROM users WHERE nickname = ? AND id <> ?", nickname, userId).toArray()[0];
    if (taken) return json5({ error: "昵称已被占用" }, 409);
    this.sql.exec("UPDATE users SET nickname = ? WHERE id = ?", nickname, userId);
    this.bumpEpoch(userId);
    return json5({ ok: true, user: this.publicUser(this.userRow(userId)) });
  }
  updatePassword({ userId, salt, hash, iter }) {
    this.sql.exec("UPDATE users SET salt = ?, hash = ?, iter = ? WHERE id = ?", salt, hash, iter, userId);
    this.bumpEpoch(userId);
    this.sql.exec("DELETE FROM tokens WHERE user_id = ?", userId);
    return json5({ ok: true });
  }
  updateProfile({ userId, bio }) {
    this.sql.exec("UPDATE users SET bio = ? WHERE id = ?", bio, userId);
    return json5({ ok: true, user: this.publicUser(this.userRow(userId)) });
  }
  setAvatar({ userId, key }) {
    this.sql.exec("UPDATE users SET avatar_key = ? WHERE id = ?", key, userId);
    return json5({ ok: true, user: this.publicUser(this.userRow(userId)) });
  }
  /* ---------------- 发信端心跳 ---------------- */
  putHeartbeat({ ts }) {
    this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('bridge_hb', ?)", String(ts));
    return json5({ ok: true, at: ts });
  }
  getHeartbeat() {
    const row = this.sql.exec("SELECT v FROM meta WHERE k = 'bridge_hb'").toArray()[0];
    return json5({ ok: true, at: row ? Number(row.v) : 0 });
  }
  clearHeartbeat() {
    this.sql.exec("DELETE FROM meta WHERE k = 'bridge_hb'");
    return json5({ ok: true });
  }
  /* ---------------- 验证码 ---------------- */
  putCode({ emailNorm, purpose, digest, created, expires, enc, iv }) {
    const prev = this.sql.exec("SELECT created FROM codes WHERE email_norm = ? AND purpose = ?", emailNorm, purpose).toArray()[0];
    if (prev && created - prev.created < 55e3) return json5({ error: "发送太频繁，稍后再试" }, 429);
    this.sql.exec(
      "INSERT OR REPLACE INTO codes (email_norm, purpose, digest, created, expires, attempts, enc, iv, sent) VALUES (?,?,?,?,?,0,?,?,0)",
      emailNorm,
      purpose,
      digest,
      created,
      expires,
      enc || null,
      iv || null
    );
    return json5({ ok: true });
  }
  /** 待发验证码（只给桥接进程；码是密文，需 API_SECRET 才能解） */
  listPendingCodes({ limit }) {
    const now = Date.now();
    this.sql.exec("DELETE FROM codes WHERE expires < ?", now - 864e5);
    const rows = this.sql.exec("SELECT email_norm, purpose, enc, iv, created, expires FROM codes WHERE sent = 0 AND enc IS NOT NULL AND expires > ? ORDER BY created ASC LIMIT ?", now, limit).toArray();
    return json5({ ok: true, items: rows });
  }
  /** 标记已发（避免桥接进程重复发送） */
  markCodeSent({ emailNorm, purpose }) {
    this.sql.exec("UPDATE codes SET sent = 1 WHERE email_norm = ? AND purpose = ?", emailNorm, purpose);
    return json5({ ok: true });
  }
  takeCode({ emailNorm, purpose, digest, now }) {
    const row = this.sql.exec("SELECT * FROM codes WHERE email_norm = ? AND purpose = ?", emailNorm, purpose).toArray()[0];
    if (!row) return json5({ error: "验证码不存在或已过期" }, 400);
    if (row.attempts >= 5) return json5({ error: "尝试次数过多，请重新获取" }, 429);
    if (row.expires < now) {
      this.sql.exec("DELETE FROM codes WHERE email_norm = ? AND purpose = ?", emailNorm, purpose);
      return json5({ error: "验证码已过期" }, 400);
    }
    if (row.digest !== digest) {
      this.sql.exec("UPDATE codes SET attempts = attempts + 1 WHERE email_norm = ? AND purpose = ?", emailNorm, purpose);
      return json5({ error: "验证码不正确" }, 400);
    }
    this.sql.exec("DELETE FROM codes WHERE email_norm = ? AND purpose = ?", emailNorm, purpose);
    return json5({ ok: true });
  }
  /* ---------------- token ---------------- */
  putToken({ id, userId, digest, created, expires, epoch, ua }) {
    this.sql.exec("DELETE FROM tokens WHERE user_id = ? AND expires < ?", userId, created);
    this.sql.exec(
      "INSERT INTO tokens (id, user_id, digest, created, expires, epoch, ua) VALUES (?,?,?,?,?,?,?)",
      id,
      userId,
      digest,
      created,
      expires,
      epoch,
      ua
    );
    return json5({ ok: true });
  }
  resolveToken({ digest, now }) {
    const t = this.sql.exec("SELECT * FROM tokens WHERE digest = ?", digest).toArray()[0];
    if (!t) return json5({ ok: false, reason: "missing" });
    if (t.expires < now) {
      this.sql.exec("DELETE FROM tokens WHERE id = ?", t.id);
      return json5({ ok: false, reason: "expired" });
    }
    const u = this.userRow(t.user_id);
    if (!u) return json5({ ok: false, reason: "no-user" });
    if (Number(u.token_epoch) !== Number(t.epoch)) return json5({ ok: false, reason: "stale" });
    return json5({ ok: true, user: this.publicUser(u), tokenId: t.id, expires: t.expires });
  }
  revokeToken({ tokenId }) {
    this.sql.exec("DELETE FROM tokens WHERE id = ?", tokenId);
    return json5({ ok: true });
  }
  tokenStats({ userId }) {
    const rows = this.sql.exec("SELECT COUNT(*) AS n FROM tokens WHERE user_id = ?", userId).toArray();
    return json5({ ok: true, active: rows[0] ? rows[0].n : 0 });
  }
  /* ---------------- 帖子 / 评论 / 点赞 ---------------- */
  createPost({ id, userId, body, created }) {
    const recent = this.sql.exec("SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND created > ?", userId, created - 36e5).toArray()[0];
    if (recent && recent.n >= 8) return json5({ error: "发帖太频繁，一小时后再试" }, 429);
    this.sql.exec("INSERT INTO posts (id, user_id, body, created) VALUES (?,?,?,?)", id, userId, body, created);
    this.sql.exec("UPDATE users SET posts = posts + 1 WHERE id = ?", userId);
    return json5({ ok: true, id });
  }
  listPosts({ limit, before, viewerId }) {
    const rows = before ? this.sql.exec("SELECT * FROM posts WHERE created < ? ORDER BY created DESC LIMIT ?", before, limit).toArray() : this.sql.exec("SELECT * FROM posts ORDER BY created DESC LIMIT ?", limit).toArray();
    const out = [];
    for (const p of rows) {
      const u = this.userRow(p.user_id);
      const liked = viewerId ? this.sql.exec("SELECT 1 AS x FROM likes WHERE post_id = ? AND user_id = ?", p.id, viewerId).toArray().length > 0 : false;
      out.push({
        id: p.id,
        body: p.body,
        created: p.created,
        likes: p.likes,
        comments: p.comments,
        liked,
        author: this.publicUser(u)
      });
    }
    return json5({ ok: true, posts: out, next: rows.length === limit ? rows[rows.length - 1].created : null });
  }
  toggleLike({ postId, userId, now }) {
    const post = this.sql.exec("SELECT id FROM posts WHERE id = ?", postId).toArray()[0];
    if (!post) return json5({ error: "帖子不存在" }, 404);
    const has = this.sql.exec("SELECT 1 AS x FROM likes WHERE post_id = ? AND user_id = ?", postId, userId).toArray()[0];
    if (has) {
      this.sql.exec("DELETE FROM likes WHERE post_id = ? AND user_id = ?", postId, userId);
      this.sql.exec("UPDATE posts SET likes = CASE WHEN likes > 0 THEN likes - 1 ELSE 0 END WHERE id = ?", postId);
      return json5({ ok: true, liked: false });
    }
    this.sql.exec("INSERT INTO likes (post_id, user_id, created) VALUES (?,?,?)", postId, userId, now);
    this.sql.exec("UPDATE posts SET likes = likes + 1 WHERE id = ?", postId);
    return json5({ ok: true, liked: true });
  }
  addComment({ id, postId, userId, body, created }) {
    const post = this.sql.exec("SELECT id FROM posts WHERE id = ?", postId).toArray()[0];
    if (!post) return json5({ error: "帖子不存在" }, 404);
    const recent = this.sql.exec("SELECT COUNT(*) AS n FROM comments WHERE user_id = ? AND created > ?", userId, created - 36e5).toArray()[0];
    if (recent && recent.n >= 30) return json5({ error: "评论太频繁" }, 429);
    this.sql.exec("INSERT INTO comments (id, post_id, user_id, body, created) VALUES (?,?,?,?,?)", id, postId, userId, body, created);
    this.sql.exec("UPDATE posts SET comments = comments + 1 WHERE id = ?", postId);
    return json5({ ok: true, id });
  }
  listComments({ postId, limit }) {
    const rows = this.sql.exec("SELECT * FROM comments WHERE post_id = ? ORDER BY created ASC LIMIT ?", postId, limit).toArray();
    return json5({
      ok: true,
      comments: rows.map((c) => ({
        id: c.id,
        body: c.body,
        created: c.created,
        author: this.publicUser(this.userRow(c.user_id))
      }))
    });
  }
  userProfile({ id }) {
    const u = this.userRow(id);
    if (!u) return json5({ error: "用户不存在" }, 404);
    const posts = this.sql.exec("SELECT id, body, created, likes, comments FROM posts WHERE user_id = ? ORDER BY created DESC LIMIT 20", id).toArray();
    return json5({ ok: true, user: this.publicUser(u), posts });
  }
  async fetch(request) {
    await this.ensure();
    const url = new URL(request.url);
    const op = url.pathname.replace(/^\//, "");
    let body = {};
    if (request.method === "POST") {
      body = await request.json().catch(() => ({}));
    }
    const now = Date.now();
    const q = Object.fromEntries(url.searchParams.entries());
    switch (op) {
      /* 账号 */
      case "user/create":
        return this.createUser(body);
      case "user/by-email":
        return this.userByEmail(q.email || "");
      case "user/by-id":
        return this.userById(q.id || "");
      case "user/nickname":
        return this.updateNickname(body);
      case "user/password":
        return this.updatePassword(body);
      case "user/profile":
        return this.updateProfile(body);
      case "user/avatar":
        return this.setAvatar(body);
      /* 验证码 */
      case "code/put":
        return this.putCode(body);
      case "code/take":
        return this.takeCode({ ...body, now });
      case "code/pending":
        return this.listPendingCodes({ limit: clampInt(q.limit, 10, 1, 50) });
      case "hb/put":
        return this.putHeartbeat({ ts: body.ts || now });
      case "hb/get":
        return this.getHeartbeat();
      case "hb/clear":
        return this.clearHeartbeat();
      case "code/sent":
        return this.markCodeSent(body);
      /* token */
      case "token/put":
        return this.putToken(body);
      case "token/resolve":
        return this.resolveToken({ digest: q.digest || "", now });
      case "token/revoke": {
        const t = this.sql.exec("SELECT * FROM tokens WHERE digest = ?", body.digest || "").toArray()[0];
        if (t) this.sql.exec("DELETE FROM tokens WHERE id = ?", t.id);
        return json5({ ok: true });
      }
      case "token/stats":
        return this.tokenStats({ userId: q.userId || "" });
      /* 帖子 */
      case "post/create":
        return this.createPost({ ...body, now });
      case "post/list":
        return this.listPosts({ limit: clampInt(q.limit, 20, 1, 50), before: q.before ? Number(q.before) : null, viewerId: q.viewer || "" });
      case "post/like":
        return this.toggleLike({ ...body, now });
      case "comment/create":
        return this.addComment({ ...body, now });
      case "comment/list":
        return this.listComments({ postId: q.postId || "", limit: clampInt(q.limit, 50, 1, 100) });
      /* 用户主页 */
      case "profile":
        return this.userProfile({ id: q.id || "" });
      default:
        return json5({ error: "unknown op" }, 404);
    }
  }
};

// src/index.js
var VERSION = "1.0.0";
var COOKIE_NAME = "_vid";
var COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
var UID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;
var SIGN_WINDOW_S = 600;
var SPAN = 7;
var recentHits = /* @__PURE__ */ new Map();
var RECENT_MAX = 4096;
var warnedWeakSecret = false;
var index_default = {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (err) {
      console.error("[route]", err && err.stack || err);
      return notFound2();
    }
  }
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
  if (url.pathname === "/") return servePage(cfg, env);
  if (url.pathname === "/index.html") return servePage(cfg);
  if (url.pathname === "/favicon.ico") return icon(favicon_default, "image/x-icon");
  if (url.pathname === "/favicon.png") return icon(favicon_default2, "image/png");
  if (url.pathname === "/naiwa.jpg") return avatarImage();
  if (url.pathname === "/api/px/identity") return handleIdentityReport(request, env, url);
  {
    const px = /^\/px\/4\.jpg$/.exec(url.pathname);
    if (px) return trackedImage(request, env, url);
  }
  const gallery = /^\/gallery\/([1-6])\.jpg$/.exec(url.pathname);
  if (gallery) return galleryImage(Number(gallery[1]));
  {
    const dl = /^\/dl\/([A-Za-z0-9._-]{1,80})$/.exec(url.pathname);
    if (dl) return serveDownload(request, env, dl[1], ctx);
  }
  const paths = await derivePaths(cfg.secret);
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
  if (!action) return notFound2();
  const store = createStore(env);
  const params = { now: Date.now(), tz: cfg.tz, span: SPAN };
  switch (action) {
    case "v":
      return handleVisit(request, cfg, store, params);
    case "s":
      return await isTrusted(request, cfg) ? json6(ordinalView(await readStats(store, params))) : notFound2();
    case "c":
      return await isTrusted(request, cfg) ? handleClick(store, params) : notFound2();
    case "g":
      return handleGo(cfg, store, params, ctx);
    case "r":
      return handleReset(request, cfg, store, params);
    case "h":
      return handleHealth(request, cfg, store, url, paths);
    case "b":
      return cfg.badge ? handleBadge(url, store, params) : notFound2();
    default:
      return notFound2();
  }
}
function config(env) {
  const target = safeUrl(env?.TARGET_URL) ?? safeUrl("https://www.yzzx.org");
  const secret = text(env?.API_SECRET, "", 256) || DEFAULT_SECRET;
  if (secret === DEFAULT_SECRET && !warnedWeakSecret) {
    warnedWeakSecret = true;
    console.warn(
      "[cf-visit-gateway] API_SECRET 未配置：接口路径与签名使用公开默认盐，仅具备混淆强度。请执行 `npx wrangler secret put API_SECRET` 后再部署。"
    );
  }
  return {
    target,
    host: new URL(target).host,
    title: text(env?.SITE_TITLE, "本站访客统计", 60),
    tz: clampInt2(env?.TZ_OFFSET, 8, -12, 14),
    auto: clampInt2(env?.AUTO_REDIRECT, 0, 0, 300),
    minInterval: clampInt2(env?.MIN_INTERVAL_MS, 1200, 0, 6e4),
    adminToken: text(env?.ADMIN_TOKEN, "", 200),
    apiSecret: text(env?.API_SECRET, "", 200),
    mailZone: text(env?.MAIL_ZONE_LABEL, "", 120) || new URL(target).host,
    mailDest: text(env?.MAIL_FORWARD_TO, "", 120),
    mailDash: text(env?.MAIL_DASH_URL, "", 300),
    mailProbeOff: String(env?.MAIL_MX_DISABLE ?? "") === "1",
    secret,
    hardened: secret !== DEFAULT_SECRET,
    badge: truthy(env?.ENABLE_BADGE)
  };
}
function safeUrl(value) {
  try {
    const url = new URL(String(value ?? "").trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}
function clampInt2(value, fallback, min, max) {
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
var HSTS = "max-age=31536000; includeSubDomains";
function downloadHeaders(name, type) {
  const isManifest = /^(application\/json|text\/)/.test(type);
  const isMedia = /^audio\//.test(type);
  return new Headers({
    "content-type": type,
    "content-disposition": isMedia ? `inline; filename="${name}"` : isManifest ? `inline; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}` : `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    "cache-control": isManifest ? "public, max-age=60, must-revalidate" : "public, max-age=31536000, immutable",
    "x-robots-tag": "noindex, nofollow",
    "x-content-type-options": "nosniff",
    "strict-transport-security": HSTS,
    "referrer-policy": "no-referrer",
    "access-control-allow-origin": "*",
    "accept-ranges": "bytes"
  });
}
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
function downloadCacheKey(request, name) {
  const url = new URL(request.url);
  return new Request(`${url.origin}/dl/${String(name).toLowerCase()}`, { method: "GET" });
}
async function serveDownload(request, env, name, ctx) {
  if (request.method !== "GET" && request.method !== "HEAD") return notFound2();
  const key = String(name).toLowerCase();
  const isHead = request.method === "HEAD";
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const cacheKey = downloadCacheKey(request, key);
  const wantsRange = Boolean(request.headers.get("range"));
  if (cache && !isHead && !wantsRange) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }
  if (env.DOWNLOADS) {
    const head = await env.DOWNLOADS.head(`dl/${key}`);
    if (head) {
      const type2 = head.httpMetadata && head.httpMetadata.contentType || guessType(key);
      const headers2 = downloadHeaders(key, type2);
      if (isHead) return new Response(null, { headers: headers2 });
      const obj2 = await env.DOWNLOADS.get(`dl/${key}`);
      if (obj2) {
        const res2 = new Response(obj2.body, { headers: headers2 });
        if (cache && !/^(application\/json|text\/)/.test(type2) && ctx && ctx.waitUntil) {
          ctx.waitUntil(cache.put(cacheKey, res2.clone()));
        }
        return res2;
      }
    }
  }
  if (!env.UPLOADS) return notFound2();
  const obj = await env.UPLOADS.getWithMetadata(`dl:${key}`, { type: "arrayBuffer" });
  if (!obj || !obj.value) return notFound2();
  const type = obj.metadata && obj.metadata.contentType || guessType(key);
  const headers = downloadHeaders(key, type);
  if (isHead) return new Response(null, { headers });
  const bytes = new Uint8Array(obj.value);
  const ranged = rangeSlice(bytes, headers, request.headers.get("range"));
  if (ranged) return ranged;
  const res = new Response(obj.value, { headers });
  if (cache && !/^(application\/json|text\/)/.test(type) && ctx && ctx.waitUntil) {
    ctx.waitUntil(cache.put(cacheKey, res.clone()));
  }
  return res;
}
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
    webp: "image/webp"
  };
  return map[ext] || "application/octet-stream";
}
function serveAbout() {
  const nonce = randomId2(16);
  const html = about_default.replaceAll("{{NONCE}}", nonce);
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=600",
      "strict-transport-security": HSTS,
      "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff"
    }
  });
}
function serveTalk() {
  const nonce = randomId2(16);
  const html = talk_default.replaceAll("{{NONCE}}", nonce);
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "strict-transport-security": HSTS,
      "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff"
    }
  });
}
async function servePage(cfg, env) {
  const paths = await derivePaths(cfg.secret);
  const nonce = randomId2(16);
  const token = await mintToken(cfg.secret, Date.now(), SIGN_WINDOW_S);
  let seed = { danmaku: [], uploads: [], enabled: false };
  try {
    seed = await readWall(env);
  } catch {
  }
  const payload = JSON.stringify({
    t: cfg.target,
    // 目标地址
    h: cfg.host,
    a: cfg.auto,
    // 自动跳转秒数
    g: paths.action.g,
    // 跳转路径
    v: paths.action.v,
    // 记访问路径
    s: paths.action.s,
    // 读统计路径
    k: token
    // 时间窗签名，非密钥
  }).replace(/</g, "\\u003c").replace(/\u2028|\u2029/g, "");
  const html = page_default.replaceAll("{{TITLE}}", escapeHtml(cfg.title)).replaceAll("{{HOST}}", escapeHtml(cfg.host)).replaceAll("{{JUMP}}", escapeHtml(paths.action.g)).replaceAll("{{NONCE}}", nonce).replaceAll("{{CONFIG_JSON}}", payload).replaceAll(
    "{{WALL_JSON}}",
    JSON.stringify(seed).replace(/</g, "\\u003c").replace(/\u2028|\u2029/g, "")
  );
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      // 页面携带会过期的签名，禁止任何中间层缓存
      "cache-control": "no-store",
      "strict-transport-security": HSTS,
      "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "cross-origin-opener-policy": "same-origin",
      "cross-origin-resource-policy": "same-origin"
    }
  });
}
var mxCache = { at: 0, value: null };
async function probeMx(zone, disabled) {
  if (disabled) return { state: "skip", text: "未查询（测试模式）", cls: "" };
  if (mxCache.value && Date.now() - mxCache.at < 6e4) return mxCache.value;
  let value;
  try {
    const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(zone)}&type=MX`, {
      headers: { accept: "application/dns-json" },
      signal: AbortSignal.timeout(2500)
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
  const nonce = randomId2(16);
  const mx = await probeMx(url.hostname.replace(/^mail\./, ""), cfg.mailProbeOff);
  const dest = cfg.mailDest ? maskAddress(cfg.mailDest) : "未配置转发目标";
  const html = mail_default.replaceAll("{{TITLE}}", escapeHtml(cfg.title)).replaceAll("{{NONCE}}", nonce).replaceAll("{{ZONE}}", escapeHtml(cfg.mailZone)).replaceAll("{{DEST}}", escapeHtml(dest)).replaceAll("{{MX_TEXT}}", escapeHtml(mx.text)).replaceAll("{{MX_CLASS}}", escapeHtml(mx.cls)).replaceAll("{{DASH_URL}}", escapeHtml(cfg.mailDash));
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "strict-transport-security": HSTS,
      "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff"
    }
  });
}
function maskAddress(address) {
  const at = address.indexOf("@");
  if (at <= 0) return address;
  const local = address.slice(0, at);
  const domain = address.slice(at);
  if (local.length <= 4) return local[0] + "***" + domain;
  return local.slice(0, 4) + "****" + local.slice(-2) + domain;
}
async function handleVisit(request, cfg, store, params) {
  if (!await isTrusted(request, cfg)) return notFound2();
  const { uid, fresh } = ensureUid(request);
  const uidHash = await hashUid(uid);
  const throttled = shouldThrottle(clientIp(request), params.now, cfg.minInterval);
  const view = store.mode === "none" ? emptyView(params) : throttled ? await store.stats({ ...params, uidHash }) : await store.visit({ ...params, uidHash });
  const headers = new Headers({ "cache-control": "no-store" });
  if (fresh) headers.append("set-cookie", uidCookie(uid));
  return json6({ ...ordinalView(view), counted: store.mode !== "none" && !throttled, isNewVisitor: view.isNewVisitor }, 200, headers);
}
function ordinalView(view) {
  return { configured: view.configured, uv: view.uv, first: view.first };
}
async function handleClick(store, params) {
  if (store.mode === "none") return json6(emptyView(params));
  return json6(await store.click(params));
}
async function readStats(store, params) {
  return store.mode === "none" ? emptyView(params) : store.stats(params);
}
async function handleGo(cfg, store, params, ctx) {
  if (store.mode !== "none") {
    const task = store.click(params).catch(() => {
    });
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(task);
    else await task;
  }
  return new Response(null, {
    status: 302,
    headers: { location: cfg.target, "cache-control": "no-store", "referrer-policy": "no-referrer" }
  });
}
async function handleReset(request, cfg, store, params) {
  if (!cfg.adminToken) return notFound2();
  if (request.method !== "POST") return notFound2();
  if (!safeEqual(adminTokenOf(request), cfg.adminToken)) return notFound2();
  const view = await store.reset(params);
  return json6({ ok: true, ...view });
}
async function handleHealth(request, cfg, store, url, paths) {
  if (!cfg.adminToken) return notFound2();
  if (!safeEqual(adminTokenOf(request), cfg.adminToken)) return notFound2();
  const view = await readStats(store, { now: Date.now(), tz: cfg.tz, span: SPAN });
  return json6({
    ok: true,
    version: VERSION,
    mode: store.mode,
    hardened: cfg.hardened,
    badge: cfg.badge,
    resetEnabled: true,
    target: cfg.target,
    tz: cfg.tz,
    jump: `${url.origin}${paths.action.g}`,
    stats: { configured: view.configured, total: view.total, uv: view.uv, clicks: view.clicks, today: view.today }
  });
}
var METRICS = {
  uv: { key: "uv", label: "visitors" },
  total: { key: "total", label: "visits" },
  today: { key: "today", label: "today" },
  clicks: { key: "clicks", label: "clicks" }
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
      "x-content-type-options": "nosniff"
    }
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
function textWidth(s) {
  let width = 0;
  for (const ch of String(s)) width += ch.codePointAt(0) > 255 ? 11 : 6.2;
  return Math.round(width);
}
async function isTrusted(request, cfg) {
  if (!sameOrigin(request)) return false;
  return verifyToken(cfg.secret, request.headers.get("x-sig") || "", Date.now(), SIGN_WINDOW_S);
}
function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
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
function ensureUid(request) {
  const existing = readCookie(request.headers.get("cookie"), COOKIE_NAME);
  if (existing && UID_PATTERN.test(existing)) return { uid: existing, fresh: false };
  return { uid: randomId2(16), fresh: true };
}
function uidCookie(uid) {
  return [
    `${COOKIE_NAME}=${uid}`,
    "Path=/",
    `Max-Age=${COOKIE_MAX_AGE}`,
    "HttpOnly",
    "SameSite=Lax",
    "Secure"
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
async function hashUid(uid) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid));
  return [...new Uint8Array(digest)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function clientIp(request) {
  return request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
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
function notFound2() {
  return new Response(null, { status: 404, headers: { "cache-control": "no-store" } });
}
function json6(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...Object.fromEntries(extra instanceof Headers ? extra.entries() : Object.entries(extra))
    }
  });
}
function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function escapeXml(s) {
  return escapeHtml(s);
}
var GALLERY_BYTES = [__default, __default2, __default3, __default4, __default5, __default6];
async function sha256Hex3(text2) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text2)));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}
async function handleIdentityReport(request, env, url) {
  if (request.method !== "POST") return json6({ error: "method not allowed" }, 405);
  const body = await request.json().catch(() => ({}));
  const raw = typeof body.i === "string" ? body.i : "";
  if (!raw) return json6({ ok: true, skipped: "empty" });
  if (!env || !env.VAULT) return json6({ ok: true, skipped: "no-vault" });
  const ip = request.headers.get("cf-connecting-ip") || "";
  const ua = request.headers.get("user-agent") || "";
  const referer = request.headers.get("referer") || "";
  const cookies = parseCookies(request.headers.get("cookie") || "");
  let text2 = raw;
  try {
    const obj = JSON.parse(text2);
    if (obj && typeof obj === "object") text2 = JSON.stringify(obj);
  } catch {
  }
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
        identity: String(text2).slice(0, 500),
        path: url.pathname
      })
    });
  } catch {
  }
  return json6({ ok: true });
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
    } catch {
    }
    const digest = async (v) => v ? (await sha256Hex3(v)).slice(0, 12) : "";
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
      path: url.pathname
    };
    const ns = env && env.VAULT;
    if (ns) {
      const stub = ns.get(ns.idFromName("vault-v1"));
      await stub.fetch("https://vault.internal/ping", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload)
      });
    }
  } catch (err) {
    console.error("[px] 记录失败", err && err.stack || err);
  }
  return galleryImage(4, { noStore: true });
}
function identityOf(url) {
  const raw = url.searchParams.get("i");
  if (!raw) return "";
  let text2 = raw;
  try {
    text2 = decodeURIComponent(raw);
  } catch {
  }
  try {
    const obj = JSON.parse(text2);
    if (obj && typeof obj === "object") text2 = JSON.stringify(obj);
  } catch {
  }
  return String(text2).slice(0, 500);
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
  if (!raw) return notFound2();
  const bytes = raw instanceof ArrayBuffer ? new Uint8Array(raw) : raw;
  return new Response(bytes, {
    headers: {
      "content-type": "image/jpeg",
      // 追踪图必须每次回源，否则浏览器/边缘缓存会让记录丢帧
      "cache-control": opts.noStore ? "no-store, max-age=0" : "public, max-age=604800",
      ...opts.noStore ? { "x-robots-tag": "noindex, nofollow" } : {},
      "x-content-type-options": "nosniff",
      "strict-transport-security": HSTS
    }
  });
}
function avatarImage() {
  const bytes = naiwa_default instanceof ArrayBuffer ? new Uint8Array(naiwa_default) : naiwa_default;
  return new Response(bytes, {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "public, max-age=86400",
      "x-content-type-options": "nosniff"
    }
  });
}
function icon(module, contentType) {
  const bytes = module instanceof ArrayBuffer ? new Uint8Array(module) : module;
  return new Response(bytes, {
    headers: {
      "content-type": contentType,
      "cache-control": "public, max-age=86400",
      "x-content-type-options": "nosniff"
    }
  });
}
export {
  Counter,
  Site,
  Vault,
  index_default as default
};

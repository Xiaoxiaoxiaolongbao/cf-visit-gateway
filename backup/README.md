# 备份

## map3d-2026-12-01.html

扬州中学三维体块图的完整单页（原路由 `/3dmap`），2026-12-01 从站点下线，原样保存在此。

恢复方式：

1. 复制回 `src/map3d.html`
2. `src/index.js` 重新加 `import MAP3D from "./map3d.html";`
3. 路由表加回 `if (url.pathname === "/3dmap") return serveMap3d();` 与对应的 `serveMap3d()` 函数
4. 首页需要入口时，加一条 `<a class="gallery-entry" href="/3dmap">`

该文件不参与打包（未被 import），不影响 Worker 体积。

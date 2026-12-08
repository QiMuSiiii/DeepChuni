# v252 更新日志 · 香港常驻 Chromium 独立渲染体系、Scheme A 零 R2 密钥资源同步、全自动 CI/CD 闭环与 5 项 Worker 请求链路优化

- **版本**：`v252`（基线 `v251` / `dd5dcda`，无 D1 迁移）
- **日期**：2026-12-09

## 1. 同仓独立 Chromium 渲染内核与统一注册中心（Phase 1 + Phase 2）

- **唯一图片类型注册中心**（`src/render-registry.js`）：统一管理全部 13 种出图类型与 11+1 主题、权限、超时预算、缓存依赖（绑定 `renderRevision` + 数据版本）与隐私分级。
- **精简渲染壳与自动 `renderRevision`**（`src/render-shell.html`、`src/render-fonts.css`、`src/render-runtime-shim.js`、`scripts/compose.mjs`）：复用原有 Canvas 2D 绘图源码构建 `dist/render/app/`（`741 KB` 原始 / `232.8 KB` 压缩）与 `dist/render/static-assets/`（`13.5 MB`），按实际产物自动计算 `renderRevision`（与 `protocolVersion` 严格解耦）。
- **常驻 Chromium 渲染服务与 12 Mbps 分层 Docker 镜像**（`services/render-node/`）：单常驻 Chromium（`chromium-headless-shell`，`CHROMIUM_SANDBOX=1` 非 root `10001` 加固实测通过）、有界队列（`12`）、统一超时与客户端断开取消传播、双快照增量热同步（`current` + `previous`）、512 MiB 磁盘 LRU 缓存与优雅排空（`/internal/drain`）。香港 2C/4GB 实测整包压缩 `397.84 MiB`，普通模板修改增量仅 **`232.8 KB`**（12/13 层复用）。

## 2. Worker 远端渲染客户端、Scheme A 零 R2 密钥代理与自动化 CI/CD（Phase 3）

- **远端渲染与零 R2 密钥同步**（`src/render-client.js`、`src/qqbot149.js`、`src/server.js`、`services/render-node/asset-sync.mjs`、`ops/hk-renderer/updater.py`）：
  - 当生产 Worker 配置 `RENDER_SERVICE_URL` 后自动直切香港常驻 Chromium（不回退 Cloudflare Browser Rendering）；
  - 新增 HMAC 鉴权的白名单内部端点 `/api/internal/render-assets/{manifest,dataset/:id,fitted}` 与 `/api/internal/render-releases/{desired,stable}`，香港宿主机与 GitHub Actions 均无需持有任何 R2 密钥，物理隔离 `social100/*` 与 `qqbot/*`。
- **全自动 CI/CD 闭环**（`.github/workflows/ci.yml`、`.github/workflows/deploy-prod.yml`、`scripts/release-manifest.mjs`、`scripts/deploy-renderer-coord.mjs`）：
  - PR 阶段自动跑全量纯 Node 单测 + 真实 Chromium 13 类/12 主题兼容、确定性像素级视觉对比（8/8 样本 MAE=0）、Worker 端到端与历史渲染测试；
  - `deploy-prod.yml` 按 `renderRevision` 自动判定是否重建并推送不可变 GHCR 镜像摘要、签发清单、按 12 Mbps 自适应超时等待 HK `/readyz` 就绪门禁、冒烟失败自动双端回滚。

## 3. 5 项独立 Worker 请求链路性能优化

1. **按需数据初始化**（`src/server.js`）：静态脚本/样式/主题图/图片下载路由跳过 `ensureLiveFittedConstants188` 与 `ensureLiveCatalogData223`（0 R2 检查）。
2. **消除单次请求内 D1 重复查询**（`src/qqbot149.js`、`src/qqbot132.js`）：请求级 `reqMemo` 合并缓存键、渲染数据构建与绑定查询（单次 B50 仅查 1 次 `sources LEFT JOIN users`）。
3. **落雪别名接口与热路径解耦**（`src/qqbot132.js`）：热路径 0ms 读内置/缓存别名，远端拉取改为后台异步刷新。
4. **轻量近 3 代历史定数索引**（`src/constant-history143-server.js`）：`cg` 查歌卡仅解压 `24000/24500/25000` 3 份快照而非全 22 代。
5. **公共图片 Edge Cache 与个人隐私分级**（`src/server.js`、`src/qqbot149.js`）：公共图接入 `caches.default` 长缓存，个人图加 `usr-` 前缀强制 `Cache-Control: private, max-age=300` 不进公共缓存。

## 4. 验证与文档

- 新增测试：`tests/render-service.mjs`、`tests/render-compat.mjs`、`tests/render-visual.mjs`、`tests/render-worker-e2e.mjs`、`tests/render-release-manifest.mjs`、`tests/render-perf-optimizations.mjs`；修复 `tests/qqbot149-render-browser.mjs` 过期断言。
- 新增运维规范：`docs/RENDERER_OPERATIONS.md`，同步更新 `AGENTS.md`。

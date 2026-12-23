# DeepChuni 独立 Chromium 渲染服务开发与运维规范

本文档为 DeepChuni 独立渲染引擎（`services/render-node/`）的单一权威工程与运维参考（SSOT）。

## 1. 同仓共享绘图源码与类型注册规则

1. **禁止维护第二套绘图模板**：全部 13 种图片类型与 11+1 套主题均复用 `src/board-art.js`、`src/share-export.js`、`src/level-export99.js`、`src/profile-card-art.js`、`src/qqbot-render150.js` 的 Canvas 2D 引擎。
2. **唯一类型注册表**：`src/render-registry.js` 是图片类型、主题、权限、超时预算、隐私分级及缓存依赖的唯一定义源。
3. **新增图片类型必须同时完成**：
   - 在 `src/render-registry.js` 的 `RENDER_IMAGE_REGISTRY` 注册（含 `requiresSource`、`isLongImage`、`cacheClass`、`privacy`、`retentionHours`、`defaultTimeoutMs`、`cacheDeps`）；
   - 在 `src/qqbot-render150.js` 添加对应 Canvas 绘制分发；
   - 在 `tests/render-compat.mjs` 补齐兼容用例，并在 `tests/render-visual.mjs` 补齐固定随机种子与固定时间的视觉基线对比。
4. **禁止重新引入 Cloudflare Browser Rendering**：生产渲染使用香港常驻 Chromium，严禁将 `env.BROWSER` 或 `@cloudflare/puppeteer` 重新引入生产渲染链路或故障回退路径。

## 2. 版本体系与协议兼容

| 字段 | 计算来源 | 职责边界 |
| --- | --- | --- |
| `renderRevision` | `scripts/compose.mjs` 对 `dist/render/app/*`、`dist/render/static-assets` 清单与 `services/render-node/*` 自动计算 SHA-256 前 16 位 | 决定是否需要重建镜像与更新缓存键；**不得阻断**同 `protocolVersion` 的旧 Worker 请求 |
| `protocolVersion` | `src/render-registry.js` (`RENDER_PROTOCOL_VERSION`) | 控制通信契约兼容性；不兼容变更必须两步平滑升级（渲染器先双协议兼容 → Worker 切换 → 下线旧协议） |
| `assetRevision` / `fittedRevision` | R2 `catalog-data/manifest.json` 与 `statistics/fitted-constants/latest.json.gz` | 独立于镜像与代码；渲染器保留 `current` + `previous` 两份快照容忍 Worker isolate 短暂版本差 |

- **缓存键绑定**：任何持久化缓存键必须同时绑定 `renderRevision` 与该图片类型声明的全部数据依赖（由 `buildRenderCacheRevToken` 统一生成）。

## 3. 12 Mbps 低带宽分层与发布契约

1. **Docker 5 层从低频到高频排序**（`services/render-node/Dockerfile`，基于 `node:22.14.0-bookworm-slim` + 仅安装 `chromium-headless-shell`，实测整包压缩 `397.8 MiB`、解压 `1.4 GB`）：
   - Layer 1：`fontconfig` + `fonts-noto-cjk`（含 Sans/Serif CJK JP/SC）+ `fonts-noto-color-emoji` + `fonts-symbola` + 非 root 用户 `10001`（约 94 MB 压缩）；
   - Layer 2：固定 `playwright-core@1.62.1` + 仅 `chromium-headless-shell`（约 231 MB 压缩，零 Firefox/WebKit 冗余）；
   - Layer 3：`dist/render/static-assets/`（主题底图、官字、评级/点灯图标，约 13.7 MB 压缩）；
   - Layer 4：`services/render-node/*.mjs` 与 `src/render-registry.js`（约 22 KB 压缩）；
   - Layer 5（最顶层）：`dist/render/app/`（`render-bundle.js` + `render-shell.html` + `render-fonts.css`，实测仅 **232.8 KB 压缩**）。
   - 普通模板/绘图代码改动仅失效 Layer 5（12/13 层 100% 复用），增量下载仅 **~233 KB**（12 Mbps 下 < 0.3 秒）。
2. **非对称 Ed25519 签名发布清单与自适应超时**（`scripts/release-manifest.mjs`）：
   - **严格最小权限分离**：Ed25519 私钥（`RENDER_MANIFEST_PRIVATE_KEY`）仅存 GitHub Actions；发布写令牌（`RENDER_CI_PUBLISH_TOKEN`）仅存 GitHub Actions 与 Worker；香港宿主机与 Worker 仅持 **Ed25519 公钥（`RENDER_MANIFEST_PUBLIC_KEY`）** 只读验签，香港宿主机绝不持有清单写权限或私钥；
   - 仅接受 Ed25519 验签通过且镜像引用为 `ghcr.io/qimusiiii/deepchuni-renderer@sha256:<64-hex>` 的不可变发布，严禁使用 `:latest`；
   - 按变更层类别动态估算 12 Mbps（按 6 Mbps 保守占用预算）发布超时：模板增量 `180s`、静态资源 `~180s`、完整基础镜像 `~650s`（上限 `1800s`）。
3. **香港单容器切换与回滚**（`ops/hk-renderer/updater.py`，零外部依赖 Python 3.12+，无需宿主机安装 Node.js）：
   - 先拉取新镜像（旧容器持续服务不断图）→ `POST /internal/drain` 排空在途任务 → 停止旧容器 → 启动新容器 → `/readyz` + 合成出图自检 → 失败立即用 `previous` digest 拉回旧容器；
   - **严禁执行宿主机全局 `docker system prune` / `docker image prune` / `docker buildx prune`**，仅精确删除本服务记录且不属于 `current`/`previous` 的历史镜像。

## 4. 安全边界与凭据最小权限

- **R2 凭据与存储隔离（重要核验结论）**：
  - Cloudflare R2 S3 API Token 仅支持 **Bucket 级**授权，不支持单桶内按前缀隔离；现有 `SOCIAL_IMAGES` 桶同时存放公共曲库/素材与用户私密上传图（`social100/*`）及个人成绩图（`qqbot/*`）。
  - **禁止向香港渲染容器授予 `SOCIAL_IMAGES` 全桶读取凭据**。生产接入二选一：
    1. **推荐（零 R2 凭据方案）**：由 Cloudflare Worker 提供严格白名单 + HMAC 鉴权的只读数据接口（仅限 `catalog-data/*`、`statistics/fitted-constants/latest.json.gz`、`releases/renderer/desired.json` 与既有公开素材路由），香港宿主机不持有任何 R2 密钥；
    2. **备选（独立公有资源桶）**：新建仅存放公共曲库/拟合定数/发布清单的独立 R2 桶（如 `deepchuni-render-public`），向香港渲染器仅授予该独立桶只读 Token、向 CI 授予该桶写入 Token，与 `SOCIAL_IMAGES` 物理隔离。
- **容器与网络隔离**：
  - 通过 Cloudflare Tunnel 出站接入，零公网入站端口；外层 Cloudflare Access Service Token + 应用层 HMAC-SHA256（支持双密钥平滑轮换）+ `±60s` 时间窗 + Nonce 防重放；
  - 容器非 root（`10001:10001`）、`--read-only`、`--cap-drop=ALL`、`--security-opt no-new-privileges:true`、不挂载 Docker Socket、独立隔离网段（禁止访问宿主机 NapCat/NoneBot 与其他本地端口）；
  - 已在香港 Ubuntu 24.04（`6.8.0-49-generic` + Docker `29.9.2` cgroup v2）实测验证：**`CHROMIUM_SANDBOX=1` 在上述全套加固参数下可直接启动并稳定渲染，无需关闭沙箱**。
- **个人图片隐私与删除语义**：
  - 个人成绩与 `profileCard` 仅随请求传入内存并在 `finally` 清空，绝不落盘或写入日志；
  - 公共图（`constants`/`help`/`version-songs`/`song`无账号/`song-chart`）允许长期 R2 + Edge Cache；个人图（`b50`/`combo`/`level`/`op`/`category`/`version-trophy`）使用不可枚举 256-bit 指纹键、`Cache-Control: private, max-age=300` 且 24 小时后由 Cron 硬删除。

## 5. 本地验证命令

```bash
npm run build:cloudflare && npm run package:selfhost
node scripts/verify-release.mjs && npm run dx:doctor
node tests/render-release-manifest.mjs
node tests/render-service.mjs
node tests/render-compat.mjs
node tests/render-visual.mjs
node tests/qqbot149-render-browser.mjs
```

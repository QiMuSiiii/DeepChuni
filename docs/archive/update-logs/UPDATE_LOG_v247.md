# DeepChuni v247 更新日志（修复 Cloudflare 拆包生产环境企鹅字典为空、补齐国服 6 部位中文标题与 avatarCustomise 抓取路由）

日期：2026-12-08  
基线：`v246`（`1132c2c`）  
生产 Worker：`7b400ca5-12a6-449c-a664-b7d5a23b721d`（回滚 v246 `797305cd-2248-404d-a53e-d2b9df7fbc51`）  
腾讯云直连代理：`129.204.76.64`（`proxy.deepchuni.xyz:8080`）已现场编译重启生效  
三端 SHA-256：`d1e0d22ff96e45a29dea748e4b980569efefa4ee1c771667b74b396d0a21cc1f`  
D1 迁移：无

## 核心修复

1. **修复 Cloudflare 生产拆包后企鹅字典为空导致 0 匹配**（`src/direct-sync224.js`）
   - **根因**：`buildPenguinWardrobeLookup245()` 此前误调不存在的 `getR2RuntimeJson223`，回退分支 `ASSETS['penguin-wardrobe244'].b64` 又在 `prepare-cloudflare.mjs` 拆包时被移出为静态 `assetKey`（`/_bundled/<sha256>`），导致 Cloudflare 生产环境企鹅字典恒为空（`byId.size = 0`），无论是装扮名还是 8×8 视觉指纹均 0 命中。
   - **修复**：新增 `ensurePenguinWardrobeLookup245(env, request)` 在 `/api/direct-sync/push` 入口异步加载 823 件企鹅装扮及 8×8 视觉指纹，严格按 **R2 运行时缓存（修正为 `getR2RuntimeAsset223`）→ Cloudflare `env.ASSETS.fetch('/_bundled/<assetKey>')` → R2 `catalog-data/penguin-wardrobe244.json.gz` → 未拆包 `b64`** 四级读取，100% 保证全运行环境可用。

2. **修复云代理与直连脚本抓取企鹅装扮页路径及国服 6 部位中文标题**（`tools/deepchuni-cloud-proxy/{parser.go,scraper.go}`、`tools/deepchuni-sync/collector.js`、`src/features.js`、`src/direct-sync224.js`）
   - 补齐英式拼写 `collection/avatarCustomise/` 路径探测并动态收集 `/mobile/collection/` 页面所有 `avatar`/`customis`/`customiz` 链接；修复兜底循环因首页已有 `Layers` 就提前 `break` 跳过真实装扮页的缺陷（仅在 `Parts > 0` 时跳出）。
   - 三端同步补齐国服 CHUNITHM-NET 6 部位中文标题关键词：**`面孔`（face）、`背部饰物`（back）、`前面饰物`（front）** 以及 6 项官方顺序兜底 `['face','head','wear','item','back','front']`，精准识别 `スキーゴーグル`、`ヘッドホン`、`タキシード`、`金のスタチュウと銀のスタチュウ`、`スノーボード` 等全部装扮。

## 验证结果

- 新增 `tests/v247-cf-split-penguin-sync.mjs` 直接加载 **Cloudflare 拆包产物 `deploy/cloudflare/app.mjs`**（带模拟 `env.ASSETS.fetch('/_bundled/*')`）：
  - 用例 1（国服 6 部位中文 HTML）：100% 命中 `face=4303801, head=2200017, wear=4104202, item=4505002, back=4703802, front=1600001`；
  - 用例 2（纯 8×8 视觉指纹 `parts={}`）：100% 精准命中相同 5 件自定义装扮并返回 `penguinSynced: true`。
- 腾讯云代理 `go test -v ./...` 全绿并已重启生效；`tests/v245-avatar-perf-penguin-sync.mjs`、`dx:doctor`、`verify-release.mjs` 与双域名线上验收全绿（见 `docs/validation/v247/online-check.json`）。

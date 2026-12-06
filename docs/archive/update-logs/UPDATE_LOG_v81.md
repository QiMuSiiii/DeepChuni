# DeepChuni | 深度推分 v81 更新日志

日期：2026-11-13
基线版本：v80（`CHUNI_RECORD_v80_complete.zip`）

## 更新摘要

1. **顶部区域与版本切换栏单行紧凑布局**
   - 修复移动端顶部栏在窄屏下折行的问题：在 `src/interface81.css` 中覆盖 `src/interface76.css` 对 `.head` 的强制换行规则，桌面端（`51px`）与移动端（`45px`）均稳定保持单行通透顶栏，零页面横向溢出。
   - 在 `src/refactor.js` 与 `src/theme-controller.js` 中精简地区和美术选项文案（`国服` / `日服`、`自动` / `X-VERSE-X` / `MATE`），并通过 `src/interface81.css` 的弹性布局比例锁定「曲库 + 定数版本 + 美术」在桌面端与移动端（含 `320px`、`390px`）始终处于同一紧凑横排，不再折成三行。

2. **全站功能区域毛玻璃视觉美化（消除大白板）**
   - 新增 `src/interface81.css` 并合入 `scripts/compose.mjs` 构建管线，覆盖 `upgrade17.css` 与 `evolution.css` 中的不透明纯白实体底板规则。
   - 依据 `X-VERSE-X`（冰蓝晴空紫棱镜）与 `MATE`（暖阳奶油气泡）两套主题分别定制毛玻璃渐变（`backdrop-filter: blur(...) saturate(...)`）、高光描边与柔和阴影，全面美化导航标签栏、曲库查询栏、侧边栏、演示栏、B50 分段控件、谱面卡片、筛选面板、个人工具箱、版本进度、计算器及页脚区域，并兼容外观弹窗 `--panel-strength` 不透明度微调滑块。

3. **B50 均分计算与分类展示修复**
   - 修复 `src/refactor.js` 中 `#viewNote` 在列表渲染后未解除 `hidden` 的问题，确保 B50 状态说明与均分徽标正常显示。
   - 在 B50 榜单统计中按规则分类渲染均分：
     - **Old + New 口径（VERSE / X-VERSE / X-VERSE-X / MATE）**：默认官方 B50 显示 `均分：xx（Old xx + New xx）`；切至仅 `NEW 20` 或 `OLD 30` 时同步展示当前分组均分与完整 B50（Old + New）参考。
     - **旧版 B30 口径（LMN / LMNP）及全曲混合榜单（混合 B30 / 混合 B50）**：直接简洁显示 `均分：xx`，不附加 `Old + New` 拆分。

## 回归与验证

- **全量单元与浏览器集成回归（`node scripts/test.mjs`）**：**60 / 60** 组测试全部通过（含新增 `tests/v81_features.mjs` 验证 `1440×900`、`390×844` 与 `320×844` 单行顶栏、单行「曲库 / 定数版本 / 美术」、毛玻璃样式、以及 B50 官方/LMNP/LMN/混合 B30/混合 B50 均分文案与数值），记录见 `docs/validation/v81/test-results.json`。
- **多端浏览器回归与产物一致性校验**：
  - `tests/interface71-browser.mjs`（7 视口）、`tests/lxns79-browser.mjs`（5 视口）与 `tests/fish77-browser.mjs`（5 视口）全部回归通过。
  - `node scripts/verify-release.mjs` 校验通过：`worker/index.js`、`dist/server/index.js` 与 `deploy/standalone/app.mjs` 字节完全一致（SHA256 `965e39c03b4bfb5d7d6946461d16c67f49a90b1fd1b1ed7e0093557046a73166`）。

## 线上发布与实测验证

- Cloudflare Worker `deepchuni` 已直发布至 `https://deepchuni.xyz`（Version ID：`79b6427d-7e49-4805-9431-d5c56ec71f0c`），保留既有机密环境变量与 D1 绑定。
- 线上只读验收（`docs/validation/v81/production-results.json`）：`/api/build` 返回 `v81`（`appRevision: a87c48cf389a89da`，`interfaceRevision: f13440f8a6e21983`），`/app.js` 哈希与本地构建一致；桌面端（`1440×900`）与移动端（`390×844`，`X-VERSE-X` 与 `MATE`）页面零报错、零横向溢出、顶栏与曲库栏单行呈现、B50 均分展示正确。
- 完整工程包：`releases/CHUNI_RECORD_v81_complete.zip`
- Cloudflare 部署包：`releases/CHUNI_RECORD_v81_cloudflare.zip`
- 校验文件：`releases/SHA256SUMS_v81.txt`

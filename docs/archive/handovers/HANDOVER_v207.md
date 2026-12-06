# DeepChuni v207 交接记录

- **线上版本**：`v207`（2026-12-04）
- **生产 Worker**：`b84a77e3-e43e-4744-8aca-afa38a6315a2`（回滚：`v206` `4737f61a-852d-4530-a453-f4f4c713bf8c`）
- **三端 SHA-256**：`ab591a71d617b4a5d08d45c8c510766ad1fed9c5c7db2e86300ca0548dbd813b`
- **D1 迁移**：无

## 变更文件

- `src/fitted-constants188.json`：还原 74 张因 `site===ext===hyb` 被误折叠为标量而显示 `extOnly: true`（缺失站内）的国服在库谱面（含 `2461:3 《創造》`、`1086:3 祈`、`2241:3 DA'AT`、`2838:3 神鳴` 等）为标准 `[site, ext, hyb]` 三元组。
- `src/theme-xvx203.css`：将 X-VERSE-X 单字母 `X` 水印恢复为与 `MATE` `M` 一致的恢宏比例与位置（`clamp(260px, 35vw, 460px)`、`right: -0.06em`、`top: -0.07em`、`rgba(14, 165, 233, 0.145)`、`text-shadow: none`）。
- `src/refactor-domain.js`、`src/refactor.js`、`src/evolution.js`：为全部演示档案生成对应段位的 WORLD'S END 游玩成绩（国服 52 张 / 日服 71 张，不影响常规 OP 与官方 Rating）。
- `tests/v204-visual-theme-export-fixes.mjs`：新增 `v207` 专项断言，线上核验见 `docs/validation/v207/online-check.json`。

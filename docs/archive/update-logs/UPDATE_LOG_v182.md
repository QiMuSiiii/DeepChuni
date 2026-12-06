# DeepChuni v182 更新日志

日期：2026-12-02

## 核心更新

### 1. `https://deepchuni.qimusi.workers.dev` 提前隔离预览 `2026-12-10` 国服曲库
- **预览地址**：直接访问 **`https://deepchuni.qimusi.workers.dev`** 即可提前体验 12.10 Ver.CN1.40 国服曲库全部效果（顶栏自动显示「12.10 曲库预览」）：
  - 15 首新曲（5 首直玩 + 10 首默认勾选整曲【未解禁】且 `>950,000` 自动解禁）、10 张旧曲 ULTIMA（含解封 `luna blu` ULT `15.3`）、移除《テトリス》（`2823`）并自动归入国服删除曲；
- **主站与数据安全隔离**：主站 `https://deepchuni.xyz` 在 12.10 07:00 前严格维持现行 1,466 首基线零变动；两域名在 Worker 内存、Edge Cache、ETag、IndexedDB 与定数历史均按纪元隔离；全服 OP 排行榜与社区样本始终按真实时间计算，不会因提前预览受到任何影响；到达 12.10 07:00 后两域名自动一致。

### 2. 谱面定数变迁图支持鼠标直接左右拖动 & 滚轮横向滚动
- **变更前**：电脑端查看 14 代定数轨迹需拖拽图表底部很细的滚动条。
- **变更后**（`src/constant-history143.js`、`src/constant-history143.css`）：
  - 直接在图表区域按住鼠标左键左右拖动（`grab` / `grabbing` 手势），也支持鼠标滚轮直接横向滚动；隐藏底部滚动条，界面更干净；打开详情时通过 `requestAnimationFrame` 自动对齐至最新代数（移动端继续保留原生触控滑动）。

### 3. 分数列表 & 定数表导出支持自定义小数定数范围
- **变更前**：导出分数列表与定数表只能按整级/半级（如 `LV 15` / `LV 14+`）导出，无法只导 `15.0–15.2` 这类精确小数区间。
- **变更后**（`src/level-export99.js`、`src/share-export.js`、`src/polish164.css`）：
  - 在「分数列表导出」与「定数表导出」的「乐曲等级」下拉框顶部新增 **「自定义定数范围…」**；
  - 选中后紧邻展示单行紧凑 `[15.0] – [15.2]` 小数定数输入框（支持输入区间如 `15.0–15.2` 或仅填一侧导出单定数如 `14.8`，自动归一化反序并带单图 600 谱安全上限）；
  - 导图标题、文件名、难度多选、仅已游玩、叠加个人成绩、三区服、含删除曲与全 11 套明暗主题完整适配。

### 4. QQ 机器人查询各种达成率新增站内统计（默认合并站内+站外）
- **变更前**：QQ 机器人查询 `sss / sssp / aj / ajc / fc / ssp / ss / sp / s` 仅基于外部 `chunirec` 或 `ChuniSupport`。
- **变更后**（`src/qqbot132.js`）：
  - 接入站内社区样本统计 `communityStats109`（单谱 ≥ 950,000 分有效样本），支持 3 种统计范围：
    - **默认合并站内+站外**（如 `sssp 14.9`、`aj 15`、`sssp 14.9 合并`）：将站内与外部有效样本人数与达标人数池化合并计算达成率，并标注 `站内+chunirec` / `站内+ChuniSupport` 及行内站内样本数；
    - **仅站内**（如 `sssp 14.9 仅站内` / `站内` / `本站` / `sssp14.9站内`）：仅展示 DeepChuni 站内玩家统计；
    - **仅站外**（如 `sssp 14.9 仅站外` / `站外` / `外部` / `sssp 14.9 cs 仅站外`）：仅展示外部数据源统计。

## 验证与部署
- 新增 `tests/v182-preview-drag-constrange-rates.mjs` 专项回归（覆盖 `workers.dev` 与 `deepchuni.xyz` 12.10 隔离预览、QQ 合并/仅站内/仅站外达成率精确计算、自定义小数定数范围 `15.0–15.2` 导图与实机 Chrome 鼠标拖拽定数变迁图），全部通过；
- 全量回归 `v180-scheduled-cn-and-autounlock.mjs`、`v181-sync-reliability-and-instant-theme-browser.mjs`、`qqbot132.mjs`、`v143-level-export-filters.mjs`、`v143-constant-history.mjs`、`verify-release.mjs` 与 `dx-doctor --dry-compose --online` 全部通过；
- 三端一致 SHA-256：`5e0e1fbdf56acde4b7a002eeb1b1cf74a940ec0537bf3576e6b275cbbc75bc54`（无 D1 迁移）；
- 已部署至 Cloudflare 生产 Worker `4c35e523-464f-45cd-9284-2ce7b498b215`（回滚基线 `v181`：`1811301d-f11d-4699-bda2-12c2c1332140`），双域名在线实测隔离生效正常。

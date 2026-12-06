# DeepChuni v216 更新日志

- **发布日期**：2026-12-04
- **线上版本**：`v216`（Cloudflare Worker `01945a86-e52d-4600-8810-7e426af45e3f`，回滚基线 `v215` `397d3782-d51c-422c-ab90-9162bb48bf23`）
- **三端一致性 SHA-256**：`e4d149271028eebd7ed0688ebff33c029f711d6aee9796786c2a5b0d0935dd82`
- **数据库迁移**：无（0 D1 迁移）

## 更新内容

### 1. 全 22 代 CHUNITHM 定数档案补全与缺漏修复
- 参考 `https://github.com/unknnownnn003/chuni-const`（HDD 实测定数档案），通过 `scripts/import-all-constants216.mjs` 完整新增 8 个早期历史版本定数（全部 0 未知）：
  - `ORIGIN (10000)`：126 曲 / 504 谱
  - `CHUNITHM PLUS (10500)`：188 曲 / 752 谱
  - `AIR (11000)`：277 曲 / 1,108 谱
  - `AIR PLUS (11500)`：362 曲 / 1,448 谱
  - `STAR (12000)`：447 曲 / 1,788 谱
  - `AMAZON (13000)`：590 曲 / 2,360 谱
  - `CRYSTAL (14000)`：739 曲 / 2,956 谱
  - `PARADISE (15000)`：832 曲 / 3,328 谱
- 补全并纠偏既有历史版本全部缺漏：
  - `STAR PLUS (12500)`：补齐全部 28 条未知定数 + 修正 4 条推断值（2,080/2,080，未知归 0）
  - `AMAZON PLUS (13500)`：补齐全部 23 条未知定数 + 修正 1 条推断值 + 补入 `#723 GO` 4 谱（2,652/2,652，未知归 0）
  - `NEW (20000)`、`NEW PLUS (20500)`、`LUMINOUS PLUS (22500)`：按 HDD 实测修正 3 处定数误差（`WORLD'S END`、`macrocosmos`、`story` EXP）
  - `LUMINOUS (22000)`：补入 120 首 / 485 张缺失的日服/删曲谱面（并修正 `Makear` EXP `13.9→14.0`），彻底治愈历史轨迹断层
  - `VERSE (23000)`：补入 97 首 / 393 张缺失的日服/删曲谱面
  - `X-VERSE-X (24500)`：补入末期 3 首 / 14 谱（`YOUNITHM`、`Melodiniq`、`Linked Tune`）
  - `X-VERSE (24000)` 与 `MATE (25000)` 保持原状（保留 `v71` `群青シグナル EXP 10.1` 历史参考标记与 `v161/v162` 最新曲目）
- 全 22 版本总计 **81,364 张谱面**，其中 `10000–24500` 全部 21 代实现 **0 未知定数**（全库仅余 `25000` `星界のプレアデス` 绿/黄/红 3 谱待官方实测）。
- 全站定数版本选择器（主页/乐曲成绩、B50 快捷栏、导出弹窗、定数变化对照）统一升级为 `<optgroup>` 三段分组（`国服现行` / `新框世代 NEW–MATE (10代)` / `旧框世代 ORIGIN–PL (12代)`）；QQ 机器人同步支持全部 22 代版本关键词与缓存校验。

### 2. 高效紧凑的 22 代定数变迁 UI（告别冗长横条）
- 重构歌曲详情弹窗内「谱面定数变迁」（`src/constant-history143.js` / `src/constant-history143.css`）：
  - **变迁里程碑条（`.ch216-milestones`）**：自动合并连续相同定数版本（如 `ORI–STAR+ 10.0 → AMZ–AMZ+ 10.5 +0.5 → CRYS–PL 10.7 +0.2 ⟫ NEW–MATE 10.7`），一眼读完全 22 代历程。
  - **三态一体化分段切换器（`.ch216-tabs`）**：
    - `新框 NEW–MATE (10代)`：独立 Y 轴清晰展现细微 ±0.1 变动，桌面端零横向滚动。
    - `旧框 ORI–PL (12代)`：独立旧框 Lv.1–14 定标 Y 轴，避免 `PL→NEW` 跨代重定标压扁曲线，桌面端零横向滚动。
    - `全22代速查`：非滚动双区紧凑矩阵（桌面端新框 5×2 + 旧框 6×2，手机端 4 列 / 320px 3 列），一次尽览全部 22 版本与升降标差，零横向溢出。
  - 全面适配经典 11 套官方主题（含 `PARADISE LOST` / `STAR` / `ORIGIN` 暗色）及简洁版暗色模式。

### 3. 全站角色库 100% 高清全身立绘覆盖（3,195 / 3,195）
- 通过 `scripts/sync-hdd-fullbody216.py` 将 `avatar-fullbody` 目录内全部 **2,523 张** `1080×1080` HDD 官方全身立绘（2,471 张原仅大头角色含 `mascot-18590` + 52 张原 Wiki 暂代全身立绘）批量无损观感转换为 WebP（`1,013 MB → 269.3 MB`，0 失败），持久化上传至 R2 `public-assets/avatars-full-v216/`。
- `src/avatar-server.js`、`src/server.js`、`src/avatars.js`、`src/app.js` 同步升级：全身立绘（`/theme/:id?v=216`）直出 R2 `avatars-full-v216/` 高清 WebP（含对 `mascot-18590` 优先于旧版内嵌资源），官方 `128×128` 大头头像（`/theme/:id?head=1`）仍严格隔离于 `avatars-head-v2/`，回退路径不污染全身立绘键。

## 验证结果
- 三端构建与 `verify-release.mjs` 通过（SHA-256 `e4d149271028eebd7ed0688ebff33c029f711d6aee9796786c2a5b0d0935dd82`）。
- 回归与专项测试全绿：`tests/v216-all22-constants-and-fullbody.mjs`（含 `1440 / 390 / 320` 多主题 Playwright 实机截图人工目视复检）、`tests/v143-constant-history.mjs`、`tests/v182-preview-drag-constrange-rates.mjs`、`tests/v210-backdrop-lock-and-hdd-avatars.mjs`、`tests/data71.mjs`、`tests/history.mjs`、`tests/legacy-constants119.mjs`、`tests/qqbot132.mjs`。
- 线上双域名（`https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`）核验全绿，详见 `docs/validation/v216/online-check.json`。

## 已知限制
- `MATE (25000)` 仅余 2026-11-26 新曲《星界のプレアデス》绿/黄/红 3 谱等待官方实测，延续诚实留空口径（不猜数）。

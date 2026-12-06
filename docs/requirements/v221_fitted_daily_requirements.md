# v221 拟合定数每日更新 · 需求整理

- 整理日期：2026-12-05
- 当前线上基线：`v220`
- 相关文件：`src/fitted-constants188.json`（v208 表，2,651 条）
- 审计包：`audit/fitted-constants-v221/`（78 个校验文件 / 80 个文件，54.6 MB）

---

## 0. 目标

把现在「一次性生成、构建时打包」的拟合定数，改成「每天用全量数据自动重算」；三套口径（站内 / 站外 / 混合）分别更新，网页与 QQ `cg` 自动使用新值；同时把 R2 动态图片从 7 天清理改成每日清理。

---

## 1. 功能需求

### R1 每日清理 R2 动态图片

- 每天 **04:00（UTC+8）** 执行一次。
- 删除 `qqbot/` 前缀下**超过 24 小时**的动态图片。
- 保留 `public-assets/`、`sdvxin-charts/`、`qqbot-help/` 当前版本、`qqbot-version/` 当前版本。
- 不影响 QQ 聊天里已经发送的图片（腾讯收到后自行转存）。
- 当前实现：`qq199CleanupOldR2Cache(env, now, { retentionMs: 24h, maxDeletes: 1000 })`。

### R2 每日重算拟合定数

- **算法**：使用 **v208 旧模型**，不引入新模型。
- **数据**：每天读取全量站内 D1 数据（`leaderboard_charts107` + `samples.rating_band`），不是只读当天增量。
- **三套输出**：必须分别保留
  - `site`：站内拟合
  - `ext`：站外拟合
  - `hyb`：站内 + 站外混合
- **不得折叠为单值**。当前 v208 对删除曲写 `m[k] = scalar`，导致三套相同、`extOnly: true`；这是要修的问题。
- **站内**：v208 D1 模型（13 维特征、ridge λ=8、锚定谱 n≥25 / n_rb≥15、分档去偏、±0.55、`n/(n+18)`）。
- **站外**：
  - 有外部统计的谱面：chunirec / chunisupport 模型。
  - 删除曲：没有 `n ≥ 20` 的外部样本，使用**最后已知官方定数**兜底。
- **混合**：按站内 / 站外合成；具体权重待定（见第 5 节）。
- **基线**：
  - 用户要求：第二天以前一天的结果为基准递归。
  - 当前实现：固定 `v220` 表为 baseline，每天从 baseline + 最新数据重算。
  - 两者差异见第 5 节，尚未最终定稿。

### R3 `cg` 图片

- `cg` 不需要逐张替换：每次查询都是 Cloudflare Browser Rendering 现场重画。
- 只要拟合表更新，下一次 `cg` 自动使用新值。
- 需要处理的是 `拟合ds` / `拟合fs` 的 R2 整图缓存：表变化时删除 `qqbot-constants/fitted-v209/` 旧图，触发重画。
- 普通 `cg` 图片按内容哈希存 R2，内容变了哈希就变，不会读到旧图。

### R4 审计包

- 把三套算法、所有相关文件、站内 / 站外全部统计复制到独立文件夹。
- 已完成：`audit/fitted-constants-v221/`。
- 包含：
  - v188 三套 IRT 引擎
  - v204 WE、v206 删除曲站外、v208 D1、v209 WE 元数据、v221 每日任务
  - 当前表、v206 表、v188 原始统计、D1 聚合、chunirec / chunisupport 快照
  - 107 张删除曲对照、v206→v208 差异、纯 v188 三套结果（2,277 张）
  - 全文件 SHA-256
- 压缩包：`DeepChuni-fitted-audit-v221.zip`（9.5 MB，80 文件 + 根目录）。

---

## 2. 数据口径

| 术语 | 定义 |
| :--- | :--- |
| 站内 | DeepChuni 站内绑定账号的 D1 样本（约 850 账号） |
| 站外 | chunirec / chunisupport 的外部汇总统计 |
| 混合 | 站内 + 站外按精度加权 |
| 官方 | 游戏内最后已知定数 |
| baseline | 每天重算时的输入表（固定 v220 或前一天结果） |

规则：

- 三套必须同时存在，不能因为 `site === ext === hyb` 就折叠成单值。
- 在库谱：官方定数优先；拟合值只作参考 / 展示。
- 删除曲：没有官方当前定数，`site` 由 D1 模型估计；`ext` 用最后已知官方兜底；`hyb` 合成。
- WE：保持现有 `wo` / `wt` / `wm` 逻辑，不参与常规三套的每日重算。
- 不虚构数据；样本不足时保留旧值，不强行推测。

---

## 3. 运维与安全

- 不破坏官方 QQ 机器人 Webhook：`/api/qq-bot/webhook`、`/api/qq-bot/webhook/<AppID>`。
- 不影响合作方 NapCat 网关：`/api/partner/v1/event`。
- 不把 `.work/`、数据库、`.env`、R2 / Cloudflare / QQ 密钥放进仓库或审计包。
- 每次更新同步 `CHANGELOG.md`、`DEVELOPMENT_PROGRESS.md`、交接文档。
- 验证通过后使用 `npx wrangler deploy --keep-vars` 部署。
- 审计包内的站内统计是聚合计数，不含用户名 / source_id / 成绩明细。

---

## 4. 验收标准

1. 每天 04:00（UTC+8）自动执行，D1 `app_meta221` 的 `rev` 更新。
2. `/fitted-constants.js` 返回最新表，网页与 QQ 都能读到。
3. `cg` 下一次查询显示新拟合值，无需手工替换图片。
4. 三套字段 `[site, ext, hyb]` 都存在；删除曲不再是单值。
5. `拟合ds` / `拟合fs` 旧图被清理或按新 revision 重建。
6. `qqbot/` 下超过 24 小时的图片被删除；`public-assets/` 不受影响。
7. 回归测试通过：`v204-visual-theme-export-fixes`、`v221-fitted-refresh`、`qqbot132`、`verify-release`。
8. 审计包 `CHECKSUMS.sha256` 全部通过。

---

## 5. 已确认 / 待确认

| 项目 | 状态 |
| :--- | :--- |
| 每日清理超过 24 小时的图 | ✅ 已确认 |
| 使用 v208 旧模型 | ✅ 已确认 |
| 每天用全量数据，不是只用增量 | ✅ 已确认 |
| 三套 `site` / `ext` / `hyb` 分开 | ✅ 已确认 |
| 不再折叠为单值 | ✅ 已确认（待实现） |
| `cg` 实时渲染、无需逐张替换 | ✅ 已澄清 |
| 站外 chunisupport 原始数据每天更新 | ✅ 现有 Workflow，00:00（UTC+8） |
| 站外拟合 `ext` 每天重算 | ❌ 尚未实现 |
| 每天以前一天为 baseline 递归 | ⚠️ 用户倾向；当前代码仍是固定 baseline |
| 纯递归是否加官方锚 / 累计上限 | ⚠️ 待确认 |
| 混合权重公式 | ⚠️ 待确认（v188 精度加权 vs 平均） |
| v221 部署 | ❌ 尚未部署 |

### 5.1 递归 baseline 的已知风险

用户提出「第二天以前一天为基准」。实测 v208 递归：

```text
2483:3 未来への咆哮  11.41 → 10.92 → 10.43 → 10.07 → 10.03（4 天累计 -1.38）
```

把已知官方定数的在库谱当删除曲测试：

```text
2461:3 《創造》  官方 15.10 → 递归稳定 14.82
1086:3 祈       官方 15.70 → 递归稳定 16.00
2241:3 DA'AT    官方 15.60 → 递归稳定 16.00
2838:3 神鳴     官方 15.60 → 递归稳定 16.00
```

稳定不等于正确，这是模型偏差被反复放大。  
可选方案：

1. 固定 v220 baseline（当前实现，推荐）。
2. 纯递归（用户倾向，接受漂移）。
3. 递归 + 官方定数 ±0.15 锚。
4. 递归 + 相对 v220 累计上限 ±0.30。

### 5.2 站外 `ext` 每日重算

需要：

1. 读 R2 最新 `statistics/chunisupport/latest.json.gz`。
2. 配合静态 `chunirec-snapshot.json`。
3. 跑 v206 外部模型。
4. 删除曲仍用最后已知官方兜底。

当前尚未接入每日任务。

---

## 6. 当前实现状态

- `src/fitted-model221.js`：v208 模型的 JS 端口，已用真实 D1 数据复现（锚定 1,794、平均 0.1202、最大 0.49）。
- `src/fitted-refresh221.js`：D1 聚合、运行时表 `app_meta221`、每日任务、图片缓存失效。
- `src/page.html` + `src/server.js` + `src/domain.js`：`/fitted-constants.js` 运行时表接入。
- `deploy/cloudflare/workflow-entry.mjs` + `wrangler.jsonc`：每日 `0 20 * * *`（04:00 UTC+8）Cron。
- 迁移：`0018_v221_fitted_runtime.sql` / `0020_v221_fitted_runtime.sql`。
- 测试：`tests/v221-fitted-refresh.mjs` 通过；`v204-visual-theme-export-fixes` 通过。
- **未部署**；`src/fitted-constants188.json` 未被改动（SHA-256 `7f124690...`，2,651 条）。
- 当前每日任务仍是 v208 **单值**写法，三套改造未完成。

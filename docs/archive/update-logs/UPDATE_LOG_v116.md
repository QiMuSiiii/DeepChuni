# DeepChuni v116 更新日志

- **版本**: `v116`（基线 `v115`）
- **日期**: `2026-11-21`
- **Cloudflare 线上版本 ID**: `88f45df5-db7f-4029-ae0d-390995ac5368`（回滚基线 `28123d56-9d04-4db0-88ce-22900c55523e`）
- **三端运行时 SHA-256**: `cb9019f8ed0a1293cef6d10ad7e6b518b55459560eed8b2147cd662a226119ef`
- **Build Revisions**: `appRevision: 9bc026fbf840cb4a` / `cssRevision: b130e7b96bf9f0ba` / `interfaceRevision: fb11279aec918d1f`
- **数据库迁移 / R2 变更**: 无

---

## 一、全站 `动效 OFF`（`body.lowmotion` 与 `prefers-reduced-motion: reduce`）静态晶感视觉重构

彻底根除关闭动效后多处动效扫光伪元素在 `animation: none` 时凝固在画面中央造成刺眼白杠/发白遮挡的问题，同时解除旧版低动效覆盖规则对 `v114` 晶感界面的降级污染：

1. **玩家主页 & 资料卡底板预览（虹 / 白金 / 金 / 银 / 默认 五档底板）**（[src/design-system114.css](src/design-system114.css)）：
   - 清除 `possession.css` 中 `240% × 160%` 斜切白光刃伪元素（`::before`）冻结横穿玩家名片中央的问题，替换为柔和自然的静态柔光缎面高光（`radial-gradient` + 轻盈斜向景深）并隐藏静止星点 `::after`。
   - 为五档拥有底板定制专属静态丝绒金属色板、高透光白瓷内卡片（`.compact-player`）、底板角标与底部按钮，无锯齿白杠且保持零运行动画。
2. **版本图片称号（`SPIRIT / TRIBUTE / LEGEND OF ...`）与文字铭牌（`.net-title-plate`）**：
   - 修复 `features107.css` 低动效规则遗漏隐藏 `.ver-fx-sweep108` 与 `.ver-fx-sparks108` 导致 `TRIBUTE OF ...` / `SPIRIT OF ...` 左侧被白色扫光完全漂白、周边残存静止星芒的缺陷；保留柔和静态轮廓微晕与清晰原图。
   - 静态模式下将文字铭牌渐变恢复 `background-size: 100% 100%; background-position: center` 以完整展现全光谱色彩；长文字称号解除跑马灯渐变遮罩并改用原生 `text-overflow: ellipsis`（`display: inline`）规范省略号截断。
3. **分类 OP 总控台、宝石进度条、达成铭牌与排行榜**：
   - 隐藏 `achievement-console::before/::after`、`.op-main-track .gem-bar::after`、`.gem-bar > i::before/::after`、`.award-plaque::before/::after` 及排行榜行/称号胶囊上的静止扫光与静止星芒，并恢复 Legend 胶囊对称内边距。
   - 为 `.achievement-console` 提供高清晰晶感衬底，消除天空背景透底发花。
4. **全站静态晶感表面统一（双主题 `X-VERSE-X` & `MATE`）**：
   - 覆盖 `performance101.css` / `performance104.css` 的低透明度旧蓝灰表面，将顶栏、导航标签栏、移动端设置折叠条、主页快捷条、下一步目标、B50 分组区、成绩卡片、版本卡片、计算器与排行榜统一为高清晰度静态晶瓷表面（保持 `backdrop-filter: none` 与 `will-change: auto` 零开销），同时为 `动效 OFF` 按钮增加清晰状态胶囊样式；`/admin` 后台同步补齐 `@media (prefers-reduced-motion: reduce)` 隐藏卡片扫光（[src/admin73.css](src/admin73.css)）。

---

## 二、全站按钮选中 / 按下形态丢失彻底修复（同分强弱雷达及全站 12 处切换控件）

- **根因定位**：`src/design-system114.css` 中基础中性按钮规则串联了 6 个 `:not(...)` 选择器（权重 `(0,7,2)`），压过了 `.btn.gold`（`(0,2,2)`）以及 `.active` / `.is-active` / `.is-added` / `[aria-pressed="true"]` / `[aria-selected="true"]`，导致选中按钮与未选中按钮外观完全一致。
- **全站修复**（[src/design-system114.css](src/design-system114.css)、[src/features105.js](src/features105.js)、[src/features107.js](src/features107.js)、[src/community.js](src/community.js)、[src/tools67.js](src/tools67.js)）：
  - 将中性按钮重置规则改用零权重 `:where(...)` 并显式跳过各类激活态，恢复全站 `.btn.gold` 主操作按钮视觉。
  - 为全部次级分段切换条（同分强弱雷达「本站同分段 / chunirec 同分段对比」与「别人高分我偏弱 / 我的超常优势」、全站排行榜「OP / Rating / 单曲」与单曲难度按钮、外部数据 `chunirec` 子视图、段位认定版本切换、待打清单状态筛选、推 Rating / 补 OP 弹窗切换、许愿箱标签、未解禁谱面标签与跨版本账单筛选）统一设计高对比激活态胶囊（`X-VERSE-X` 棱镜蓝紫渐层白字、`MATE` 暖阳琥珀橙渐层白字），同步补齐 `aria-pressed` / `aria-selected` 语义属性。
  - 同步修复移动端与桌面端「仅看纯国服」开关激活态、待打按钮 `+ 待打` → `✓ 已待打` 翡翠绿确认态、许愿点赞态及角色库收藏筛选态。

---

## 三、修复大体积 CHUNITHM JSON 导入报错 `equippedCharacterLevel is not defined`

- **根因定位**：[src/json-import.js](src/json-import.js) 的 `parseScoreJSONAsync` 对 `>= 500 KB` 的大文件（如完整导出的 `chusan_*_exported.json`，约 1.8 MB）会动态创建隔离的 Blob Web Worker 执行 `readScoreJSON`，但 Worker 脚本未注入 `src/score-domain.js` 中的 `equippedCharacterLevel`，导致解析含 `characterId` 的大文件时抛出 `equippedCharacterLevel is not defined`。
- **修复与增强**（[src/json-import.js](src/json-import.js)、[src/import-review.js](src/import-review.js)）：
  - 将 `equippedCharacterLevel` 注入 Blob Web Worker 并为 `readScoreJSON` 增加函数存在性兜底保护。
  - 兼容 CHUNITHM 原生导出结构：自动从 `userData.reincarnationNum` 提取转生次数 `reborn_count`，并从 `userCharacterList` 自动匹配当前装备角色 `characterId` 对应的角色等级 `level`。
  - 修复 `compactFileImportPlayer` 保存云端档案时遗漏 `character` 字段的问题，使文件导入同样完整保留装备角色与角色 RANK。

---

## 四、验证记录

- **三端构建与一致校验**：`compose.mjs`、`build-cloudflare.mjs`、`package-selfhost.mjs`、`validate-artifact.mjs`、`verify-release.mjs` 全部 PASS（SHA-256 `cb9019f8ed0a1293cef6d10ad7e6b518b55459560eed8b2147cd662a226119ef`）。
- **全量回归测试**：`node scripts/test.mjs` **109/109 组全部 PASS**。
- **专项浏览器验证**：
  - `动效 OFF` 双端（`1440×900`、`390×844`）与双主题（`X-VERSE-X`、`MATE`）实测：0 运行动画、0 残留白光扫条、五档底板/版本称号/长标题省略号/分类 OP/B50/排行榜/编辑资料弹窗全部目视验收通过。
  - 同分强弱雷达、排行榜、推分分析弹窗、移动端纯国服开关与待打按钮切换点击态实测对比度与 ARIA 状态全部通过。
  - 真实 1.81 MB `chusan_57291325_exported(1).json` 经真实 Chrome Blob Web Worker 端到端导入：581/581 谱面零报错成功导入并保留 `Ｒｉｎ`、`Lv.46`、`character: { id: 10440, level: 40 }`。

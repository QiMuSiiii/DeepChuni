# DeepChuni v245 更新日志（根治角色库闪屏与卡顿、企鹅默认围巾兜帽修复与鞋套更名、我的角色/我的企鹅双栏切换及直连同步企鹅装扮）

日期：2026-12-08  
基线：`v244`（`8668599`）  
生产 Worker：`9b2b0bde-cfe6-4c1f-a037-1cf9d14243b6`（回滚 v244 `5553afbe-878a-4617-ab1a-bd991eb4fe05`）  
三端 SHA-256：`635b0798d68e69e2346610b59c1e9b3465dcfc7c06cf026692320062f9fc94ad`  
D1 迁移：无

## 核心变更

1. **彻底解决打开角色库闪屏与卡成 PPT**（`src/avatars.js`、`src/avatars.css`、`src/avatar-domain.js`）
   - 定位并清除 4 大卡顿与闪屏根因：
     - **消除单次 352.5 ms 布局阻塞**：`#avatarLibraryLabel` 在「全部系列」下不再一次性注入 203 个长日文篇章 `<option>`，改为选择具体系列后再按需填充该系列篇章。
     - **零塌缩跳变与零白屏复建**：`#mascotGallery` 锁定稳定高度（`min(88dvh, 780px)`）改为顶部筛选固定 + 中间独立滚动容器 + 底部固定分页器，去除 `transition: all`；复用已建 DOM 骨架与渲染签名跳过无变化重绘。
     - **提速目录筛选 30 倍**：`src/avatar-domain.js` 改用模块级单例 `Intl.Collator('ja', { numeric: true })`，无搜索词时跳过全量 3,304 项 `NFKC` 全文索引。
     - **精准暂停背景动画**：打开角色库期间仅对 `#partnerArt` / `.player-home` / `.xvx-scene` / `.board-orbital-rim144` 设置行内 `animationPlayState='paused'`（不触碰 `body`/`html` 类名与属性，避免整页 CSS 样式失效重算），关闭瞬间自动恢复。
   - **实测效果（4× CPU 降频）**：首次打开从 `1,203 ms` 降至 `151–182 ms`（提速 ~7×），再次打开降至 **`34.3 ms`**（真实 CPU `< 9 ms`），弹窗高度恒定 `780px` 零闪屏。

2. **修复企鹅默认围巾与兜帽未戴上 + 「肤色」更名为「鞋套」**（`src/penguin-dressup244.js`、`src/penguin-wardrobe244.json`）
   - 修复此前将默认服装 `1100001`（经典黄黑音游键围巾与 AIR 翼）与默认头饰 `1200001`（黑黄锯齿兜帽）误判为空白贴图跳过渲染的问题，实时舞台与 Canvas 高清合成均完整呈现默认围巾与兜帽，并升级本地渲染缓存键至 `chuni-penguin-render245`。
   - 将企鹅换装 7 部位中的 `肤色 (SKIN)` 统一更名为 **`鞋套 (SKIN)`**（同步更新 R2 `catalog-data/penguin-wardrobe244`，`rev=5c0e04484c8405b9`）。

3. **收藏品进度 →「我的角色」新增左右双栏切换：「我的角色 / 我的企鹅」**（`src/features107.js`、`src/penguin-dressup244.js`、`src/penguin-dressup244.css`）
   - 在「收藏品进度」4 项顶栏下方新增左右等宽分段切换条（左：**我的角色**，右：**我的企鹅**），并精简原「我的角色」按钮排。
   - 切至「我的企鹅」展示专属 `CHUNITHM-NET AVATAR STAGE` 舞台：实时展示用户当前企鹅穿搭（标注直连同步/自定义状态）、7 部位穿戴明细卡片（点击任意部位直达企鹅换装定位该部位）及「去换装 / 设为主页看板 / 下载 PNG」快捷操作，桌面与手机 390px 均零溢出。

4. **直连同步全链路读取企鹅装扮 + 增加「同步企鹅装扮」选项（默认开启）**（`src/direct-sync224.js`、`src/server.js`、`src/page.html`、`src/features.js`、`tools/deepchuni-sync/collector.js`、`tools/deepchuni-cloud-proxy/{parser.go,scraper.go,proxy.go,parser_test.go}`）
   - 在「绑定数据源 → DeepChuni 直连」中新增默认勾选的 **`☑ 同步企鹅装扮`** 选项（零 D1 迁移，持久化至 `users.preferences_json.syncPenguinOutfit`），支持随时开关。
   - 电脑本机同步器（`collector.js`）、手机免证书微信云代理（`deepchuni-cloud-proxy`）、网页直推脚本与 HTML 直导全面支持解析 CHUNITHM-NET `/mobile/collection/avatarCustom/`（及 `/mobile/collection/customise/`、`/mobile/home/`）当前穿戴的 7 部位企鹅装扮，经四级精确/归一化名称与 ID 匹配映射至 823 件装扮目录，开启时自动写入玩家 `penguinOutfit` 并可在「我的企鹅」直接展示；关闭开关时完整保留本地/手动穿搭不被覆写。

## 验证结果

- `tests/v245-avatar-perf-penguin-sync.mjs`：通过（4× CPU 冷开 `182.1 ms` / 重开 `34.3 ms`、背景动画启停、默认围巾兜帽 `1100001`/`1200001`、鞋套更名、桌面/移动 390px 双栏切换与「我的企鹅」0 溢出、直连同步企鹅开关默认开启与关闭保护）。
- 回归测试：`tests/v244-avatars-trophies-penguin.mjs`、`tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/v221-qq-sync.mjs`、`tests/v243-partner-monitor.mjs` 全绿。
- 线上双域名验收详见 `docs/validation/v245/online-check.json`。

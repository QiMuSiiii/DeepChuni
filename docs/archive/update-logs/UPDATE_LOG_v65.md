# CHUNI RECORD v65 版本更新交付说明书

> 交付时间：2026-11-11
> 交付包版本：v65
> 运行环境约束：Node.js 18+ / Cloudflare Workers 双兼容，单机 Standalone 数据库保护模式

---

## 一、用户核心诉求 (User Requirements)

1. **主页玩家称号显著放大**：原样式中称号尺寸偏小（高度仅 24~28px），在名片卡片中显得小气，要求显著放大称号，使其与玩家头像、ID、Rating 在视觉上形成大气协调的构图。
2. **筛选器默认选择【OP构成】**：用户进入曲目筛选界面时，默认选项必须为【OP构成】（`player` 同曲取最高），而不是【全谱面分数OP】（`total` 谱面累加）。
3. **查看谱面时卡片顶部标注防遮挡**：在展开谱面时，卡片顶部的倒挂标红提示（如 `★ 紫超黑 (紫 1,009,587 > 黑 1,009,006)`）以及 `【该难度谱面不计入OP】` 被左上角的序号标签（如 `#71`、`#120`）遮挡文字，要求排版互不重叠。
4. **主页玩家称号水平像素级居中**：主页名片中的文字称号（如 `◆ 当たり待ち ◆`）与官方图片称号（如 `TRIBUTE OF AMAZON`）出现严重偏左现象，要求彻底修复，保证在桌面端与移动端均绝对水平居中。
5. **社区自愿样本防隐私泄露与噪点过滤**：结合反馈记忆，解决 `/api/community` 中单人冷门成绩曝光个人分数、以及单人极低分乱打（3.5 万分）拉低整体均分的问题。
6. **意见箱匿名反馈头像破图修复**：公开意见板中部分匿名角色（如“御形 响花 (匿名)”）左侧头像显示为破损图片图标，要求查明原因并彻底修复。
7. **交付规范化**：以后每次交付完整包均须完整包含：用户诉求、实际解决问题、和上次更新改变的内容对比。

---

## 二、实际解决问题与技术落地 (Actual Resolutions & Implementations)

### 1. 称号放大与自适应视觉呈现
- **样式放宽**：移除了历史遗留在 `player-polish.css` 和 `evolution.css` 中的强制高度锁死，将官方图片称号的最大高度提升至 50px（移动端 44px），最大宽度自适应至 `min(92%, 580px)`，保持原始像素比例不拉伸，并保留官方柔光渐变滤镜；
- **文字称号**：文字称号框（`net-title-plate`）桌面端字号提升至 15.5px、内嵌宝石 13px、padding 增至 6px 18px，移动端保持 14px 紧凑比例，白金/黄金/彩虹/银/铜等材质质感完美呈现。

### 2. 默认激活【OP构成】
- **DOM 默认态**：在 `src/page.html` 中将单选框的 checked 状态固定在 `<input type="radio" name="opAggregation" value="player" checked>`；
- **逻辑层回退**：在 `src/app.js` 与 `src/refactor.js` 中将 `opAggregation` 读取初始值与重置回退值统一设为 `'player'`。

### 3. 卡片顶栏标签流式防遮挡重构
- **废除绝对定位冲突**：彻底移除了原有定位标签的 `position: absolute; left: 10px; top: 8px` 重叠排版模式；
- **同层 FlexBadgeRow**：在 `src/refactor.js` 的 `renderCards` 中重构卡片顶栏结构，向每个卡片注入同层的 `.scorecard-badge-row` 容器；
- **多标签和谐共存**：序号 `#placeNum`、B50/N20 分组、`★ 紫超黑` / `★ 红超紫` 倒挂标红与 `【该难度谱面不计入OP】` 标签全部作为同层弹性流节点，在任何视口宽度下自动折行排列，杜绝遮挡。

### 4. 主页称号绝对居中与盒模型重构
- **解除 420px 死卡限制**：查明并删除了 `src/evolution.css:157` 中对 `.equipped-trophy` 的 `max-width: 420px !important` 限制（该限制曾导致 690px 名片右侧空缺 270px）；
- **清理硬编码 margin**：清除了 `src/upgrade18.css` 和 `src/possession.css` 中的 `margin: -3px 100px 2px`、`margin: -3px 65px 2px` 及 `margin: 2px 0 10px`；
- **统一几何居中规则**：
  ```css
  .compact-profile .top-trophy,
  .player-home.compact-profile .top-trophy,
  .equipped-trophy.top-trophy {
    width: 100% !important;
    max-width: 100% !important;
    margin: 4px auto 10px !important;
    display: flex !important;
    justify-content: center !important;
    align-items: center !important;
    text-align: center !important;
    box-sizing: border-box !important;
  }
  .compact-profile .top-trophy img,
  .compact-profile .top-trophy .trophy-img,
  .compact-profile .top-trophy .net-title-plate {
    margin-left: auto !important;
    margin-right: auto !important;
    align-self: center !important;
  }
  ```
- **实测验证**：利用 Edge CDP 在桌面端（1440x900）与移动端（390x844）分别对文字称号和官方图片称号进行几何测量，中心点横坐标偏差均为 **0.000 px**（亚像素误差 < 0.008px），完全消除偏左现象。

### 5. 社区自愿样本质量治理
- 在 `src/server.js:380` 中，将 `/api/community` 群体统计聚合 SQL 的条件由 `HAVING COUNT(*)>=1` 改为 `HAVING COUNT(*)>=3`；
- 避免因仅 1 或 2 人打过的冷门曲目直接曝光玩家个人战绩，同时滤除单人乱打（如 3.5 万分）拉低曲目均分的噪点。

### 6. 意见箱匿名头像破图原因与彻底修复
- **根因分析**：
  - `src/server.js` 中的 `anonPool` 匿名角色池配置了错误的素材 ID（如御形响花使用了不存在的 `irodori-sd-02`，而真实素材是 `irodori-sd-04`）；
  - 请求不存在的 `/theme/irodori-sd-02` 时服务端返回了 JSON 格式的 404，导致浏览器直接呈现破图图标。
- **三层彻底修复方案**：
  1. **校正匿名池**：`src/server.js` 中所有角色 ID 全面校对为 `THEME_ASSETS` 内置正版素材（御形响花 -> `irodori-sd-04`，月铃白奈 -> `irodori-sd-08`，明坂芹菜 -> `irodori-sd-03` 等）；
  2. **别名容错与 404 兜底**：在服务端 `/theme/` 路由中建立历史错 ID 别名映射，若请求了任何未收录或失效的头像，自动回退到 `mascot-4600`（小二企鹅），绝不向浏览器抛出破图 404；并在数据库表加载时对已有存量数据执行 `UPDATE` 修复；
  3. **前端防破图兜底**：在 `src/evolution.js` 渲染意见箱时增加前端别名转换与 `onerror="this.onerror=null;this.src='/theme/mascot-4600?v=56'"`，多重防御确保任何情况下头像均完好显示。

---

## 三、和上次更新（v64）改变的内容清单 (Diff & Changelog vs v64)

| 模块 / 文件 | 变更性质 | 详细变更说明 |
|---|:---:|---|
| `src/evolution.css` | 修改 | 解除 `.equipped-trophy` 的 420px 宽度限制；重构 `.top-trophy` 尺寸放大与自动居中；新增 `.scorecard-badge-row` 弹性防遮挡标签排版。 |
| `src/possession.css` | 修改 | 修复 `.top-trophy` 的写死 margin，并在末尾追加全局最高优先级绝对居中兜底规则。 |
| `src/upgrade18.css` | 修改 | 清理桌面端与移动端 `.top-trophy` 左右固定 margin。 |
| `src/player-polish.css` | 修改 | 放宽称号图片 28px 硬性限高。 |
| `src/page.html` | 修改 | 过滤单选框 `opAggregation` 默认选定为 `player`（【OP构成】）。 |
| `src/app.js` | 修改 | 初始化逻辑与重置状态中的 `opAggregation` 默认值调整为 `'player'`。 |
| `src/refactor.js` | 修改 | 成绩卡片 `renderCards` 重构为输出 `.scorecard-badge-row` 容器，消除序号遮挡提示。 |
| `src/server.js` | 修改 | `/api/community` 增加 `HAVING COUNT(*)>=3`；修正 `anonPool` 匿名角色头像映射，并在 `/theme/` 加入防 404 自动回退机制。 |
| `src/evolution.js` | 修改 | 意见箱公开意见列表加入头像别名映射与 `onerror` 降级保护。 |
| `tests/v65_feedback_avatar.mjs` | 新增 | 意见箱头像映射与 404 回退机制回归测试套件。 |
| `CHANGELOG.md` | 新增 | 记录 v65 版本完整更新履历。 |
| `UPDATE_LOG_v65.md` | 新增 | 本次交付包含的完整说明书，同步打包进所有发布 zip 中。 |
| `package_v65_all.py` | 新增 | v65 全自动化编译、打包、同步及分发脚本。 |

---

## 四、部署与数据保护台账 (Deployment & Data Integrity)

1. **数据库严格零丢失**：
   - 生产数据库 `deploy/standalone/data/chuni.sqlite` 严格保持 **4,259,840 字节**，用户注册数据、成绩与数据源零变动；
   - 打包脚本在同步过程中跳过 `data/` 目录，杜绝覆盖线上数据库。
2. **生产端口热更新**：
   - 端口 3106 生产服务器已热重启，验证状态码 200，页面响应正常；
   - Cloudflare Tunnel 稳定保持对外穿透。
3. **交付包清单**（已存放于 `C:\Users\Cheems\Downloads` 与工作区）：
   - `CHUNI_RECORD_v65_standalone.zip` (9.39 MB) —— 适合快速独立部署；
   - `CHUNI_RECORD_v65_admin_system.zip` (9.39 MB) —— 适合轻量化管理与运维；
   - `CHUNI_RECORD_v65_complete.zip` (115.54 MB) —— 包含完整源码、资产与文档。

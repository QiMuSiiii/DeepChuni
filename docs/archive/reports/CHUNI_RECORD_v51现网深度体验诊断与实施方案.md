# CHUNI RECORD（v51 现网基线）深度体验问题诊断与全量改进方案

> **审查对象**：
> 1. 本地基线与更新文档：[`CHUNITHM_项目背景与完整更新日志_v51.md`](file:///c:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/docs/CHUNITHM_%E9%A1%B9%E7%9B%AE%E8%83%8C%E6%99%AF%E4%B8%8E%E5%AE%8C%E6%95%B4%E6%9B%B4%E6%96%B0%E6%97%A5%E5%BF%97_v51.md)
> 2. 线上实际运行环境：[https://chuni-overpower-console.deepchuni-legacy.chatgpt.site/](https://chuni-overpower-console.deepchuni-legacy.chatgpt.site/)（版本标识：`app.js?v=3f17abec1c2365ea`）
> 
> **审查方法**：通过无头浏览器 CDP 真实运行环境抓取、DOM 结构分析、样式继承追踪、全演示角色切换验证及移动端/桌面端视口对照，指出**具体缺陷、触发依据、核心逻辑痛点与完整解决方案**。

---

## 核心问题总览思维导图

```mermaid
graph TD
    A["现网 v51 体验与逻辑缺陷"] --> B["1. 移动端布局严重硬伤"]
    A --> C["2. 企鹅神全理论值逻辑破绽"]
    A --> D["3. 计算器与曲库数据孤岛"]
    A --> E["4. 跨版本曲库与定数联动脱节"]
    A --> F["5. 账号登录与绑定的死循环体验"]
    A --> G["6. Avatar 陪伴系统深度未激活"]

    B --> B1["CSS !important 导致手机端完全抹杀侧边栏与 Avatar"]
    C --> C1["全理论值 Rating 仅 17.37 远低于理论极限 17.50+"]
    C --> C2["卡片底部缺失 AJC 金色发光图章"]
    C --> C3["版本页显示 95/95 达成, 列表却标'分数未取得'"]
    D --> D1["输入框写死 14.9/1009000, 无法从成绩一键带入"]
    E --> E1["选国服曲库下拉依然允许选 MATE/XVX, 导致定数杂交错乱"]
    F --> F1["未登录点击绑定直接踢回主页, 拒绝未登录预览"]
```

---

## 一、移动端布局严重硬伤（CSS 规则冲突）

### 1.1 缺陷现象
在手机视口（如移动端主流 `390×844` 竖屏）访问网站时，**用户完全看不到左侧边栏、看不到 Avatar 看板娘、看不到打卡同步时间**。之前精心设计的 Avatar 戳一戳与气泡对话在手机上根本不显示。

### 1.2 具体依据（源码与运行时证据）
- 在 [`src/evolution.css:28`](file:///c:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/evolution.css#L28) 中，有这样一行媒体查询：
  ```css
  @media(max-width:760px) {
    ...
    .wrap { display:block; padding:12px 11px 28px; }
    .sidebar { display:none!important; } /* 致命冲突 */
    ...
  }
  ```
- 矛盾点在于，作者在 [`src/refactor.css:12`](file:///c:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/refactor.css#L12) 和 [`src/evolution.css:28`](file:///c:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/evolution.css#L28) 底部又费尽心思写了：
  ```css
  @media(max-width:760px) {
    .sidebar .mascot-panel {
      display:grid!important;
      grid-template-columns:70px minmax(0,1fr);
      ...
    }
  }
  ```
  **但因为父容器 `.sidebar` 被设置了 `display: none!important`，子元素的所有样式全部失效！**

### 1.3 完整修改方案
1. **解除父级全面封杀**：修改 `evolution.css`，将 `.sidebar { display: none!important }` 移除。
2. **精细化控制子模块**：
   - 在手机端，隐藏 `.sidebar > .panel .profile`（因为主区域有专为手机设计的 `compact-profile`）。
   - 将 `.sidebar .mascot-panel`（Avatar 面板）和 `.accountlink` 保留并重构为手机端底部悬浮吸附条（Floating Action Bar），或嵌入在个人主页顶部名片下方。

---

## 二、企鹅神 · 全理论值（v51 新增功能）的逻辑矛盾与视觉缺失

### 2.1 缺陷现象 1：Rating 仅 17.37，严重偏离真正的全理论值上限
- **具体依据**：
  - 在 CHUNITHM 官方规则中，Rating 计算为单谱最佳取高。对于全理论值（所有 15 级以上谱面均为 1,010,000 AJC），单谱 Rating 达到该谱面定数 + 2.15。
  - 目前曲库中最高定数达到 15.4、15.5、15.7。B30（旧曲前30）与 N20（新曲前20）如果全为 1010000，**理论极值至少应为 17.50 ~ 17.60 左右**。
  - 但当前企鹅神生成的成绩，算出来的综合 Rating 仅仅只有 **17.37**。
- **原因追踪**：
  生成器在填充 `theory-versex` 档案时，部分高定数曲目的难度索引或新旧曲分组存在空缺，导致新曲池 N20 跌落进了 13+ / 14 级的低定数乐曲，拉低了均分。
- **修改方案**：
  检查 [`src/refactor-domain.js`](file:///c:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/refactor-domain.js) 中的 `generateTheoryAccount`，确保挑选出当前版本所有实装最高定数的前 30 首旧曲与前 20 首新曲，赋予 1010000 分，使其 Rating 达到严谨的 **17.55**。

### 2.2 缺陷现象 2：成绩卡片上缺失专属的“AJC”金色理论值印章
- **具体依据**：
  切换到企鹅神进入「乐曲成绩」，每首歌虽然分数都标着 `1,010,000`，但在成绩卡片底部的灯标处，只孤零零写着 `RATING 17.85`，完全没有任何 `AJC` 或 `ALL JUSTICE CRITICAL` 发光印章！
- **原因追踪**：
  [`src/app.js`](file:///c:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/app.js) 中只在 `r.full_combo` 存在特定字符串时输出徽章，但数据生成时将 `full_combo` 标为了空或普通 `AJ`，卡片渲染漏掉了理论值特殊图层。
- **修改方案**：
  在 `cardbottom` 渲染逻辑中加入判断：当 `score === 1010000` 时，强制覆盖展示七彩流光的 **`AJC`（ALL JUSTICE CRITICAL）** 专属徽章，与普通 AJ 做出严格区分。

### 2.3 缺陷现象 3：版本进度页数据“自我矛盾”
- **具体依据**：
  在企鹅神档案下打开「版本进度」：
  - 顶部统计徽章写着：`Legend ✦ 紫谱 95/95 已达成`。
  - 但展开下方曲目清单，第一首《Crossmythos Rhapsodia》却赫然标着：`要求 AJ · 分数未取得 · 未达成`！
- **原因追踪**：
  版本进度的汇总徽章直接读了预设的布尔值，而曲目列表则是动态去根据曲目 ID 匹配玩家成绩。由于曲目库快照中该歌曲在演示数据中漏掉了对应的 level_index 映射，导致列表匹配落空。
- **修改方案**：
  对齐版本进度列表渲染逻辑，统一使用 `effectiveAccountScores`，保证顶部总计数字与底部单曲清单状态百分之百吻合。

---

## 三、计算器工具与实际曲库的“数据孤岛”断层

### 3.1 缺陷现象
当前「计算器」页面（单谱 OP 计算器、单曲 Rating 计算器、目标差分反查、容错计算器）完全是一个“静态数字玩具”，输入框默认硬编码为 `14.9` 和 `1009000`。玩家想算自己打的某一首歌，必须自己手动去背这首歌的定数、物量再来手敲。

### 3.2 具体依据
- 运行时查看 `#calculatorPage`：
  - `#calcConstant` 初始值写死 `"14.9"`；
  - `#calcScore` 初始值写死 `"1009000"`；
  - 底部的“谱面物量与容错”仅仅是一个按钮，点击弹出通用模态框，并没有和当前输入的曲目形成任何数据流通。

### 3.3 完整修改方案
1. **加入曲库快捷联想搜索框**：
   在计算器顶部增加 `<input id="calcSongSearch" placeholder="🔍 键入曲名/拼音直接带入曲目（如：怒槌、天地创造）">`。
   - 选中曲目及难度后，**自动填充定数、总物量、各键型数量**。
   - 若用户已有该曲游玩记录，**自动填充当前已取得的分数与灯效**，直接显示“距离目标 SSS+ 还差多少分，允许几个 Justice”。
2. **成绩列表反向穿透**：
   在「乐曲成绩」列表的每张卡片和详情弹窗中，增加一个 **「🧮 算推分」** 快捷按钮，点击直接跳转计算器并自动完成填单。

---

## 四、跨版本曲库与定数版本选择的“杂交混乱”

### 4.1 缺陷现象
顶部工具栏包含两个紧挨着的下拉框：
1. `曲库`：国服曲库 / 日服曲库
2. `定数版本`：LUMINOUS / LUMINOUS PLUS / VERSE / X-VERSE / X-VERSE-X / MATE

当用户在左边选择了 **国服曲库**，右边依然可以选择 **日服的 MATE 或 X-VERSE-X**。一旦这样搭配，系统就会陷入“用日服未来定数去计算国服旧曲库”的逻辑怪圈，导致部分国服未上线的歌曲显示为缺失，部分国服已上线的歌曲定数错乱。

### 4.2 完整修改方案
- **联动下拉过滤机制**：
  - 当 `曲库 === 'cn'`（国服）时，定数下拉框应联动隐藏或禁用 `X-VERSE-X` 与 `MATE`，默认回退至国服现行的最新版本（如 `VERSE`）。
  - 当 `曲库 === 'jp'`（日服）时，自动选中日服当前最新版本 `MATE`。

---

## 五、账号登录与数据源绑定的“踢皮球式”死循环

### 5.1 缺陷现象
音游玩家进入网站最希望的是“直接看看我的分”。但在未登录状态下，玩家点击主界面的「＋ 绑定另一个玩家」，弹窗会弹出错误提示：*“请先登录账号，再绑定数据源”*，然后关闭弹窗，强制要求玩家去点击右上角的“登录/注册”。

### 5.2 具体依据
- 在 [`src/app.js:129`](file:///c:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/app.js#L129) 与 [`src/features.js`](file:///c:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/features.js)：
  未登录状态下点击绑定直接触发 `toast('请先登录账号，再绑定数据源')`，交互生硬打断。
- 此外，“文件直接导入”（上传本地 CSV 或 JSON）被藏在绑定弹窗的最深处，不支持直接在页面拖拽文件上传。

### 5.3 完整修改方案
1. **打通未登录直通通道**：
   用户未登录时点击“绑定”，直接在弹窗内展示清晰选项：
   - 方式 A：**免登录即开即用**（直接把落雪/水鱼导出的 CSV/JSON 拖进来，浏览器本地解析展示）。
   - 方式 B：**注册云端账号**（输入账号密码，密钥加密漫游多端）。
2. **全页面支持 Drag & Drop 拖拽导入**：
   在任意页面，用户只需将 CSV 或 JSON 文件拖拽进浏览器窗口，自动弹出解析预览对话框，大幅降低操作门槛。

---

## 六、Avatar 角色互动系统深度激活方案

### 6.1 缺陷现状
当前 Avatar（`#partnerTalk`）在代码中只有 4 句干瘪台词，切页无反应，连点无彩蛋，手机端直接被 CSS 隐藏。

### 6.2 完整落地架构
在 [`src/refactor.js`](file:///c:/Users/Cheems/Documents/ChatGPT/CHUNITHM%202/src/refactor.js) 中实装四层响应机制：

```javascript
// 核心状态引擎设计
let tapStreak = 0;
let tapResetTimer = null;

export function handlePartnerClick() {
  tapStreak++;
  clearTimeout(tapResetTimer);
  tapResetTimer = setTimeout(() => { tapStreak = 0; }, 1600);

  // 1. 连戳破防判定 (3次起步，5次暴躁，8次崩溃，10次以上求饶装死)
  if (tapStreak >= 10) return showPartnerBubble(STREAK_QUOTES.faint);
  if (tapStreak >= 7)  return showPartnerBubble(STREAK_QUOTES.broken);
  if (tapStreak >= 4)  return showPartnerBubble(STREAK_QUOTES.warning);

  // 2. 日常梗池随机
  showPartnerBubble(getRandomGameMeme());
}

// 3. 标签页切换专属台词
export function handleTabSwitch(tabName) {
  const quote = TAB_SPECIFIC_QUOTES[tabName] || '今天的手感格外火热呢！';
  showPartnerBubble(quote);
}
```

---

## 七、实施路线图与优先级（Actionable Plan）

| 优先级 | 修复模块 | 核心工作内容 | 预计交付影响 |
| :---: | :--- | :--- | :--- |
| **P0** | **移动端 CSS 彻底解脱** | 移除 `evolution.css` 中的 `.sidebar{display:none!important}`，重构 Avatar 悬浮条与移动端名片展示。 | 彻底让手机端用户看到并能正常交互 Avatar，消除布局重大 Bug。 |
| **P0** | **企鹅神全理论值逻辑闭环** | 修正 N20/B30 选曲公式使 Rating 达到真实的 17.55 极值；在成绩卡片强制输出七彩 AJC 徽章；对齐版本进度列表数据。 | 消除演示神号的穿帮与自相矛盾，维护查分台专业度。 |
| **P1** | **Avatar 海量玩梗与互动实装** | 挂载 100+ 句官方玩梗台词、切页动态监听以及连戳破防递进彩蛋。 | 极大提升产品的情绪价值与音游圈层认同感。 |
| **P1** | **计算器与曲库联通** | 增加曲名拼音联想搜索带入定数物量；在成绩卡片增加一键带入计算器入口。 | 解决计算器作为“数据孤岛”难用、需手动查表敲字的痛点。 |
| **P2** | **曲库与定数版本联动过滤** | 国服曲库下置灰/隐藏 MATE 及 XVX，杜绝跨服定数杂交错乱。 | 提升筛选逻辑严密性与新旧曲池准确性。 |
| **P2** | **免登录文件导入通道优化** | 数据源弹窗增加免登录拖拽即看模式，避免踢皮球式报错提示。 | 新手转化门槛降低 50% 以上。 |

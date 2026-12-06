# DeepChuni | 深度查分 全景架构与项目介绍文档

> **文档范围**：架构介绍基于 v75；站名已同步 v92。最新功能、验证与部署以当前更新日志为准。  
> **生产官网**：[https://deepchuni.xyz](https://deepchuni.xyz)  
> **专属吉祥物**：DeepChuni Mascot: Whalpen  
> **技术定位**：面向 SEGA 街机音游《CHUNITHM》（中二节奏）的高保真视觉还原、高精度定数推分计算、全维度资产管理及群体样本分析系统。

---

## 一、 项目背景与核心定位

### 1.1 项目起源与愿景
随着街机音乐游戏《CHUNITHM》（中二节奏）版本的演进（从经典代际到 X-VERSE、X-VERSE-X 及 MATE），玩家对个人成绩分析、单曲 Rating 推分账单、分类 OverPower（OP）构成及全曲进度管理的需求日益强烈。
现有的第三方工具往往存在官方质感缺失、定数更新滞后、单端体验割裂或依赖单一中心化服务器的问题。

**「DeepChuni | 深度查分」** 旨在打造一款 **极致还原官方美学、算法严密可溯、多维视图齐备、双模式自由部署** 的全栈音游数据服务平台。

```mermaid
flowchart LR
    A["玩家数据源\n(API / Token / CSV / JSON)"] --> B["DeepChuni 核心计算引擎\n(Rating 插值 / OP 构成 / B50 划分)"]
    B --> C["双模部署呈现"]
    C --> D["Cloudflare Worker\n(全球边缘计算 + D1 + Assets)"]
    C --> E["Standalone Node.js\n(本地自托管 + SQLite)"]
    D --> F["终端视口 (1440px 桌面 / 390px 移动端)\nX-VERSE-X / MATE 双主题渲染"]
    E --> F
```

### 1.2 核心价值与特色
1. **像素级官方视觉还原**：严格继承官方分层素材（动态场景背景、角色立绘、铭牌称号框、印章与难度徽章），拒绝任何拉伸或长宽比失真。
2. **零舍入误差推分算法**：严格遵循官方定数区间分段线性插值规则，保证单曲 Rating、单谱 OP 与 B50/N20 的严密精准。
3. **双主题实时切换**：支持现代科幻风格 `X-VERSE-X` 与经典街机风格 `MATE` 之间无缝切换。
4. **全端自适应体验**：桌面端（`1440×900`）专业控制台与移动端（`390×844`）触屏卡片流双向深度适配。
5. **双部署自由度**：兼具 Cloudflare Edge Serverless（`deepchuni.xyz` 生产直运）与本地独立纯 Node.js 服务模式。

---

## 二、 核心业务功能与功能模块

系统划分为六大核心功能板块，兼顾高强度推分规划与沉浸式街机收藏体验：

```mermaid
graph TD
    Root["DeepChuni (DeepChuni)"]
    Root --> M1["个人主页 (Profile)"]
    Root --> M2["乐曲成绩控制台 (Records)"]
    Root --> M3["分类与版本进度 (Categories & Versions)"]
    Root --> M4["推分计算器 (Calculator Bill)"]
    Root --> M5["群体样本数据 (Community Insights)"]
    Root --> M6["角色库与陪伴系统 (Avatar Mascot)"]

    M1 --> M1_1["名片护照 & 称号/铭牌/等级"]
    M1 --> M1_2["Rating 仪表盘 & 色阶渲染"]
    M1 --> M1_3["B50 (B30 + N20) 评分构成"]

    M2 --> M2_1["控制台视图 & 拟真封套卡片视图"]
    M2 --> M2_2["细定数 (0.1精度) / 难度 / 标记多维交叉筛选"]
    M2 --> M2_3["CSV / JSON 离线导入与版本快照回滚"]

    M3 --> M3_1["香槟白金 / 浓彩虹流光 OP 综合进度条"]
    M3 --> M3_2["ORIGIN 至最新版本谱面收集度"]

    M4 --> M4_1["单谱 OP 计算器"]
    M4 --> M4_2["单曲 Rating 换算与目标反查账单"]

    M5 --> M5_1["自愿匿名玩家水平段分布"]
    M5 --> M5_2["同段位谱面平均分与攻坚击破率"]

    M6 --> M6_1["鲸鱼中二企鹅专属看板"]
    M6 --> M6_2["官方全量立绘浏览与本机收藏"]
```

### 2.1 个人主页与评分构成（Player Passport & B50）
- **玩家名片（Passport）**：支持头像（Avatar）、称号底板（Normal / Copper / Silver / Gold / Platina / Rainbow）、个人专属代码及实名登录状态联动。
- **Rating 动态色阶**：支持单曲与综合 Rating 渲染，遵循官方阶梯配色（铜、银、金、白金、彩虹及变幻光泽）。
- **Best 50 构成分解**：自动拆解为 **Best 30（历史最佳）** 与 **New 20（现行版本新曲最佳）**，清晰标注单曲定数、最终得分与所得 Rating 贡献。

### 2.2 乐曲成绩多维控制台（Records Console）
- **双视图随心切换**：
  - **控制台视图（Console View）**：高密度、信息紧凑的专业列表，适合快速扫榜、批量复盘。
  - **卡片视图（Card View）**：展示官方原版曲绘封套、难度色带、Rank 印章（S~SSS+）与连击印章（FC / AJ / AJC / FULL CHAIN）。
- **复合交叉筛选引擎**：
  - 难度多选合并（BASIC、ADVANCED、EXPERT、MASTER、ULTIMA）。
  - 细定数范围连续检索（如 `14.7 ~ 15.0` 精确至 0.1 级）。
  - 达成状态过滤（全达成、未游玩、指定分数段、未 FC 攻坚池）。

### 2.3 分类综合进度与香槟白金 OP 条（OverPower Console）
- **综合进度条体系**：
  - 主条呈现 **OP 达成率（%）**，根据段位解锁香槟白金底色、高光流彩与虹彩光泽。
  - 次级指示槽分别展示 **AJC / AJ / FC** 与 **各级 Rank（S ~ SSS+）** 的互斥完成数量。
- **OP 构成双模式**：
  - **玩家 OP（【OP构成】）**：同曲跨常规难度取最高实际达成 OP，符合官方榜单逻辑。
  - **全谱面分数 OP（【全谱面分数OP】）**：全难度谱面分别累加，满足全谱面制霸玩家的统计需求。

### 2.4 推分账单计算器（Calculator Bill）
- **单谱 OP 计算器**：输入定数、目标分数与达成标记，实时测算产出 OP。
- **单曲 Rating 计算器**：快速计算特定定数下的目标达成度（如 1007500 分对应 Rating +2.0）。
- **智能联想反查**：支持曲名、拼音缩写、曲师名及 ID 模糊联想，一键带入曲目各难度基准定数。

### 2.5 真实群体样本分析（Community Insights）
- 依托自愿玩家提交的匿名成绩样本，动态呈现不同 Rating 区间（如 14.5~15.0、15.0~15.5 等）下的谱面平均分、最低分、最高分以及 SSS+ / AJ 击破比率。
- 为玩家冲刺提供真实可靠的“击破难度风向标”，拒绝纸面推演。

### 2.6 Avatar 角色陪伴与官方画廊（Mascot & Avatars）
- **官方全量立绘收录**：整理官方角色与篇章立绘素材，支持画师搜索、系列过滤与单项素材直接下载。
- **互动台词系统**：伴随切换页面与点击互动，角色提供动态台词反馈与击破鼓舞。
- **专属形象**：全面确立「鲸鱼中二企鹅」为站内专属引导 Mascot，兼顾吉祥物与推分指引。

---

## 三、 定数与 Rating 核心推分算法

系统内部的推分计算严格遵循官方标准：

### 3.1 单曲 Rating 线性插值阶梯
设谱面定数为 $C$（Constant），最终得分为 $S$（Score），单曲 Rating 计算函数 $R(S, C)$ 规则如下：

$$
R(S, C) = 
\begin{cases} 
C + 2.15 & S \ge 1,009,000 \quad (\text{SSS+} \text{ 封顶}) \\
C + 2.0 + \frac{S - 1,007,500}{100} \times 0.01 & 1,007,500 \le S < 1,009,000 \quad (\text{SSS}) \\
C + 1.5 + \frac{S - 1,005,000}{50} \times 0.01 & 1,005,000 \le S < 1,007,500 \quad (\text{SS+}) \\
C + 1.0 + \frac{S - 1,000,000}{100} \times 0.01 & 1,000,000 \le S < 1,005,000 \quad (\text{SS}) \\
C + \frac{S - 975,000}{250} \times 0.01 & 975,000 \le S < 1,000,000 \quad (\text{S} / \text{S+}) \\
\max\left(0, C - 5.0 + \frac{S - 900,000}{150} \times 0.01\right) & 900,000 \le S < 975,000 \\
0 & S < 900,000
\end{cases}
$$

> [!IMPORTANT]
> 运算过程采用定点整数运算或保留4位截断逻辑，杜绝 JavaScript 原生浮点 IEEE-754 舍入导致的 $16.999999$ 等边界误差。

### 3.2 综合 Rating 构成
$$
\text{Total Rating} = \frac{\sum_{i=1}^{30} R_{\text{Best}}[i] + \sum_{j=1}^{20} R_{\text{New}}[j]}{50}
$$
- $R_{\text{Best}}$：所有历史曲目中单曲 Rating 最高的前 30 首谱面。
- $R_{\text{New}}$：当前发行大版本中单曲 Rating 最高的前 20 首新曲谱面。

---

## 四、 系统技术架构与部署体系

项目采用“单代码库、轻量解耦、双模交付”的前沿工程设计：

```mermaid
graph TB
    subgraph "前端表现层 (Client Browser)"
        HTML["原生现代语义 HTML5"]
        CSS["分层响应式 CSS (X-VERSE-X / MATE)"]
        JS["模块化纯 JS (零打包框架包袱)"]
        Favicon["内联 Base64 鲸鱼中二企鹅 Favicon (0ms 渲染)"]
    end

    subgraph "构建与转换中间件 (Scripts Pipeline)"
        Compose["compose.mjs (单文件组装 & 散列版本绑定)"]
        PrepCF["prepare-cloudflare.mjs (动静剥离 & 资产哈希化)"]
        PrepAdmin["prepare-admin73.mjs (后台权限集成)"]
    end

    subgraph "生产云原生部署 (Cloudflare Edge)"
        CF_Worker["Cloudflare Worker (entry.mjs + app.mjs)"]
        CF_Assets["Cloudflare Workers Assets (160+ 静态素材)"]
        CF_D1["Cloudflare D1 (分布式 SQLite 数据库)"]
        CF_Domain["自定义域名 deepchuni.xyz (全自动边缘 SSL)"]
    end

    subgraph "自托管部署 (Standalone Mode)"
        Node_Server["Node.js >= 22.13 (server.mjs)"]
        Local_SQLite["本地持久化 SQLite (Drizzle ORM)"]
        Local_Assets["本地静态文件直出服务"]
    end

    HTML & CSS & JS --> Compose
    Compose --> PrepCF --> CF_Worker & CF_Assets
    PrepCF --> PrepAdmin --> CF_Worker
    CF_Worker <--> CF_D1
    CF_Worker <--> CF_Assets
    CF_Worker --> CF_Domain

    Compose --> Node_Server
    Node_Server <--> Local_SQLite
    Node_Server <--> Local_Assets
```

### 4.1 技术栈总览
| 层次 | 技术选型 | 说明 |
| :--- | :--- | :--- |
| **前端呈现** | Vanilla JS / CSS3 (Grid + Flex) / HTML5 | 零打包框架开销，极速首屏，内存消耗极低 |
| **视觉资产** | WebP / PNG / SVG / TTF | 160+ 官方切片、全套铭牌徽章、自研鲸鱼中二企鹅矢量/位图 |
| **边缘服务** | Cloudflare Workers + D1 | 全球边缘无服务器计算，分布式只读副本与毫秒级延迟 |
| **自托管服务**| Node.js (ESM) + SQLite + Drizzle ORM | 包含安全密钥生成的单机独立便携运行包 |
| **安全机制** | PBKDF2 (10万次加盐) + AES-256-GCM + Origin Guard | 数据源凭据端到端密文存储，CSRF 与跨域严格拦截 |
| **测试验证** | Node Test Runner / Playwright | 52 组全套算法、安全鉴权、同源策略自动化回归测试 |

### 4.2 动静分离与资源优化
- **Favicon 极速加载**：将鲸鱼中二企鹅裁切优化后以 Base64 PNG 直接内嵌在 HTML `<head>` 中，避免浏览器因发起额外 HTTP 握手而闪烁默认图标。
- **资产内容寻址（Content-Addressed Storage）**：静态图片与曲绘切片在构建阶段提取 SHA-256 哈希存入 `public/_bundled/`，支持永久 CDN 强缓存（`Cache-Control: public, max-age=2592000`）。
- **三运行时完全对齐**：通过自动化验证脚本保证 `worker/index.js`、`dist/server/index.js` 和 `deploy/standalone/app.mjs` 哈希 100% 相同。

---

## 五、 项目工程目录全景指南

```text
CHUNITHM 2/
├── src/                          # 核心业务源代码
│   ├── assets/                   # 音游切片、封套、徽章与鲸鱼中二企鹅图标库
│   ├── page.html                 # 主站入口 HTML5 骨架
│   ├── app.js / domain.js        # 前端交互与定数领域模型
│   ├── score-domain.js           # Rating / OP 核心纯算法计算模块
│   ├── theme-controller.js       # X-VERSE-X 与 MATE 双主题控制器
│   ├── evolution.js / avatars.js # 角色陪伴、台词互动与画廊
│   ├── server.js                 # 核心服务端请求路由器
│   ├── admin73.html / .js / .css # 独立管理后台页面与逻辑
│   ├── *.css                     # 分层视觉样式表 (xverse, progress, pearl 等)
│   └── catalog-24000.json        # 权威曲库快照索引
├── scripts/                      # 构建、转换与校验工具链
│   ├── compose.mjs               # 模板与样式拼装脚本
│   ├── build-cloudflare.mjs      # Cloudflare 产物转换主入口
│   ├── package-selfhost.mjs      # Standalone 自托管独立包生成
│   ├── test.mjs                  # 全套回归测试运行器
│   └── verify-release.mjs        # 发布产物一致性核对
├── deploy/                       # 部署专项目录
│   ├── cloudflare/               # Cloudflare Worker 生产部署
│   │   ├── wrangler.jsonc        # Cloudflare 配置文件 (D1 / Assets / Routes)
│   │   ├── entry.mjs / app.mjs   # 边缘入口脚本
│   │   └── public/               # 全量静态 CDN 资源 (160 项)
│   └── standalone/               # 独立自托管 Node.js 运行环境
│       ├── server.mjs / app.mjs  # 独立服务启动脚本
│       └── drizzle/              # 本地 SQLite 迁移配置
├── tests/                        # 52 组端到端自动化测试集
├── docs/                         # 项目规范文档与定数验证台账
└── releases/                     # 历史版本发行包归档 (ZIP / MANIFEST)
```

---

## 六、 部署与运维实操指南

### 6.1 方案 A：Cloudflare 边缘生产部署（推荐）
系统现已上线生产域名 `https://deepchuni.xyz`。如需发布新版本，执行以下流程：

1. **执行构建**：
   ```powershell
   cd "C:\Users\Cheems\Documents\ChatGPT\CHUNITHM 2"
   node scripts/build-cloudflare.mjs
   ```
2. **本地测试与校验**：
   ```powershell
   node scripts/test.mjs
   node scripts/verify-release.mjs
   ```
3. **部署至 Cloudflare Worker**：
   ```powershell
   cd deploy\cloudflare
   npx.cmd wrangler deploy
   ```
   > 构建产物会自动同步绑定的 D1 数据库 `deepchuni-v71` 及 160 项静态资产，并发布至 `deepchuni.xyz` 边缘节点。

### 6.2 方案 B：本地独立便携部署（Standalone Node.js）
适合离线、局域网或个人轻量自建：

1. **打包独立环境**：
   ```powershell
   node scripts/build.mjs
   node scripts/package-selfhost.mjs
   ```
2. **启动自托管服务**：
   ```powershell
   cd deploy\standalone
   node server.mjs
   ```
   服务将监听本地默认端口（如 `http://localhost:3000`），并在 `data/` 目录下自动生成自签名密钥与 SQLite 数据文件。

---

## 七、 安全、隐私与权限规范

1. **凭证脱敏与端到端加密**：
   - 用户绑定的个人第三方 Token / API 密钥在存入数据库前均使用 `AES-256-GCM` 进行信封加密。
   - 数据库即便遭遇只读泄露，攻击者在缺少服务端私钥 `DATA_KEY` 的情况下无法逆向解密数据源。
2. **密码学安全**：
   - 用户密码经由唯一随机盐（32 字节）与 PBKDF2（SHA-256，100,000 次哈希迭代）加固，杜绝彩虹表碰撞。
3. **管理权限双重校验**：
   - 管理权限严格绑定通过环境变量配置的 `ADMIN_USER_ID` 与 `ADMIN_USERNAME`，杜绝浏览器伪造管理员标记（生产环境建议叠加 Cloudflare Access Zero Trust）。
   - 严禁通过公开联系方式（如 QQ、好友码）找回或重置管理员密码，必须验证原密码。
4. **同源策略拦截（Origin Guard）**：
   - 所有的变动请求（POST / PUT / DELETE）均由服务端核验 `Origin` 与 `Sec-Fetch-Site`，彻底规避跨站请求伪造（CSRF）。

---

## 八、 总结与后续演进

「DeepChuni | 深度查分」从底层纯数字推分算法，到外层拟真街机视觉还原，构建了一套完备、稳健的现代音游服务技术体系。
后续将持续跟进官方最新版本（X-VERSE-X / MATE）曲库动向，保持定数档案的即时校正，为中二节奏玩家提供最专业、最纯粹的推分伴侣体验。

# CHUNITHM 官方美术素材抓取与 DeepChuni 主题制作完整指南

> **文档性质**：DeepChuni（CHUNITHM 查分台）官方美术资产溯源、自动化抓取与多主题全栈制作标准操作手册（适配 `v141` 及后续架构）  
> **整理日期**：2026-11-25  
> **版权声明**：所有 SEGA 官方网站、CHUNITHM-NET 及第三方查分器公开接口中的游戏立绘、背景、Logo、曲绘与称号图像版权均归 **©SEGA** 及相关权利人所有，仅限个人收藏、桌面壁纸与粉丝同人查分站非商业展示；制作时严禁 AI 重绘冒充官方原图，严禁非等比拉伸破坏原图比例。

---

## 目录

1. [方法溯源：从 B 站手工教程到 DeepChuni 自动化流水线](#1-方法溯源从-b-站手工教程到-deepchuni-自动化流水线)
2. [官方美术素材全渠道抓取方法](#2-官方美术素材全渠道抓取方法)
   - [2.1 渠道 A：Wayback Machine 追溯历代 SEGA 官网背景、动效层、Logo 与立绘（核心）](#21-渠道-awayback-machine-追溯历代-sega-官网背景动效层logo-与立绘核心)
   - [2.2 渠道 B：现役 SEGA 官网与官方角色目录（立绘 + 缩略图）](#22-渠道-b现役-sega-官网与官方角色目录立绘--缩略图)
   - [2.3 渠道 C：落雪查分器（LXNS）与 CHUNITHM-NET（曲绘、大头头像、称号、评级印章）](#23-渠道-c落雪查分器lxns与-chunithm-net曲绘大头头像称号评级印章)
   - [2.4 标准化官方素材包归档规范（兼做离线动态桌面壁纸）](#24-标准化官方素材包归档规范兼做离线动态桌面壁纸)
3. [DeepChuni 主题制作全流程（从原图到上线）](#3-deepchuni-主题制作全流程从原图到上线)
   - [3.1 Step 1：视觉定调与官方色盘提炼](#31-step-1视觉定调与官方色盘提炼)
   - [3.2 Step 2：五件套标准化 WebP 主题资产合成与入库](#32-step-2五件套标准化-webp-主题资产合成与入库)
   - [3.3 Step 3：JS 主题控制器、云端偏好与 `/qq-bot` 接入](#33-step-3js-主题控制器云端偏好与-qq-bot-接入)
   - [3.4 Step 4：CSS 三层主题架构编写（场景动效 / 全站令牌 / 街机 HUD）](#34-step-4css-三层主题架构编写场景动效--全站令牌--街机-hud)
   - [3.5 Step 5：PNG 导出画布适配（B50 / 分表 / 名片 / 定数表）](#35-step-5png-导出画布适配b50--分表--名片--定数表)
   - [3.6 Step 6：三端构建、自动化视觉巡检与部署](#36-step-6三端构建自动化视觉巡检与部署)
4. [新增一套主题的一页速查清单（Checklist）与实战避坑](#4-新增一套主题的一页速查清单checklist与实战避坑)

---

## 1. 方法溯源：从 B 站手工教程到 DeepChuni 自动化流水线

这套官方素材抓取方法最早源自 **2026-11-22** 提供的 B 站专栏教程：

- **参考教程**：《获取Chunithm/Maimai DX网页背景的个人方法》（作者：`Gz190614`，专栏 `cv28835897`）
- **链接**：`https://b23.tv/A5Nv8pJ`（解析至 `https://www.bilibili.com/opus/880028151761076276`）

原教程的核心洞察非常实用：**SEGA 官网（`chunithm.sega.jp`）虽然每次大版本换代都会覆写线上页面，但 Internet Archive Wayback Machine 完整保留了历代官网的 HTML、CSS、JS 与分层背景图/SVG**。原作者给出了浏览器手工抠图的办法；在制作 DeepChuni 的第三大官方主题 `PARADISE LOST`（`v117`–`v118`）以及优化 `X-VERSE-X` / `MATE` 时，我们将该方法完整升级为可复现的自动化工程流水线：

| 阶段 | 原教程（手工浏览器法） | DeepChuni 工程化流水线（脚本自动化） |
|---|---|---|
| 定位版本 | 手动打开 Wayback 日历找历史页面 | 调用 **Wayback CDX API** 按版本上线时间窗筛选 HTTP 200 快照 |
| 剥离原站源码 | F12 手动删 DOM，再「网页另存为」 | 使用 Wayback **`id_` 修饰符**直接下载未改写的原始 HTML / CSS / JS |
| 提取隐藏资源 | 逐个展开 `::before`/`::after`，悬停点开蓝色 URL 右键保存 | 正则扫描全部 CSS `url(...)`、JS 资源数组与 `data:image` 内联精灵图 |
| 下载与校验 | 手动下载放进 `_files` 文件夹 | 限速并发抓取 + **文件魔数校验**（防 HTML 报错页混入）+ 生成 `MANIFEST.json`（含尺寸与 SHA-256） |
| 场景再制作 | VSCode 手改 CSS 路径，导入 Lively Wallpaper 做桌面壁纸 | 1) 生成离线动态壁纸 HTML；2) 用 Pillow / Canvas 严格等比合成为 PC/移动/叠层/Logo **五件套 WebP** 接入全站三层 CSS 与 PNG 导出画布 |

---

## 2. 官方美术素材全渠道抓取方法

### 2.1 渠道 A：Wayback Machine 追溯历代 SEGA 官网背景、动效层、Logo 与立绘（核心）

#### 1) CHUNITHM 历代官网运行时间窗与架构特征

SEGA 官方主站 `https://chunithm.sega.jp/` 历经两次主要前端架构演进，抓取前先按目标版本选定时间窗口：

| 版本 | 日本运行参考时间窗（CDX `from` ~ `to`） | 官网静态资源路径特征 | 背景构成特点 |
|---|---|---|---|
| **CHUNITHM ~ CRYSTAL+** | `20150716` ~ `20210120` | `/assets/...`、`/lib/site.css`、`/root/root.css` | 静态平铺底图 + PNG 装饰元素 |
| **PARADISE / PARADISE LOST** | `20210121` ~ `20211103`（PL：`20210513` ~ `20211103`） | `/assets/chuniMainContents/{pc,sp}/`、`/storage/top_chara/paradise/`、`/lib/site.css`、`/root/root.css` | `800×800` 无缝故障底图 + 上下斜切条纹 + 3 色墨渍 + 20 帧涂鸦飞线雪碧图 |
| **NEW / NEW PLUS** | `20211104` ~ `20221012`（教程示例：`20220201031937`） | `/$site/components/chuniMainBg/`、`/$site/components.css`、`/root/root.css` | 既有 `.png.webp` / `.png` 图片，也有几何 `.svg` 动效元素（`triangle.svg` 等） |
| **SUN / SUN PLUS** | `20221013` ~ `20231213` | `/$site/components/chuniMainBg/`、`/$site/components.css` | 全图片分层构成，极易抽取 |
| **LUMINOUS / LUMINOUS PLUS** | `20231214` ~ `20241211` | `/$site/components/chuniMainBg/` | 背景采用视频 + 模糊滤镜叠加（抓视频抽关键帧或底图） |
| **VERSE / X-VERSE / X-VERSE-X** | `20241212` ~ `2026+` | `/$site/components/chuniMainBg/`、`info-chunithm.sega.com` | 完整天空晶界场景 + 旋转地球仪 + 棱镜角标分层 |
| **MATE** | 现行最新日服官网 | `/$site/components/chuniMainBg/mate_flot-*.png.webp`、`bg_sp.jpg.webp` | 暖阳底图 + 6 层浮游气泡/闪电/星形/滚动弹幕分层 |

#### 2) 方式一：浏览器手工抓取法（原 B 站教程步骤整理）

适合快速探索一个陌生版本的 DOM 结构，或仅需制作单页动态桌面壁纸：

1. 在浏览器打开目标版本的 Wayback 快照，例如 `NEW` 代：  
   `https://web.archive.org/web/20220201031937/https://chunithm.sega.jp/`
2. 按 `F12`（检查），在 `Elements` 面板逐个选中正文、导航、新闻框等前景元素按 `Delete` 删除（删错可 `Ctrl + Z`），在 `<body>` 内只保留核心背景容器（如新版架构的 `<div class="chuniMainBg">` 与 `<div class="effectBox">`，或旧版架构的 `.chuniMainContents` 背景与动画节点）；`<head>` 保留 CSS 样式表与 `<title>`/`icon`。
3. 浏览器右上角菜单 → 更多工具 → **将页面另存为** → 保存类型选 **`网页，完成 (*.htm; *.html)`**，生成 `xxx.html` 和同名的 `xxx_files/` 资源文件夹。
4. 此时直接双击本地 HTML 会缺背景图（因为 CSS 伪元素和动态类名引用的图片不会被浏览器自动保存）：
   - 回到原网页 DevTools，展开 `<div class="chuniMainBg">` 点击 **`::before`** / **`::after`**，右侧 Styles 面板会出现 `background-image: url(...)` 蓝色链接；
   - 悬停查看完整 Wayback URL（如 `https://web.archive.org/web/20220201033551im_/https://chunithm.sega.jp/$site/components/chuniMainBg/bg_top.png.webp`），点开右键另存到 `xxx_files/` 目录；
   - `.svg` 文件点开后按网页另存为保存；多个元素共用的贴图（如 `triangle.svg`）只需保存一份。
5. 用 VSCode 打开 `xxx_files/components.css`（及 `root.css`），搜索对应选择器（如 `html.webp .chuniMainBg::before`），将 `url(...)` 内文件名之前冗长的 `/web/<ts>im_/https://chunithm.sega.jp/.../` 前缀删掉，改为本地相对文件名（如 `url("./bg_top.png.webp")`），保存后即可离线完整播放。

#### 3) 方式二：Node.js 自动化全量抓取法（DeepChuni 生产级流程）

手工法在面对几十张分层资产（如 PARADISE LOST 的 81 件素材）时效率太低且容易遗漏。我们采用以下 **四步脚本流水线**：

**第一步：通过 CDX API 查找最完整的时间戳快照**

```js
// 示例：查询目标版本在运行期内的全部 HTTP 200 首页快照（按天去重）
async function queryCdx(targetUrl, from, to, limit = 30) {
  const api =
    `https://web.archive.org/cdx/search/cdx` +
    `?url=${encodeURIComponent(targetUrl)}` +
    `&from=${from}&to=${to}&output=json&filter=statuscode:200&collapse=timestamp:8&limit=${limit}`;
  const res = await fetch(api, { headers: { 'User-Agent': 'DeepChuni-AssetResearch/1.0' } });
  if (!res.ok) throw new Error(`CDX ${res.status}`);
  return res.json(); // 第 0 行为表头，第 1 行起 [urlkey, timestamp, original, mimetype, statuscode, digest, length]
}

// 实战案例（PARADISE LOST）：
// await queryCdx('https://chunithm.sega.jp/', '20210513', '20211103', 30);
// 挑出字节数大、位于版本中后期的多个候选时间戳，例如 20210827083535 / 20211020105237
```

**第二步：用 `id_` 修饰符拉取无污染的原始 HTML / CSS / JS 并自动扫描所有素材 URL**

> **核心技巧**：Wayback URL 中的 **`id_`**（identity）修饰符会返回网站当年存档的**原始字节**，不注入 Wayback 顶栏脚本，也不重写 CSS/HTML 中的链接，正则解析最干净！（图片也可以用 `id_` 或 `im_`，Wayback 会在给定时间戳无精确命中时自动 302 跳转到最接近的快照。）

```js
// 拉取原始 HTML/CSS/JS 并提取全部图片、SVG、视频与字体引用
async function fetchWaybackRaw(timestamp, origUrl) {
  const wbUrl = `https://web.archive.org/web/${timestamp}id_/${origUrl}`;
  const res = await fetch(wbUrl, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' } });
  return { ok: res.ok, status: res.status, finalUrl: res.url, text: res.ok ? await res.text() : '' };
}

function extractAssetRefs(cssOrJsText) {
  const refs = new Set();
  const rx = /(?:url\(["']?([^"')]+)["']?\)|["']([^"'\s]+\.(?:png|jpe?g|webp|svg|gif|mp4|webm|ico|woff2?)(?:\?[^"'\s]*)?)["'])/gi;
  for (const m of cssOrJsText.matchAll(rx)) {
    const u = (m[1] || m[2] || '').trim();
    if (u && !u.startsWith('data:')) refs.add(u);
  }
  return [...refs].sort();
}
```

同时别忘了检查三处容易漏掉的宝藏：
1. **CSS 内联精灵图**：搜索 `data:image/png;base64,` / `data:image/svg+xml`（例如 `PARADISE LOST` 的 `root.css` 里内联了原生 PNG 贴图，直接 Base64 解码即可提取）；
2. **JS 动态注入的立绘/背景数组**：搜索 `top_chara`、`chuniMainContents`、`chuniMainBg`、`mv/`、`kv/` 等路径前缀；
3. **官方 `@keyframes` 与滤镜参数**：把原站 CSS 里的 `@keyframes`、`animation-duration`、`hue-rotate(...)`、`brightness(...)` 记录下来（例如 `PARADISE LOST` 原站对 `line1.png` 施加了 `hue-rotate(209deg) brightness(160%)` 生成第三种青色飞线，这就是高还原度的秘诀）。

**第三步：批量限速抓取 + 文件魔数验证（防伪图/防 429）**

Wayback Machine 对高并发敏感，务必控制请求间隔（每次 `350~700ms`，遇 `429/503/504` 退避重试），并且在落盘前用**二进制文件头魔数**验明正身（绝不能仅信 HTTP 200 或 `Content-Type`）：

```js
function detectImageMagic(buf) {
  if (!buf || buf.length < 16) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return 'gif';
  if (buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00) return 'ico';
  const head = buf.subarray(0, 256).toString('utf8').trimStart();
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) return 'svg';
  return null;
}
```

抓取技巧：
- 如果带版本号查询串的 URL（如 `logo.png?2021`）返回 404，自动去掉 `?query` 重试；
- 若首选时间戳缺失某张图，按候选时间戳列表（版本中期、后期、上线初期）依次回退；
- 最终生成 `MANIFEST.json`，逐项记录本地路径、原始 SEGA URL、Wayback 命中 URL、字节大小、像素宽高、SHA-256 哈希。

---

### 2.2 渠道 B：现役 SEGA 官网与官方角色目录（立绘 + 缩略图）

无需 Wayback，直接访问 SEGA 官方静态端点（均已写入项目脚本 `scripts/import-avatar-catalog.py` 与 `src/avatar-server.js`）：

| 素材类别 | 官方地址模式 | 说明与注意事项 |
|---|---|---|
| **现行版本官网分层** | `https://chunithm.sega.jp/$site/components/chuniMainBg/*` | 如 `bg_sp.jpg.webp`、`mate_flot-1.png.webp` ~ `mate_flot-6.png.webp` 等，直接 F12 Network / 抓 `components.css` 即可 |
| **官网新闻与宣传主视觉** | `https://info-chunithm.sega.jp/`、`https://info-chunithm.sega.com/`、`https://www.sega.co.jp/release/images/...` | 官方新闻稿高清 Logo、宣传底图（如 `X-VERSE-X` 主视觉与 Logo） |
| **全量角色目录 JSON** | `https://chunithm.sega.jp/storage/json/chara.json` | 包含 `page`（版本系列）、`id`、`name`、`label`、`artist`、`release` 等权威字段 |
| **角色完整全身立绘** | `https://chunithm.sega.jp/storage/chara/{page}/illustration/{id}.webp` | 原画无裁切透明 WebP，用于【我的角色】、Avatar 角色库与角色故事 |
| **角色官方半身缩略图** | `https://chunithm.sega.jp/storage/chara/{page}/thumbnail/{id}.webp` | `260×260` 官方构图半身图，用于无游戏 ID 的名片头像兜底 |

> **关键坑点**：`chunithm.sega.jp` 的部分 `.webp` 资产响应头会返回 `Content-Type: binary/octet-stream`。服务端代理（见 `src/avatar-server.js` 的 `avatarImageType()`）必须读取字节魔数并纠正为真实的 `image/webp`，同时配合 `R2`（`public-assets/avatars/`）与 Edge Cache 持久化缓存。

---

### 2.3 渠道 C：落雪查分器（LXNS）与 CHUNITHM-NET（曲绘、大头头像、称号、评级印章）

DeepChuni 中与单曲、称号、玩家资料直接绑定的游戏贴图来自以下公开静态源（均有对应维护脚本）：

| 素材类别 | 来源 URL 规则 | 项目内对应脚本 / 模块 | 处理规范 |
|---|---|---|---|
| **乐曲封面（曲绘）** | 1. `https://assets2.lxns.net/chunithm/jacket/{songId}.png`<br>2. `https://new.chunithm-net.com/chuni-mobile/html/mobile/img/{filename}`<br>3. 备用 `https://assets.lxns.net/chunithm/jacket/{songId}.png` | `scripts/prepare-jackets90.py`<br>`src/jacket-thumbs90.json` | 校验真实格式后等比缩放至最大 `256×256` WebP（`quality=82`），按内容 SHA-256 命名去重，存入 `src/assets/jackets90/`；打包时复制到 `deploy/cloudflare/public/_jackets/` |
| **角色方形大头头像** | `https://assets2.lxns.net/chunithm/character/{gameId}.png`（目录接口：`https://maimai.lxns.net/api/v0/chunithm/character/list`） | `scripts/import-avatar-catalog.py`<br>`src/avatar-server.js`（`/theme/:id?head=1`） | 仅用于**名片头像**与**排行榜头像**；【我的角色】与 Avatar 库保持完整全身立绘 |
| **版本称号贴图** | `https://assets2.lxns.net/chunithm/trophy/{id}.png` | `scripts/import-trophy-art.py`<br>`src/assets/trophies/` | 转为 **无损透明 WebP**（`lossless=True, method=6`），不重绘、不拉伸 |
| **评级与点灯印章** | `https://maimai.lxns.net/assets/chunithm/`（SS/SSS/SSS+/FC/AJ/AJC 等） | 内置 `src/runtime-assets.json` | 原始比例展示（`object-fit: contain`），禁止压扁变形 |

---

### 2.4 标准化官方素材包归档规范（兼做离线动态桌面壁纸）

抓取完某个版本的全量官网素材后，建议统一按 `releases/CHUNITHM_<VERSION>_Assets/` 结构整理归档（参考已落地的 `releases/CHUNITHM_PARADISE_LOST_Assets/`）：

```text
CHUNITHM_<VERSION>_Assets/
├── 01_backgrounds/           # 核心背景底图、上下斜切条纹、墨渍、飞线/浮游动效雪碧图、SVG
├── 02_logos_icons/           # PC/SP 官方透明 Logo、页脚 Logo、favicon、touchIcon、OG 主视觉
├── 03_characters_keyvisual/  # 官网首页分层角色透明 PNG、移动端角色合图、企鹅贴纸
├── 04_ui_decorations/        # 导航条、页脚横幅、标题条、九宫格切片、按钮雪碧图、内联 PNG
├── 05_wallpaper_html/        # 两套离线动态网页壁纸（纯背景版 + 含角色主视觉版，可直接拖入 Lively Wallpaper / Wallpaper Engine）
├── 06_source_css_js/         # 原站存档的 index.html、site.css/components.css、root.css、site.js/root.js
├── MANIFEST.json             # 全部文件的像素尺寸、字节数、SHA-256 与 Wayback 原始溯源 URL
└── README.md                 # 目录说明、提取出的官方配色表与壁纸使用说明
```

**制作离线动态壁纸的要点**（可一鱼两吃）：
- 直接还原原站 `site.css` / `components.css` 中的 `@keyframes` 与图层定位，将所有远程 URL 指向相对路径 `../01_backgrounds/...`；
- 在 **Lively Wallpaper** 中务必于「设置 → 系统 → 网页浏览器」切换为 **`WebView2`**（默认 CefSharp 对新版 CSS/WebP 易报错），直接拖入 `05_wallpaper_html/index.html` 即可 60fps 离线运行；在 **Wallpaper Engine** 中选择「打开离线壁纸」即可。

---

## 3. DeepChuni 主题制作全流程（从原图到上线）

要在 DeepChuni 中把一套抓回来的官方素材做成与 `X-VERSE-X`、`MATE`、`PARADISE LOST` 同等水准的官方级主题（假设新主题 ID 为 `<id>`，如 `sun` 或 `luminous`），需完整走通以下 **6 个步骤**。

### 3.1 Step 1：视觉定调与官方色盘提炼

1. **先判定明暗体系**：
   - **浅色高透系**（如 `X-VERSE-X` 苍穹晶界、`MATE` 暖阳电音）：卡片用高明度磨砂晶瓷（`rgba(247~255, ..., 0.88~0.96)`），文字用深色墨阶（`#0f1d36` / `#232036`）。
   - **深色黑曜石系**（如 `PARADISE LOST` 曜石霓虹）：必须开启 `color-scheme: dark`，卡片全面采用深烟熏黑曜石玻璃（`rgba(12~26, ..., 0.84~0.94)`），文字用高明度浅色（`#f0faf8` / `#b8d4de`），并做好**全站零残留白块（0 white slabs）**与**低对比文字清扫**（如紫区 Rating、未解禁管理、弹窗输入框、筛选胶囊等）。
2. **从官方原图与 CSS 提炼核心色盘**：
   - **主底色（Canvas Base）**：底图主色，用于 `body` 底色与未加载完成时的防白闪衬底；
   - **主/次强调色（`--ds-accent` / `--ds-accent-2` / `--ds-accent-3`）**：取自官方 Logo 高光、斜纹与核心视觉粒子；
   - **顶边棱镜光带（`--ds-prism-line`）**：2~4 色官方特征渐变，用于卡片顶部 `3px` 街机饰带；
   - **三级墨色（`--ds-ink` / `--ds-ink-2` / `--ds-ink-muted`）**：主标题对比度 `≥ 7:1`，次要说明文字 `≥ 4.5:1`。

---

### 3.2 Step 2：五件套标准化 WebP 主题资产合成与入库

DeepChuni 采用统一的 **「五件套 WebP」** 主题资产契约，所有文件存放在 `src/assets/theme45/`，严格保持原始长宽比、绝不拉伸：

| 资产 Key（`src/theme-assets.json`） | 文件路径 | 推荐规格 | 用途与合成要点 |
|---|---|---|---|
| `art-<id>-pc` | `theme45/art-<id>-pc.webp` | `1920×1080` RGB WebP（`q=80`） | 桌面端固定底层场景。**关键**：把少量边缘特征元素（如斜切条纹、低透明度边角纹样）烘焙进底图，确保在 **`动效 OFF`（`lowmotion`）** 停掉叠层动画时仍一眼识别版本 |
| `art-<id>-mobile` | `theme45/art-<id>-mobile.webp` | `750×1334` RGB WebP（`q=80`） | 移动端竖屏专属场景。优先基于官方 `sp/` 竖屏素材独立构图合成，严禁直接把横屏图压扁 |
| `art-<id>-<layer1>` | `theme45/art-<id>-<layer1>.webp` | `1920×1080`（或正方形）RGBA WebP（`q=82`） | `.xvx-scene::before` 动效叠层 1（如 `xvx-globe`、`mate-float`、`paradiselost-ink`） |
| `art-<id>-<layer2>` | `theme45/art-<id>-<layer2>.webp` | `1920×1080` RGBA WebP（`q=82`） | `.xvx-scene::after` 动效叠层 2（如 `xvx-corner`、`mate-bubbles`、`paradiselost-lines`） |
| `art-<id>-logo` | `theme45/art-<id>-logo.webp` | 原比例 RGBA WebP（`q=90`） | 顶栏、页脚及 PNG 导出海报使用的官方透明 Logo，100% 保持原尺寸宽高比 |

#### 两种实战合成工艺

- **工艺 1：Python Pillow 合图（推荐用于平铺底图、雪碧图抽帧、像素级色相还原）**  
  以 `PARADISE LOST` 为例：
  1. 将 `800×800` 的 `pc_bg.jpg` 无缝平铺至 `1920×1080` 与 `750×1334`；
  2. 按原比例将 `pc_bg_red.png`（右上翡翠斜纹）与 `pc_bg_blue.png`（左下皇家紫斜纹）分别 `alpha_composite` 到四角；
  3. 扫描 `pc_line1.png` / `pc_line2.png`（`1000×1600` 20 帧序列雪碧图，每帧高 `80px`）自动找出水平跨度最饱满的一帧，并用 HSV 通道做 `+209°` 色相旋转与 `1.45×` 提亮复刻原站 CSS 滤镜，合成独立的 `art-paradiselost-lines.webp`；
  4. 全部以 `Image.save(..., 'WEBP', quality=80~90, method=6)` 输出，整套 5 张图总计仅 ~`430 KB`。

- **工艺 2：Playwright + HTML5 Canvas 合图（推荐用于多层混合叠加与复杂渐变）**  
  以 `MATE` 移动端 `art-mate-mobile.webp` 为例：  
  用 Playwright 启动无头浏览器，在 `750×1334` 的 `<canvas>` 上依次叠加暖黄渐变、斜纹条带、官方 `bg_sp.jpg.webp`、以及 `mate_flot-1` ~ `mate_flot-6` 浮游气泡/闪电/星形分层，配合 `ctx.filter = 'saturate(1.22) contrast(1.06)'` 调色，最后 `canvas.toDataURL('image/webp', 0.84)` 导出。

#### 注册与零 Worker 体积膨胀机制

1. 在 `src/theme-assets.json` 中注册这 5 个键（例：`"art-<id>-pc": { "file": "theme45/art-<id>-pc.webp", "type": "image/webp" }`）；
2. 在 `src/assets/theme45/SOURCES.txt` 中补记素材来源、快照日期与压缩包出处；
3. 无需手动改路由：`scripts/compose.mjs` 会自动把 `theme-assets.json` 打包进 `THEME_ASSETS`，`scripts/prepare-cloudflare.mjs` 会自动把每个素材按 SHA-256 剥离至 Cloudflare 静态边缘存储 `deploy/cloudflare/public/_bundled/<sha256>`（通过 `env.ASSETS` 分发），**不会消耗 Cloudflare Worker 的代码体积配额**；前端直接通过 `/theme/art-<id>-pc` 等同源路径访问。

---

### 3.3 Step 3：JS 主题控制器、云端偏好与 `/qq-bot` 接入

新增主题时必须同步更新以下 **4 个 JS 文件**：

1. **`src/theme-controller.js`**（核心切换引擎）：
   - `ART_THEME_VALUES117`：加入新主题 ID（如 `['auto', 'xvx', 'mate', 'paradiselost', '<id>']`）；
   - `resolvedArtTheme(preference, version)`：决定选择「自动」时哪些定数版本号自动映射到该主题（例如 `Number(version) === 25000 ? 'mate' : Number(version) <= 15500 ? 'paradiselost' : 'xvx'`）；
   - `artThemeOptions()`：新增 `<option value="<id>">显示名</option>`；
   - `artThemeDisplayName(theme)`：返回顶栏 `alt` 与徽标显示名称；
   - `applyVisualTheme()` 会自动设置 `document.body.dataset.artTheme = theme` 并把顶栏 `.brand > img` 与页脚 `.footer-identity img` 切换到 `/theme/art-<id>-logo`。
2. **`src/features105.js`**（账号云端偏好漫游）：
   - 将 `prefs.artTheme` 校验白名单同步扩充新主题 ID（`['auto', 'xvx', 'mate', 'paradiselost', '<id>'].includes(prefs.artTheme)`），使登录用户跨设备自动漫游主题偏好。
3. **`src/server.js`**：
   - `PUT /api/preferences` 已允许 `artTheme` 字段；核对若存在枚举校验则同步加入新主题 ID。
4. **`src/qqbot132.js`**（独立 `/qq-bot` 绑定终端页）：
   - 放行 `?theme=<id>` 查询参数，在 `themeTabs` 中增加切换入口，并在 `<style>` 中补齐 `html[data-theme="<id>"]` 的 CSS 变量（注意 `/qq-bot` 严格遵守 `Content-Security-Policy: script-src 'self'`，仅用纯 CSS 变量 + URL 参数切主题，**禁止写入内联 `<script>`**）。

---

### 3.4 Step 4：CSS 三层主题架构编写（场景动效 / 全站令牌 / 街机 HUD）

在 `scripts/compose.mjs` 的 `cssFiles` 拼接顺序中，最后三个核心主题层依次是：`evolution.css` → `design-system114.css` → `overhaul139.css` → `arcade-hud141.css`（越靠后优先级越高）。制作新主题按以下三层逐层铺设：

#### 第一层：背景场景、GPU 动效与低动效契约（`src/evolution.css`）

```css
/* 1. 基础语义变量与页面防白闪底色 */
body[data-art-theme=<id>] {
  --art-accent: #...;
  --art-deep: #...;
  --art-soft: #...;
  --art-line: #...;
  --art-label: 'THEME NAME';
  background: #...;
}

/* 2. 桌面端背景主图 + 两个 GPU 合成动效叠层（仅动画 transform / opacity，严禁动画 top/left/filter） */
body[data-art-theme=<id>] .xvx-scene {
  background-image: url('/theme/art-<id>-pc') !important;
  background-color: #... !important;
}
body[data-art-theme=<id>] .xvx-scene:before {
  inset: 0; width: 100%; aspect-ratio: auto; left: 0; bottom: 0;
  background: url('/theme/art-<id>-<layer1>') center/cover no-repeat;
  opacity: .78;
  animation: art-<id>-l1 18s ease-in-out infinite alternate;
}
body[data-art-theme=<id>] .xvx-scene:after {
  inset: 0;
  background: url('/theme/art-<id>-<layer2>') center/cover no-repeat;
  opacity: .75;
  transform: translateZ(0) !important;
  will-change: transform, opacity !important;
  animation: art-<id>-l2 14s ease-in-out infinite alternate;
}

/* 3. 移动端竖屏专属原图（<= 760px） */
@media (max-width: 760px) {
  body[data-art-theme=<id>] .xvx-scene {
    background-image: url('/theme/art-<id>-mobile') !important;
    background-position: center top !important;
  }
}
```

> **动效 OFF 与移动渲染契约**：`evolution.css` 已对 `body.lowmotion .xvx-scene:before, :after` 及 `@media (prefers-reduced-motion: reduce)` 统一禁用动画；任何新主题新增的局部装饰动画也必须绑定 `body.lowmotion` 停用，确保「动效 OFF」下全页运行中动画数量严格为 **`0`**、且移除昂贵的 `backdrop-filter` 改用高质静态晶瓷面。

#### 第二层：全站设计令牌与组件覆盖（`src/design-system114.css` & `src/overhaul139.css`）

- 补齐 `--ds-*`、`--glass-*`、`--ui-*` 全套表面、边框、阴影、主按钮/激活态胶囊、输入框与原生 `<select>/<option>` 样式；
- **深色主题关键注意点**：
  1. `xverse.css` 早期规则给顶栏 Logo 设了 `mix-blend-mode: multiply`，在深色顶栏下会让官方 Logo 变黑发暗，深色主题必须覆写为 `mix-blend-mode: normal` 并辅以柔和 `drop-shadow`；
  2. 保留 CHUNITHM 原生五档玩家底板（`possession-silver` / `gold` / `platina` / `rainbow` 及榜单行对应金属底板）的金属质感与高对比深色字，只把**无底板（`possession-none` / `board-none`）**与普通外框面板暗黑化；
  3. 核查全部 15+ `<dialog>` 弹窗（外观设置、未解禁管理 `#opLocksDialog`、B50 模拟沙盒 `#b50SandboxDialog105`、故事典藏 `#storyArchiveDialog139`、导出弹窗 `#shareExportDialog`、ChuniSupport 统计弹窗等），杜绝旧样式的白底与暗紫字残留。

#### 第三层：主题按需分包与语义令牌层（`splitCssMap198` + `docs/UI_DESIGN_SYSTEM.md`）

> **重要工程红线（同步 `docs/ENGINEERING.md` & `docs/UI_DESIGN_SYSTEM.md`）**：
> 历史版本（`v141`–`v164`）曾在 `arcade-hud141.css` 及部分历代主题文件中大量使用 `:not(#_):not(#__)` 与 `!important` 抢权重；**现行规范已严禁新增 `:not(#_)` 或 `!important`**（由 `node scripts/debt-check.mjs` 硬门禁拦截）。
>
> 当前架构支持 **11 套经典官方主题 + Clean 浅/暗皮肤**，其中 `xvx / mate / paradiselost` 位于主包，其余历代主题与 Clean 皮肤均通过 `scripts/compose.mjs` 的 `splitCssMap198` 按需加载。制作新主题或维护既有主题时，应将所有颜色、表面、边框与阴影收口为 `body[data-art-theme="<id>"]` 下的标准 `--ds-*` / `--hud-*` 语义令牌，避免新增重复覆写或权重黑魔法：

```css
body[data-art-theme="<id>"] {
  /* 基础墨色与强调色（完整契约见 docs/UI_DESIGN_SYSTEM.md） */
  --ds-ink: ...;
  --ds-ink-2: ...;
  --ds-ink-muted: ...;
  --ds-accent: ...;
  --ds-accent-2: ...;
  --ds-prism-line: linear-gradient(90deg, ...);

  /* 3 层街机景深架构：外壳 Shell → 内嵌玻璃槽 Sub-Bay → 水晶徽章底座 Tile */
  --hud-surface: linear-gradient(90deg, ...) top left / 100% 3px no-repeat, linear-gradient(...);
  --hud-border: ...;
  --hud-shell-shadow: ...;
  --hud-subrail-bg: ...;
  --hud-subrail-border: ...;
  --hud-tile-bg: ...;
  --hud-tile-border: ...;
  --hud-recess-bg: ...;
  --hud-recess-border: ...;
  --hud-accent-bar: ...;

  /* 棱镜切角进度光轨 */
  --hud-track-outer-bg: ...;
  --hud-track-bg: ...;
  --hud-main-rail-rim: ...;
  --hud-main-track-glow: ...;
  --hud-track-tick: ...;
}
```

并在对应主题样式文件的 `@media (max-width: 760px)` 块中同步声明移动端竖屏原图规则，以及 `body.lowmotion` 下的静态晶瓷表面。

---

### 3.5 Step 5：PNG 导出画布适配（B50 / 分表 / 名片 / 定数表）

DeepChuni 的所有图片导出（B50 海报、自定义分表、个人名片、全等级分数列表、定数表图片）共用 Canvas 主题引擎，需同步补齐：

1. **`src/share-export.js`**：
   - 在 `SHARE_EXPORT_THEMES108` 中新增 `<id>` 完整主题配置（核心字段：`id`、`name`、`badge`、`bgStops`、`glowA/B/C`、`gridColor`、`stripeColor`、`accentBar`、`ink`、`inkSub`、`inkMuted`、`pillBg/Border/Text`、`cardBg/cardBgTop/cardBorder/cardShadow/cardDivider`、`sectionBg/Border/Accent/AccentAlt/Icon`、`rankChipBg`、`kpiBg/Border`、`watermark`、`scoreNormal`、`footerInk`、`isDark`）；
   - 更新 `shareExportThemeSpec108()` 与弹窗中的主题白名单数组；
   - 在预加载素材列表中自动加载 `/theme/art-<id>-pc`、`/theme/art-<id>-logo` 以及该主题专属的叠层（如 `layer1`/`layer2`）；
   - 在 `shareCanvasThemeBackdrop108()` 中编写该主题的背景合成与氛围光晕，在 `src/board-art.js` 的 `shareBoardSpec108()` 中处理深色主题下的无底板名片卡片；
   - 在导出弹窗 HTML 中增加新主题的可视化预览色块卡片按钮（并配齐 `src/features107.css` 对应色块样式）。
2. **`src/level-export99.js`**：
   - 自动复用 `shareExportThemeSpec108()` 与 `shareCanvasThemeBackdrop108()`，只需确认顶部/底部留白与深浅色文字对比度正常。

---

### 3.6 Step 6：三端构建、自动化视觉巡检与发布流程

按以下标准顺序构建与验证，缺一不可：

```sh
# 1. 源码合成与三端构建
npm run build:cloudflare
npm run package:selfhost

# 2. 产物一致性、债务门禁与首屏预算校验
npm run validate
npm run dx:doctor
node scripts/verify-release.mjs
node scripts/debt-check.mjs
node tests/first-load-budget.mjs

# 3. 自动化多主题 × 多视口 × 双状态（游客/登录）Playwright 视觉巡检
node scripts/dx-ui-audit.mjs --themes xvx,mate,paradiselost,star,origin,clean-light,clean-dark --personas guest,player --dialogs
```

**发布方式（遵循 `AGENTS.md` 与 `docs/DEV_SITE.md`）**：
- **先推测试站验收**（需用户要求或同意更新测试站）：将功能分支合入共享 `dev` 分支并推送，由 `.github/workflows/deploy-dev.yml` 自动部署至 `https://dev.deepchuni.xyz` 进行真机与真实账号验证；
- **正式上线走 PR 自动部署**：向 `main` 提 PR，待 CI 通过并合入 `main` 后，由 `.github/workflows/deploy-prod.yml` 自动完成构建、部署与冒烟检查。**不要在本地对生产环境手动运行 `wrangler deploy`**（自建实例除外）。

上线后必查：
- `https://deepchuni.xyz/healthz` 与 `https://deepchuni.xyz/api/build` 版本号与修订哈希一致；
- 全部 `/theme/art-<id>-*` 资产返回 HTTP 200 且 `Content-Type: image/webp`；
- 实机核查 6 视口（`320×568`、`375×812`、`812×375`、`768×1024`、`1024×768`、`1440×900`）下游客态与已登录态、主页、成绩表、分类 OP、统计/对比、排行榜、弹窗、导出海报、`动效 OFF`、`无底板` 与 `有底板` 状态。

---

## 4. 新增一套主题的一页速查清单（Checklist）与实战避坑

### 快速 Checklist

- [ ] **素材抓取**：CDX 查时间戳 → `id_` 抓原站 HTML/CSS/JS → 正则提取全部图片/SVG/内联 PNG → 魔数校验落盘 + `MANIFEST.json` 归档
- [ ] **五件套合成**：`art-<id>-pc.webp`（1920×1080）、`art-<id>-mobile.webp`（750×1334）、双叠层 RGBA WebP、`art-<id>-logo.webp`（原比例）放入 `src/assets/theme45/`
- [ ] **清册登记**：更新 `src/theme-assets.json` 与 `src/assets/theme45/SOURCES.txt`
- [ ] **JS 联动**：更新 `src/theme-controller.js`、`src/features105.js`（偏好同步）、`src/qqbot132.js`（`/qq-bot` 独立页）
- [ ] **CSS 分层与令牌**：按 `docs/UI_DESIGN_SYSTEM.md` 与 `docs/ENGINEERING.md` 定义 `--ds-*` / `--hud-*` 语义令牌及移动端/低动效规则（接入 `splitCssMap198`，严禁新增 `:not(#_)` 或 `!important`）
- [ ] **导出同步**：更新 `src/share-export.js`（`SHARE_EXPORT_THEMES108` + 弹窗切换卡）与 `src/features107.css`
- [ ] **测试验证**：更新对应主题测试 → 运行 `dx-ui-audit.mjs` + `debt-check.mjs` + `first-load-budget.mjs` + `verify-release.mjs`
- [ ] **安全发布**：用户要求或同意时先推 `dev` 测试站验证，再开 PR 合并 `main` 由自动部署工作流上线，并核验 `/healthz`、`/api/build` 与 `/theme/art-<id>-*` 200 响应

### 实战踩坑速查表

| 踩坑现象 | 根因 | 标准解法 |
|---|---|---|
| Wayback 下载回来的 `.png` 打不开 | Wayback 偶发返回 200/503 HTML 报错页或重定向壳 | 强制用 **`id_`** 修饰符 + 落盘前校验二进制文件头魔数 |
| SEGA 官网 `.webp` 在浏览器中变下载或裂图 | `chunithm.sega.jp` 部分 WebP 返回 `binary/octet-stream` | 服务端按魔数识别并覆盖 `Content-Type: image/webp`（见 `src/avatar-server.js`） |
| 深色主题顶栏官方 Logo 发黑发灰 | 历史 `xverse.css` 写了 `.brand > img { mix-blend-mode: multiply }` | 深色主题显式覆写为 `mix-blend-mode: normal` 并加柔和微光 |
| 深色主题出现大块刺眼白底卡片或暗紫字看不清 | 旧版 CSS（如 `interface82/85/86.css`、`record.css`）硬编码浅色背景或残留未定义 CSS 变量 | 改原处消除硬编码色值，统一消费 `--ds-*` / `--hud-*` 语义令牌（严禁新增 `:not(#_)`），并用 `dx-ui-audit.mjs` 扫描全暗色主题 `0 white slabs` 与 WCAG 文字对比度 |
| 开启「动效 OFF」后仍有动画或掉帧 | 遗漏了自定义 `@keyframes` 或 `.net-title-plate` 虹光动画，或保留了高耗 `backdrop-filter` | 统一纳入 `body.lowmotion` 与 `prefers-reduced-motion: reduce` 零动画规则，静瓷面改用高质实心渐变底 |
| 手机端访问后看不到新主题或旧缓存不生效 | 固定查询串或强缓存导致浏览器复用旧资源 | 通过 `scripts/compose.mjs` 自动更新 `cssRevision`/`appRevision`/`storyRevision`；资产文件按内容哈希分发至 `_bundled/<sha256>` |
| 曲绘或立绘在窄屏被压扁 | 容器写死宽高且 `object-fit` 误用 `fill` | 全站立绘、Logo、曲绘、评级印章严格遵守 `object-fit: contain`（方形头像位除外，采用专用大头头像 `/theme/:id?head=1` 与头脸居中算法） |

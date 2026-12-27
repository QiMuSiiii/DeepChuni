# DeepChuni 角色库与称号库维护指南（协作者手册）

本文档说明如何在 DeepChuni 代码仓库中新增或修改**角色库（Avatar）**与**称号库（Trophy）**，包括文件路径、字段规范、图片规则、本地校验及上线生效流程。

---

## 一、文件总览（一表看懂）

| 维护目标 | 需要编辑的文件 | 影响的前端位置 | 合并 `main` 后生效方式 |
| :--- | :--- | :--- | :--- |
| **角色库（官方/在线图）** | `src/avatar-catalog.json` | 角色库、主页立绘、排行榜头像、全站导图 | 自动部署后 **1～2 分钟立刻生效** |
| **角色库（自定义本地图）** | `src/assets/<id>.webp`<br>`src/theme-assets.json`<br>`src/avatar-catalog.json` | 同上 | 自动部署后 **1～2 分钟立刻生效** |
| **基础称号目录（佩戴/颜色）** | `src/trophy-catalog109.json` | 佩戴称号选择器、已拥有称号底色渲染 | 合并后需同步 R2 `catalog-data/`* |
| **称号图鉴与关联曲目** | `src/trophy-guide158.json` | 工具箱「称号查询」、查看歌曲底部「相关称号」 | 合并后需同步 R2 `catalog-data/`* |
| **版本制霸牌条件** | `src/profile-trophies.json` | 收藏品进度 / 版本牌子（Spirit / Tribute / Legend）与导图 | 合并后需同步 R2 `catalog-data/`* |

> *说明：线上 Worker 启动后优先从 Cloudflare R2 `catalog-data/` 热加载称号与曲库数据。修改上述 3 个称号文件合并到 `main` 后，需由持有 R2 密钥的站点维护者执行一次 R2 同步脚本（见第四节），否则线上仍会优先读取 R2 里的旧版数据。

---

## 二、如何新增 / 修改「角色库」

角色库支持两种添加方式：优先使用**方式 A（官方/落雪/Wiki 原图回源，不占 Worker 体积）**；只有自定义/原创图片才用**方式 B（打包静态资源）**。

### 方式 A：新增官方 / 落雪 / Wiki 已有原图的角色（推荐）

编辑 **`src/avatar-catalog.json`**，在 `avatars` 数组中追加一条对象（并同步将顶部 `meta.total` 加 `1`）：

```json
{
  "id": "character-99999",
  "name": "角色名称（建议保留官方日文原名）",
  "gameId": 99999,
  "kind": "game",
  "series": "chunithm-mate",
  "seriesName": "MATE",
  "label": "",
  "artist": "画师名（可选）",
  "release": "2026/12/10",
  "aliases": ["常用中文简称", "外号"],
  "image": "https://assets2.lxns.net/chunithm/character/99999.png",
  "format": "webp",
  "detail": "游戏角色 · ID 99999"
}
```

#### 字段说明与注意事项
1. **`id`（必填，全局唯一）**：
   - 游戏内标准角色建议使用 `character-<gameId>`（如 `character-11`）；吉祥物使用 `mascot-<gameId>`。
   - 切勿与已有条目的 `id` 重复。
2. **`gameId`（游戏内角色时必填）**：
   - 整数 ID；玩家同步成绩或直连后，站点会通过 `gameId` 自动匹配角色立绘与真实 RANK。
   - 站点自动拉取大头头像时，也会依据 `gameId` 从 `https://assets2.lxns.net/chunithm/character/<gameId>.png` 获取。
3. **`image`（图片回源白名单）**：
   - 服务端 `src/avatar-server.js` 仅允许从以下 **3 个 HTTPS 域名**回源拉图（首次访问自动缓存进 R2）：
     - `https://chunithm.sega.jp/...`（SEGA 官网立绘）
     - `https://assets2.lxns.net/...`（落雪官方大头图）
     - `https://static.wikitide.net/...`（CHUNITHM Story Wiki 高清全身立绘）
   - **其他外部图床链接会被服务端直接拦截，无法显示。**
4. **切勿随意添加 `"fullBodyR2": "v216"`**：
   - 该字段仅用于已经提前上传至 R2 `public-assets/avatars-full-v216/<id>` 的历史全量 HDD 立绘；新增角色若未提前上传至 R2 而误填该字段，会导致立绘无法回源。
5. **可选 `series` 与 `seriesName` 对照表**：

| `series` | `seriesName` | 适用范围 |
| :--- | :--- | :--- |
| `chunithm` | `CHUNITHM～PARADISE` | 旧框初代至 PARADISE 系列 |
| `chunithm-new` | `NEW` | CHUNITHM NEW / NEW+ |
| `chunithm-sun` | `SUN` | CHUNITHM SUN / SUN+ |
| `chunithm-luminous` | `LUMINOUS` | CHUNITHM LUMINOUS / LUMINOUS+ |
| `chunithm-verse` | `VERSE` | CHUNITHM VERSE |
| `chunithm-x-verse` | `X-VERSE` | CHUNITHM X-VERSE |
| `chunithm-x-verse-x` | `X-VERSE-X` | CHUNITHM X-VERSE-X |
| `chunithm-mate` | `MATE` | CHUNITHM MATE |
| `irodori-midori` | `彩绿 / イロドリミドリ` | 彩绿角色与 Q 版立绘 |
| `cardmaker` | `CARD MAKER` | Card Maker 系列 |
| `game` | `其他角色` | 联动 / 其余常规游戏角色 |
| `deepchuni` | `默认 Avatar` | 站点原创 / 吉祥物形象 |

---

### 方式 B：新增自定义 / 本地图片角色（不在上述 3 个域名内）

如果要新增原创形象或本地图片（不依赖官方图床），请按以下 3 步操作：

1. **准备图片并放进 `src/assets/`**
   - 建议转为 `.webp` 格式，**单张控制在 `150 KB` 以内**（静态打包资源会进入 Worker bundle，请勿塞入数 MB 的未压缩大图）。
   - 保存为：`src/assets/<角色ID>.webp`（例如 `src/assets/custom-my-chara.webp`）。

2. **在 `src/theme-assets.json` 注册静态资源映射**
   ```json
   "custom-my-chara": {
     "file": "custom-my-chara.webp",
     "type": "image/webp"
   }
   ```
   *(若图片为 PNG，则 `type` 填 `"image/png"`。)*

3. **在 `src/avatar-catalog.json` 追加条目（`kind` 必须为 `"bundled"`，`image` 为 `null`）**
   ```json
   {
     "id": "custom-my-chara",
     "name": "自定义角色名",
     "detail": "站点自定义形象",
     "kind": "bundled",
     "series": "deepchuni",
     "seriesName": "默认 Avatar",
     "label": "",
     "artist": "",
     "release": "",
     "aliases": ["常用简称"],
     "format": "webp",
     "image": null
   }
   ```

---

## 三、如何新增 / 修改「称号库」

称号数据按职责拆分为 **3 个 JSON 文件**，根据要维护的内容修改对应文件即可。

### 1. 基础称号目录：`src/trophy-catalog109.json`
- **用途**：控制全站「编辑资料 → 佩戴称号」的完整可选称号列表，以及直连/同步后已拥有称号的底色渲染。
- **格式**：顶层为 JSON 数组，每项结构如下：

```json
{
  "id": 99999,
  "name": "称号文字",
  "color": "rainbow"
}
```

- **`color` 可选枚举**：
  - `normal`：纯白普通底
  - `silver`：银底
  - `gold`：金底
  - `platina`：香槟白金底
  - `rainbow`：彩虹底
  - `ultima`：黑红双翼 ULTIMA 称号
  - `image`：版本制霸图片牌

---

### 2. 称号图鉴与关联曲目：`src/trophy-guide158.json`
- **用途**：驱动工具箱「称号查询」图鉴（含中文/日文获取条件、分类筛选）以及「查看歌曲 / 乐曲情报」底部的「相关称号」。
- **格式**：在 `items` 数组中追加条目，并同步更新顶层的 `"count"` 为最新总条数：

```json
{
  "n": "称号文字",
  "r": "rainbow",
  "c": "song_play",
  "cz": "中文获取条件说明（例如：以 MASTER 难度达成 ALL JUSTICE）",
  "cj": "日文原版获取条件（若无原条可填 -）",
  "st": "act",
  "id": 99999,
  "sids": [2461],
  "sn": ["《創造》"]
}
```

#### 字段字典
| 字段 | 含义 | 可选值 / 说明 |
| :--- | :--- | :--- |
| `n` | 称号名称 | 字符串（必填） |
| `r` | 颜色 / 稀有度 | `normal`、`copper`、`silver`、`gold`、`platina`、`rainbow`、`special`、`image` |
| `c` | 称号分类 | `mastery`（版本制霸）、`song_play`（乐曲游玩）、`chara`（角色）、`rating`（Rating）、`map_unlock`（地图解锁）、`match_team`（对战/队伍）、`collab`（联动活动）、`progress`（综合进度）、`discontinued`（绝版） |
| `cz` | 中文获取条件 | 字符串（必填，无则填 `"-"`） |
| `cj` | 日文原版条件 | 字符串（选填，无则填 `"-"`） |
| `st` | 获取状态 | `act`（当前可获取）或 `disc`（已绝版） |
| `id` | 称号数字 ID | 整数（与 `trophy-catalog109.json` 对应，未知可省略） |
| `sids` | 关联曲目 ID 列表 | 整数数组，如 `[2461]`；填写后会自动显示在该曲详情底部「相关称号」 |
| `sn` | 关联曲目名称列表 | 字符串数组，与 `sids` 一一对应；不关联歌曲时可同时省略 `sids` 与 `sn` |

> **收录约定**：按项目既有规范，单曲常规红/紫/黑谱的同名 AJ 称号通常不单独录入「乐曲情报 → 相关称号」，只录入特定文案/彩蛋/联动/挑战类称号；版本制霸牌（`Spirit / Tribute / Legend`）保留在总图鉴中。

---

### 3. 版本牌子进度条件：`src/profile-trophies.json`
- **用途**：仅在新增或调整版本制霸牌（`Spirit of ...` / `Tribute of ...` / `Legend of ...`）的收录曲目时修改。
- **区服范围**：共用称号的静态曲目清单对应国服。日服和国际服的进度及导图由 `src/refactor-domain.js` 的 `versionProgressTrophies` 按各区在库普通谱面生成。更新日服专属称号的静态清单时，以 BASIC 至 MASTER 的谱面版本为准，不能只看歌曲版本。用 `node tests/version48.mjs` 逐谱比对，用 `node tests/mate-plus-collection.mjs` 核验 MATE 基础清单。
- **格式**：编辑 `trophies` 数组中的对应对象：

```json
{
  "id": 8754,
  "name": "Spirit of ORIGIN",
  "color": "image",
  "description": "CHUNITHM（初代）の全ての譜面でRANK Sを達成した証です。",
  "required": [
    {
      "difficulties": [0, 1, 2, 3],
      "rank": "s",
      "songs": [
        { "id": 3, "title": "B.B.K.K.B.K.K." }
      ]
    }
  ],
  "art": "trophy-8754"
}
```
- `rank` 支持 `"s"`、`"sss"`、`"aj"` 等评级/点灯门槛；`art` 对应版本牌图片资源键名。

---

## 四、本地校验、Git 提交与上线流程

### 1. 修改前先拉取最新代码
仓库有多人协作，每次开工前从远端最新的 `main` 建立分支，避免冲突或覆盖他人更新：
```bash
git fetch origin main
git switch -c data/<主题> origin/main
```

### 2. 本地构建与校验（必跑）
改完 JSON 后务必跑通构建与校验，防止 JSON 语法错误或字段异常破坏线上页面：
```bash
npm run build:cloudflare
npm run validate
```
*(若改动了 `src/assets/` 或 `src/avatar-catalog.json`，建议再跑一遍 `npm run dx:doctor` 确认无构筑漂移。)*

### 3. 提交与合并规范
- **只提交 `src/` 下实际修改的源文件与资源**（以及需要同步更新的文档）。
- **严禁提交**：`worker/`、`dist/`、`deploy/cloudflare/app.mjs`、`deploy/standalone/app.mjs`、`.env`、`deploy/cloudflare/wrangler.prod.jsonc` 等构建产物或本地配置文件。
- 推送或合并 PR 到 `main` 后，GitHub Actions（`.github/workflows/deploy-prod.yml`）会自动重新构建、跑校验并部署上线。

### 4. 上线生效确认（角色 vs 称号）
- **角色库改动**：GitHub Actions 跑绿后 **1～2 分钟自动生效**，刷新页面即可看到新角色（首次点击加载图片时会自动缓存至 R2）。
- **称号库改动（⚠️ 必须额外同步 R2）**：
  - 由于生产 Worker 运行时优先加载 R2 的 `catalog-data/*.json.gz`，修改了 `src/trophy-catalog109.json`、`src/trophy-guide158.json` 或 `src/profile-trophies.json` 合并进 `main` 后，需要通知持有 R2 密钥的站点维护者执行：
    ```bash
    node scripts/sync-r2-catalog223.mjs --only trophy-guide158,trophy-catalog109,profile-trophies
    ```
  - 同步完成后，线上 Worker 会在 **5 分钟内自动热更新**（或在 `/admin` 后台点击「重载 R2 曲库」立即生效）。

---

## 五、常见问题速查（FAQ）

1. **新加的称号合并上线了，但网页上搜不到？**
   - 99% 是因为还没把新版称号 JSON 同步上传到 R2 `catalog-data/`，线上仍在使用 R2 缓存的旧版本。请执行第四节第 4 步的 `sync-r2-catalog223.mjs`。
2. **新加的角色名单出现了，但图片裂图 / 加载失败？**
   - 检查 `image` 链接是否在白名单域名（`chunithm.sega.jp` / `assets2.lxns.net` / `static.wikitide.net`）内；
   - 检查是否误填了 `"fullBodyR2": "v216"`；
   - 如果是自定义图片，确认已同时完成 `src/assets/<id>.webp`、`src/theme-assets.json` 注册与 `"kind": "bundled"` 三步。
3. **修改了 JSON 后校验报错怎么办？**
   - 检查是否多写了末尾逗号、漏了引号，或 `trophy-guide158.json` 顶部 `count` / `avatar-catalog.json` 顶部 `meta.total` 未同步更新。

# DeepChuni v244 更新日志（10/8 后新角色称号补全、全角色获取方式、R2 全量替换与清理、角色库防卡顿修复及 CHUNITHM-NET 企鹅换装）

日期：2026-12-08  
基线：`v243`（`23bdc35`）  
生产 Worker：`5553afbe-878a-4617-ab1a-bd991eb4fe05`（已双域名部署上线）  
三端 SHA-256：`6071945960c4bd5309d96d293aef7cb2df0d19368f54322dcc42db232e59280a`  
D1 迁移：无

## 核心变更

1. **导入全量 MATE HDD 资源并补齐 2026-10-08 至 12-08 全部新增角色与称号**
   - 核查 `exported/` 资源包（不含地图 Q 版头像 `mapIcon`），导入全部 `3,251` 套高清角色（`1080×1080` 全身 / `512×512` 半身 / `128×128` 头像）与 `8,216` 条称号元数据。
   - 检索并下载 2026-10-08 至 12-08 官方全部更新的 **30 名新增角色**（`Mate ep. SHADE` マガミ/ハギノ/アカネ様、条件解禁 エイリィ・紅牙・ストレジア & MUSIC DIVER レイラ、`P丸様。` 联动 3 名、`ゲーセン少女と異文化交流` 联动 11 名、`maimai でらっくす Part2` 2 名、`オンゲキ Chapter7` 9 名）及全部新增联动任务与角色称号。
   - 全站角色库增至 **`3,304` 名**，基础称号目录增至 **`8,239` 条**，称号图鉴增至 **`2,309` 条**，并同步至 R2 `catalog-data/`（`rev=e2946a6a2e503f29`）。

2. **R2 旧角色清理与全量三规格 WebP 替换（大幅降低官网回源请求）**
   - 批量转码并上传 **`11,494`** 个 WebP 对象至 Cloudflare R2（`public-assets/avatars-full-v244/`、`avatars-mid-v244/`、`avatars-head-v244/` 各 `3,281` 张 + `penguin-v244/` 823 件企鹅部位 `icon`/`tex` 与 5 张素体贴图，上传 0 失败）。
   - 零停机上线验证后，安全清理 R2 中 `5,379` 个旧角色冗余对象，完整保留大肥鹅（`avatar-blue-whale-reference`）及压缩包外角色（20 个对象）。
   - 升级 `src/avatar-server.js` 与 `src/server.js`，优先直接命中 R2（含 `?mid=1` 半身图路线），显著减少对 SEGA 官网与落雪 CDN 的外网回源。

3. **根治角色库翻页与滚动卡顿 + 全角色补齐「获取条件与方式」**
   - 排查并彻底根治翻动角色库卡顿根因：列表改用 `512×512` 半身 WebP（GPU 像素内存降 4.4 倍）、移除每张卡片加载时的同步 Canvas `getImageData` 像素扫描（`alignFullBodyCharacter140` 仅留给单张主角大图）、在 `src/avatar-domain.js` 预建归一化搜索索引与筛选记忆化、在 `src/avatars.js` 改为单事件委托并启用 `contain: layout style paint`（实测连续翻页均耗 `89.3 ms`）。
   - 结合 CHUNITHM Wiki 全 11 代角色表、`maps.json` 与官方 `works_name`/`unlock_rank`，为全站 **`3,304 / 3,304`（100%）** 角色补齐中文「获取条件与方式」（`obtain`），在角色库卡片、搜索过滤与「我的角色」详情中完整展示。

4. **工具箱新增「企鹅换装」（与 CHUNITHM-NET 完全一致）并接入「我的角色」**
   - 新增 `src/penguin-dressup244.js`、`src/penguin-dressup244.css` 与 `src/penguin-wardrobe244.json`（823 件官方企鹅装扮）。
   - 严格还原官方 CHUNITHM-NET `contents.css` 272×330（Canvas 2× `544×660`）14 层像素级坐标叠放与 7 大部位标签（`服装 WEAR 257`、`头饰 HEAD 219`、`脸部 FACE 61`、`肤色 SKIN 4`、`手持 ITEM 207`、`前景 FRONT 15`、`背景 BACK 60`），支持搜索、卸下当前部位、随机搭配、还原默认与导出高清 PNG。
   - 换装设置零 D1 迁移同步保存至 `localStorage` 与云端 `/api/account/preferences`（`penguinOutfit`），并在「我的角色」与「角色库」中支持直接选择装扮「我的换装企鹅」、查看 7 部位穿搭详情及一键设为主页看板与头像。

## 验证结果

- `tests/v244-avatars-trophies-penguin.mjs`：通过（API 合同、3,304 角色 100% 获取条件、823 企鹅装扮、2,309 称号图鉴、连续翻页 `89.3 ms`、Playwright 1440px/390px 0 溢出与 0 报错）。
- 回归测试：`tests/qqbot132.mjs`、`tests/v220-partner-napcat.mjs`、`tests/v221-qq-sync.mjs`、`tests/v221-fitted-refresh.mjs`、`tests/v243-partner-monitor.mjs` 全绿。
- 双域名线上验收与 R2 清理记录详见 `docs/validation/v244/online-check.json`。

# DeepChuni v178 更新日志

发布日期：2026-12-02  
生产 Worker：`093c8d0a-8ec4-41f5-8e16-f86c4edadc40`（回滚基线 `v177`：`66b37e3a-56e8-468c-8691-d2e8cb4542e8`）  
三端一致 SHA-256：`08b990418200565b06113e6d31c25793de79303c143492c6a7342e39f7e7455a`  
数据库迁移：无

## 本次变更（变更前 → 变更后）

### 1. 简洁版界面补齐「通知中心」铃铛与未读红点，并补齐移动端「许愿箱」入口
- **变更前**：简洁版隐藏经典顶栏 `<header>` 后，桌面端与移动端均丢失通知中心入口与未读红点；移动端顶栏同时隐藏了许愿箱且抽屉内无许愿箱入口。
- **变更后**（`src/clean-ui174.js`、`src/clean-ui174.css`）：
  - 在 `#cleanTopbar174` 新增通知中心铃铛按钮 `#cleanTopNotif174` 与红色未读角标 `#cleanTopNotifDot178`（桌面端与移动端常驻），实时镜像 `#notificationBell100` 的未读数与可访问性状态并监听 `.headright` 变化；
  - 在左侧栏与移动端抽屉「常用功能」加入「许愿箱」入口，同时去除主页快捷区底栏重复出现的第 3 个「全部工具箱」按钮。

### 2. 修复简洁版 320px 窄屏顶栏裁切与主页卡片文字重叠
- **变更前**：320px 窄屏下简洁顶栏右侧主按钮 `#cleanTopSync174` 被裁切出屏幕，且个人主页卡片中「玩家 OP」数值与「99.59%」百分比、两颗操作按钮在 320px 宽度下紧挤碰撞。
- **变更后**（`src/clean-ui174.css`）：新增 `<= 410px` 紧凑顶栏与 `<= 375px` 卡片双行 OP / 等宽双列按钮断点，实测 320px 视口下 0 裁切、0 横向溢出、0 碰撞。

### 3. 修复简洁版页脚孤立竖线与暗色白金底编辑图标对比度
- **变更前**：简洁版隐藏页脚左侧 Logo 后残留一条孤立的左侧竖线 `|`；暗色简洁版白金底卡内「下一档 99.19% ✎」的铅笔图标对比度偏暗、右下小字略带描边阴影。
- **变更后**（`src/clean-ui174.css`）：隐藏简洁版 `.footer-identity > div` 左侧边线与缩进；提高 `.player-home` 文字与 `.op-edit-pen107` 样式优先级并清零残留 `text-shadow`/`-webkit-text-stroke`。

### 4. 修复全端搜索跨字段误匹配与含删除曲 JSON 导入预热缺陷
- **变更前**：`src/search104.js` 将曲名、曲师、谱师、别名用空字符串直接拼接（`parts.join('')`），极端情况下查询词跨字段首尾相连会产生误匹配；`src/json-import.js` 在检测到删除曲自动切换 `jp_all` 时未预热 `jp_all:25000` 目录缓存，导致切换瞬间短暂出现 `queryCatalog` 缓存未命中。
- **变更后**（`src/search104.js`、`src/json-import.js`）：搜索索引改用 `\u0000` 字段分隔符彻底杜绝跨字段误匹配（保留多词 AND 组合搜索）；JSON 导入识别到删除曲切换 `jp_all` 时提前预热 `fetchQueryCatalog('jp_all', 25000)`。

### 5. 全量历史回归测试套件同步至最新规范
- 更新 11 条历史滞后测试脚本（`player14`、`upgrade35`、`data71`、`v81_features`、`v82_features`、`v85_performance`、`admin87`、`visits97`、`export103-browser`、`v140-chara-stories-ui-browser`、`v144-nav-export-boardfx-browser`），并在 `tests/v174-clean-ui-browser.mjs` 新增 `v178` 全部修复项回归断言。

## 验证结果
- 三端构建与校验通过，SHA-256 `08b990418200565b06113e6d31c25793de79303c143492c6a7342e39f7e7455a`。
- 自动化测试通过：`v174-clean-ui-browser`、`v164-mega-upgrade-browser`、`qqbot132` 及全部 11 条同步后的历史回归套件全部 PASS；人工逐项核验 320px 顶栏/卡片/抽屉、390px 暗色页脚与 1440px 暗色白金底截图。
- 双域名线上验收（`https://deepchuni.xyz`、`https://deepchuni.qimusi.workers.dev`）均返回 `v178`（`docs/validation/v178/online-check.json`）。

## 已知限制
- `src/deleted-songs-jp.json` 中部分早期删除曲的 BAS / ADV（绿/黄谱）物量字段仍为 0（EXP / MAS / ULT 高难谱面均已在 `v177` 补全）。

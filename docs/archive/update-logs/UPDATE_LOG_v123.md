# DeepChuni v123 · 自制名片与隐私遮罩对齐

2026-11-22。以 v122 为基线，已发布至 [deepchuni.xyz](https://deepchuni.xyz)。

## 改动

- 主页好友码和等级的隐藏态使用相同的六个圆点。眼睛按钮紧贴圆点，尺寸和起始位置对齐。
- 「工具箱 → 制作名片」自动带入当前档案的昵称、头像、称号、底板、段位、Rating 和 OP。支持 X-VERSE-X、MATE 和 PARADISE LOST 三款主题。
- 可从站内角色库摆放一个角色，添加一条最多 40 字的签名，在名片下方拖动或用方向键移位。草稿按档案存在当前浏览器，可下载与预览一致的 1280 × 720 PNG。自制名片省略好友码，并遵循账户的等级显示偏好；「标准名片」可继续使用原来的导出界面。

## 验证

- 320、360、390 和 1440 px 下名片编辑器无横向溢出，遮罩圆点和眼睛按钮对齐。
- Chrome 移动端实测主题切换、角色库、触屏拖动、方向键、刷新恢复草稿和 PNG 下载。下载内容与预览逐字节一致。
- 构建验证通过，三端运行文件一致。见 [构建校验](docs/validation/v123/build-verification.json) 和 [专项验收](docs/validation/v123/card-maker-browser.json)。
- 112/112 组全量回归通过。见 [全量回归](docs/validation/v123/test-results.json)。

## 部署

Cloudflare Worker 发布 ID 为 `b4e522d1-2db3-4cc6-94e9-503081bb65bc`，回滚目标为 v122 的 `44a37eae-f132-4fda-a21e-fd01f8f4a290`。部署使用已有 Worker 与数据绑定，无数据库迁移。

正式站返回 v123，首页、JS 与 CSS 均通过指纹核对。在 390 px 访客模式完成制作名片、触屏拖动、草稿恢复和 PNG 下载。遮罩的四个视口在本地登录夹具中验收。见 [正式站构建核验](docs/validation/v123/online-check.json) 和 [正式站名片验收](docs/validation/v123/online-card-maker.json)。

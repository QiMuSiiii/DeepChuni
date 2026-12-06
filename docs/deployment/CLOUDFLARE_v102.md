# DeepChuni v102 · Cloudflare部署

更新同一deepchuni Worker与deepchuni.xyz自定义域，保留D1 deepchuni-v71、原Secrets和私有R2 deepchuni-social-images / SOCIAL_IMAGES。

从v101升级无新数据库迁移，不重跑历史ALTER TABLE，不导入数据库或成绩，不改变R2公开访问设置。发布前保存私有D1恢复点及账号/数据源摘要。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

Cloudflare专用ZIP在包根目录使用--config wrangler.jsonc。验证构建指纹、手机乐曲成绩/分类OP筛选工具行、工具箱分数列表、各等级快捷预览与PNG下载，特别是13+只导出13+且不受当前筛选影响。保留原OP构成/非贡献排序、动效、后台与R2绑定检查。线上验收不写入真实帖子、图片或通知。

回滚至v101使用302bac85-31ae-4751-acbf-4f96aebc5053，无需恢复D1或R2。回滚会恢复原悬浮筛选和旧等级导出入口。不要用旧整库覆盖正常新增数据。

数据库ZIP不含R2图片对象，图片需独立私有备份；保留DATA_KEY，沿用CLOUDFLARE_v100.md的恢复说明。发行包排除真实库、上传图片、私有恢复点和密钥。

最终发布状态见DEPLOYMENT_STATUS.json、build-info.json与docs/validation/v102/。已发布2514453d-f613-427d-8ff5-842861aed554，94/94组回归与正式站只读验收通过。

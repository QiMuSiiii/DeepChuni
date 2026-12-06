# DeepChuni v103 · Cloudflare部署

更新同一deepchuni Worker与deepchuni.xyz自定义域，保留原D1 deepchuni-v71、Secrets和私有R2 deepchuni-social-images / SOCIAL_IMAGES。

从v102升级无数据库迁移，不重跑历史ALTER TABLE，不导入数据库/成绩，不改变R2公开访问设置。先保存私有D1恢复点和账号/数据源摘要。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

Cloudflare专用ZIP在包根目录使用--config wrangler.jsonc。新增公开GET /api/jackets/manifest只返回本站已有缩略图路径，公开缓存，不查询D1、不读写用户图片。优先静态缩略图失败后沿用原同源/jacket兜底；无需新绑定、授权或密钥。

验收曲师/谱师及五个指定别名、原曲名/拼音、谱面难度隔离、FC绿/AJ黄/AJC粉，以及13+完整曲绘预览/PNG下载、取消再生成和原手机工具行。正式站不注入故障，不发布测试内容/通知或上传图片，故障场景仅在隔离夹具测试。

需要回滚时使用v102版本2514453d-f613-427d-8ff5-842861aed554；D1和R2不需要恢复。回滚将恢复原检索、标记颜色与旧图片批次时限。不要使用旧整库覆盖正常新增数据。

数据库ZIP不含图片对象，R2独立私有备份及DATA_KEY恢复沿用CLOUDFLARE_v100.md。最终状态见DEPLOYMENT_STATUS.json、build-info.json和docs/validation/v103/；已发布9f08aa79-48d7-4de6-8550-f9b16f14e359；97/97组回归及正式站验收通过。

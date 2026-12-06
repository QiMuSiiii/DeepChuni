# DeepChuni v101 · Cloudflare部署

更新同一 `deepchuni` Worker、`deepchuni.xyz` 自定义域，保留D1 `deepchuni-v71`、私有R2 `deepchuni-social-images` / `SOCIAL_IMAGES`及原Secrets。

**从v100升级没有新数据库迁移，不重跑v100的ALTER TABLE脚本，不重导入数据库或成绩。** 私有恢复点与数据摘要应在发布前保存。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

Cloudflare专用ZIP在包根目录使用 `--config wrangler.jsonc`。验收构建版本、分页不换行、SVG评论展开/收起、评论按需读取、OP贡献统计和列表分段排序；再验动效OFF/ON、内置浏览器适配路径及原后台和R2绑定。正式站测试只读，不发送真实测试帖子或通知。

需要回滚时使用v100版本 `7cf6ecb7-48f3-4491-8597-9ca5bd9aec86`；DB与R2无需恢复。v100会恢复旧的局部OP代表选择与评论样式，因此升级前后进度变化需按新口径解释。勿用旧整库覆盖正常新增数据。

图片仍与数据库分开备份：数据库ZIP含关联信息，不含R2对象；保留原私有桶及DATA_KEY，详见 `CLOUDFLARE_v100.md`。真实库、用户图片、恢复凭据和密钥不得进入公开源码包。

最终发布版本与构建指纹见根目录 `DEPLOYMENT_STATUS.json`、`build-info.json`，实际验收见 `docs/validation/v101/`。

已完成发布：302bac85-31ae-4751-acbf-4f96aebc5053；app 5563a1d78ac94f9f，interface 3d65ed909226614e，93/93回归及正式站验收通过。

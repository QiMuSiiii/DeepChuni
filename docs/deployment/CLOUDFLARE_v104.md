# DeepChuni v104 · Cloudflare部署

更新现有deepchuni Worker与deepchuni.xyz；保留D1 deepchuni-v71、Secrets及私有R2 deepchuni-social-images / SOCIAL_IMAGES。v103到v104无数据库迁移，不执行历史ALTER、不导入数据库/成绩、不改R2权限。发布前保存私有D1恢复点、原用户凭据/源所有权摘要。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

Cloudflare专用ZIP在包根目录使用--config wrangler.jsonc。无需新环境变量、密钥、绑定、权限或网络API；性能改动主要在浏览器。若回退，使用v103版本9f08aa79-48d7-4de6-8550-f9b16f14e359，D1/R2无需恢复，不用旧库覆盖自然新增数据。

验收构建哈希、移动端两主题、SSS/SSS+可见高光、进度条单条流光、底板、动效开关、OP构成、控件焦点、查询/导出/社区及R2绑定；不发布测试内容或上传图片。已发布5644399b-1b53-4800-827d-b724f82fff2a；99/99组回归及正式站验收通过。

真实QQ设备帧率尚未实测；Chrome尺寸/UA/CPU节流测量证据独立存放，不承诺所有手机固定帧率。最终状态见DEPLOYMENT_STATUS.json及docs/validation/v104/。

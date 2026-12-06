# DeepChuni v98 Cloudflare部署与回滚

正式站 https://deepchuni.xyz，后台/admin。发布`8fff974b-863e-4e72-a5f5-f9a6018664b5`，前端`b35765d2487e1925`、界面`5a2fff37f86839fc`，主程序SHA-256 `cf7fe69d6d958ef4b05ca65e4060b4779d708aaf2d78f9101eee4ea0c708223a`。

从v97升级无新迁移：先核对/api/build，私有保存Time Travel恢复点，保留DB、ASSETS、Secrets与授权配置，再完整更新程序/后台/public资源。不要重跑旧ALTER迁移，不重导入快照。更早版本按v97说明补齐访问字段。

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars
```

完整包从项目根运行；Cloudflare包从包根使用wrangler.jsonc。Node>=22.13，浏览器检查需Chrome/Playwright，可指定PLAYWRIGHT_MODULE。84组回归通过。

验收/api/build为v98，用户列表/排序显示最近同步，详情显示最近同步时间。汇总MAX非手动源的有效synced_at，普通同步后更新该值；单源绑定时间独立保留。最近访问继续工作，公开前端修订可能与v97相同。正式站只读验收，没有执行真实用户同步。

回滚Worker至v97 `0d4e9d6d-3c29-4d57-95e2-db2f7d3ca1f5`，保留D1、访问时间列/索引、Secrets和玩家数据，无结构需要回退。不要整库恢复覆盖玩家日常操作。

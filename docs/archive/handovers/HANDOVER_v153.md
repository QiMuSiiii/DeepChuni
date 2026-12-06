# DeepChuni v153 交接

## 实现

- `src/server.js` 中的共享榜单名单先选每个账号的有效默认档案，再按落雪好友码、水鱼账号标识去重。四个公开榜单和后台榜单共用这份名单。
- `updateSample` 使用同一身份的样本键，比较同步时刻后在同一数据库批次提交样本与谱面差异。`reconcileStaleDuplicateSamples153` 在排行榜后台预热或定时刷新时处理历史重复。访问心跳沿用原有写入逻辑。
- 已验证授权和导入文件保持独立信任边界。JSON 自报好友码不能替换已验证的样本。未达资格、已退出的档案按现有规则处理。
- `lb:v10` 替换原快照前缀。下一次读取会生成当前周期的新快照，随后沿用生产刷新周期。

## 构建与发布

运行 `npm run build:cloudflare`、`npm run package:selfhost`、`npm run validate` 和 `node scripts/verify-release.mjs`。专项测试见 `tests/v153-leaderboard-dedupe.mjs`。

使用锁定版本的 Wrangler 发布 `deploy/cloudflare/wrangler.jsonc`，保留 `--keep-vars`。无需执行 D1 迁移。已核对发布前的生产回滚版本 `f2cdfa0a-7ba6-48d6-b236-7d133f7bd739`。

已发布 `ba179e0f-c881-48ff-aff5-3d80c9af533f`。双域名及四个榜单、群体样本核验通过。生产旧绑定样本由 3 份降到 0 份。下一次发布和回滚步骤见 [Cloudflare 部署记录](docs/deployment/CLOUDFLARE_v153.md)。

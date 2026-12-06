# DeepChuni v86 部署与回滚

## 更新范围

手机和平板群体统计采用紧凑卡片，桌面保留表格。仅修改前端展示与交互，不修改统计口径、成绩计算、接口、数据库结构或账号绑定。

保留 v85 的动画、按视口暂停、缓存和工具箱性能优化。继续使用现有 Worker、D1、Secrets 与 deepchuni.xyz 路由。**已有站点不执行迁移，不导入旧快照，不覆盖用户库。**

## 构建与检查

```powershell
node scripts/build-cloudflare.mjs
node scripts/package-selfhost.mjs
node scripts/validate-artifact.mjs
node scripts/test.mjs
node scripts/verify-release.mjs
```

专项检查：`node tests/community86-browser.mjs`。需 Playwright 与 Chrome，可将 PLAYWRIGHT_MODULE 指向本机的 Playwright 安装目录。专项使用隔离样本验证，不向线上写入模拟群体数据。

## 发布

1. 核对正式站 /api/build 与本次基线 v85 一致。若已出现其他更新，先合并核验，不直接覆盖。
2. 在私有目录保存 Cloudflare D1 Time Travel 恢复点，只读记录账号、数据源与样本总数。
3. 运行 `npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --keep-vars`。
4. 验证 /api/build、修订脚本、手机与桌面的两个统计来源、排序筛选与数字可见性；再次只读核对用户库。

## 新站独立部署

完整包保留源码、必要游戏资源、测试和 deploy/standalone 的 Node/SQLite/HTTPS 部署入口。沿用独立目录 README 与 v84/v79 的授权配置说明；全新 Cloudflare 项目应设置自己的账号、D1、域名和管理员绑定，并按 migrations 顺序初始化空库。

发行包不包含真实用户数据库、私有恢复点、账号令牌和服务端密钥。运营者须自行提供 DATA_KEY、ADMIN_TOKEN 及落雪/水鱼等 Secrets。已有 deepchuni 站点发布只保留原配置，不需要重新生成或索取密钥。

## 回滚

首选只回滚 Worker 至 v85：`fcf18b9a-00c8-422e-8592-9657f96e2cce`，保留 D1、Secrets 和路由。也可使用已保留的 CHUNI_RECORD_v85_complete.zip 重建发布。无需恢复整库；整库恢复会撤销恢复点后的用户操作。

## 本轮验收证据

docs/validation/v86/test-results.json：66 组回归。  
docs/validation/v86/community-browser.json：九种宽度、两套主题、长曲名、大字号、排序、分页、搜索和几何遮挡检查。  
docs/validation/v86/layout-comparison.json：同一 390px 视口、同一隔离样本的 v85/v86 排版比较。  
docs/validation/v86/online-check.json：正式域实际数据与排版检查。  
docs/validation/v86/build-verification.json：开发、托管和独立部署运行程序一致。

浏览器触屏/尺寸模拟覆盖布局问题，不代表每款手机内置浏览器的完整真机认证。数字和长曲名允许在空间不足时换行，完整值不靠裁切隐藏。

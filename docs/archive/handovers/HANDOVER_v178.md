# DeepChuni v178 交接与验收记录

- 版本：`v178`（2026-12-02，基于 `v177`）
- 生产 Worker：`093c8d0a-8ec4-41f5-8e16-f86c4edadc40`（启动 18 ms，上传 10888.15 KiB / gzip 4141.95 KiB）
- 回滚基线：`v177`（`66b37e3a-56e8-468c-8691-d2e8cb4542e8`）
- 三端一致 SHA-256：`08b990418200565b06113e6d31c25793de79303c143492c6a7342e39f7e7455a`
- 数据库迁移：无
- 线上验活记录：`docs/validation/v178/online-check.json`

## 改动清单
1. `src/clean-ui174.js` + `src/clean-ui174.css`：
   - 顶栏新增通知中心铃铛 `#cleanTopNotif174` 与实时同步未读红点 `#cleanTopNotifDot178`，监听 `.headright` DOM 更新；
   - 左侧栏与移动抽屉新增「许愿箱」入口，去除主页快捷区重复的第 3 个「全部工具箱」；
   - 修复 320px 窄屏顶栏按钮裁切、320px 卡片 OP 数值碰撞及操作按钮宽度均衡；
   - 移除简洁版页脚孤立竖线 `|`，提升暗色白金底铅笔图标 `.op-edit-pen107` 对比度并清除 `.sync-status` 残留阴影。
2. `src/search104.js`：`plainCompact` 与 `roman` 改用 `\u0000` 字段分隔，根除跨字段误匹配。
3. `src/json-import.js`：含删除曲自动切 `jp_all` 时提前预热 `fetchQueryCatalog('jp_all', 25000)`，消除首帧目录缓存未命中。
4. `tests/v174-clean-ui-browser.mjs` + 11 条历史滞后测试套件同步更新并全量验证通过。

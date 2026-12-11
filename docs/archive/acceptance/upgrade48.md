# v48 更新与交接说明

日期：2026-11-10。基线：用户提供的 CHUNI_RECORD_v47_complete.zip。

## 已完成的本次需求

- 版本进度增加独立曲库切换。国服保留 ORIGIN 至 VERSE；日服增加 X-VERSE、X-VERSE-X。
- 两个新增版本提供 Spirit（S）、Tribute（SSS）、Legend（AJ）逐谱进度，要求 BASIC、ADVANCED、EXPERT、MASTER 四难度，不计 ULTIMA。紫谱全部满足为“确认”，四难度全部满足为“达成”。
- 国服和日服的六个历史定数选项均保留。版本进度另取该地区完整曲库，不因用户选择旧定数而丢失日服新曲。
- 群体样本删除“模拟群体”、虚构玩家聚合统计及筛选界面，仅保留 chunirec 公开统计、本站自愿样本。
- 两处个人演示选择器改用指定的十位玩家。旧 8 档演示 ID 映射到对应新玩家，原手动底板选择迁移并重新校验权限；数学回归仍保留旧预设作为测试夹具。
- 构建入口改为 Node 脚本，支持 Windows 和 Linux；修正 Windows 开发数据库路径。
- 已写入 AGENTS.md、最新任务、开发进度、变更、测试与部署说明。

## 数据来源和限制

新增进度使用包内日服 MATE 曲库快照的歌曲初出版本分组。成绩及灯号使用当前玩家记录，演示成绩明确标注。分数阈值沿用已验证的统一规则，没有变更 OP、Rating 或真实底板权限。

参考来源：

- [SEGA 版本制霸说明](https://chunithm.sega.jp/play/verse/)。
- [SEGA X-VERSE-X 升级公告](https://info-chunithm.sega.jp/10804/)。
- [落雪当前公开称号目录](https://maimai.lxns.net/api/v0/chunithm/trophy/list)：本轮读取目录仍仅有 ORIGIN 至 VERSE 的 57 项；旧的带 version=24500/25000 接口返回 404。
- `src/history-snapshots.json` 的 25000 快照，原始来源与采集时间位于 `docs/constant-archives/sources.json`。

现有公开目录没有可核对的新六项称号官方 ID、领取记录和贴图。新增六项只作为本站进度记录展示名称，未拼凑官方 ID，未冒用旧称号贴图，暂不加入称号装备菜单。页面显示日服快照范围，不等同已在游戏领取。曲库增删或资料更新后应重新核对进度集合。

本次不改数据库结构，无需新增迁移。真实上游授权、生产 OAuth／QQ、Docker／HTTPS 和地区网络仍需在拥有者环境验证。

## 运行与接手

使用 Node.js >=22.13，推荐 24。应用与本轮自动测试不需要安装 npm 依赖。

```sh
npm run build
npm run validate
node scripts/package-selfhost.mjs
npm test
npm run dev
```

浏览器验证需另备 Playwright 和 Chrome；默认访问已启动的 `http://127.0.0.1:5173`，执行 `npm run test:browser`。可用 `PLAYWRIGHT_MODULE` 指定模块路径，`PLAYWRIGHT_CHANNEL` 指定浏览器，`PREVIEW_URL` 指定预览地址。该可选测试不影响网站运行。

独立运行：进入 `deploy/standalone`，执行 `npm start`，访问 `http://localhost:3000`；生产部署与 data/ 备份见其 README。

验收记录：`docs/validation/v48/TEST_REPORT.md`。后续先读项目根目录 AGENTS.md、DEVELOPMENT_PROGRESS.md 和 CHANGELOG.md，核对最新源码再开发。

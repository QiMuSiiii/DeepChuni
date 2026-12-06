# DeepChuni v164 交接

2026-12-01，已部署生产 Worker `0800c18a-82a1-446d-aea7-c43fd6334b7a`。回滚基线为 v163 `61791f89-8926-4759-b001-a5b461d666db`。三端 SHA-256 `bce192d1d2d9768542fa0fbcd91ba9864b16c52e9376dc1ff8e7037582af858b`，无 D1 迁移。

## 核心改动摘要

- **网页端交互升级**：我的角色新增「等级进度（`Alt+L`）」直达角色等级计算器；待打清单升级为「搜歌（含曲绘、不混难度）+ 独立难度选择 + 分类徽标 + 行内改目标 + 详情关闭返回待打清单」；全站排行榜移除 `【落雪】/【水鱼】` 来源角标及接口 `sourceLabel`；谱面查看器新增一键返回原入口弹窗；页脚清除所有 `↗` 箭头并收口移动端控制栏。
- **猜歌大厅与看谱猜歌**：`resolvePlayerChartScore164` 跨源读取玩家已保存的 MATE 独有曲成绩，修复显示「未游玩」；修复 `src/chartle-crops151.json`（`c`/`g` 键）读取并彻底删除矢量模拟谱面回退，100% 使用 `sdvx.in` 实谱截图；新增「扩展谱面（+2 小节）/ 揭露歌曲情报 / 换一段 2 小节」与每轮默认提示策略切换。
- **曲库区服与删除曲重构**：`src/region-availability164.json` 精确划分三区服在库与删除曲——国服仅含 65 首真实国服删曲（排除日服独占 `id:0` 等误归类），国际服 1,616 在库 + 57 真实删除曲，日服 1,711 在库 + 282 删曲；前端改为「国服 / 日服 / 国际服」+ 独立「含删除曲」复选框（内部兼容 `cn/cn_all/jp/jp_all/intl/intl_all`），并新增「含导入/手动」vs「仅落雪/水鱼」成绩来源筛选。
- **导出图与 QQ 机器人**：美化等级分数列表导图；OP 导图分档改为 `99.5` 虹极 / `99` 虹 / `97.5` 白金 / `95` 金 / 银灰并移除颜色档位文字；QQ 机器人新增「版本称号」进度导图（按等级分组，顶部称号牌随达标点亮或灰度显示）并升级帮助一图流缓存至 `qqbot-help/v164/`。
- **11 套官方主题体系**：全面重做 `SUN` 主题（蔚蓝晴空与日光通透玻璃），并基于官方历史素材新增 `AIR`（浅色折纸晴空）与 `ORIGIN`（暗色 2015 初代鎏金深绯），全站、名片工坊、导图与 QQ 机器人同步支持 11 主题。

## 验证与线上记录

- 新增端到端测试 `tests/v164-mega-upgrade-browser.mjs` 覆盖 11 项需求、3 套主题多视口及 4 类 Canvas 导图；核心回归与 `qqbot132`、`data71`、`evolution45`、`v105_browser`、`v107_features-browser`、`profile-card124-browser`、`v151-arcade-charts-commands-browser` 等全部通过。
- 双域名线上核验（`https://deepchuni.xyz` 与 `https://deepchuni.qimusi.workers.dev`）及线上真实 `sdvx.in` 看谱猜歌 2→4 小节扩展与重抽验证通过，结果见 [online-check.json](docs/validation/v164/online-check.json)。
- 详见 [v164 更新日志](UPDATE_LOG_v164.md)。

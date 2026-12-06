# 更新日志 v175

日期：2026-12-01  
基线：`v174` → `v175`  
部署状态：已上线（Cloudflare Worker `25a270c5-2ca6-4106-bd24-f68c1d3c6710`，无 D1 迁移）

## 本次变更内容

### 1. 简洁版界面性能优化（移动端 4× CPU 滚动提速 6.1 倍）
- **消除全文档样式失效与冗余节点**：去除 `:root` 上触发全树失效的否定 `:not(:has(...))` 令牌规则，精简高开销选择器并统一覆写 28 个 `--ds-* / --glass-* / --ui-* / --art-* / --card-* / --notice-*` 底层变量；桌面侧栏与移动端抽屉改为按视口懒加载（移动端减少 335 个闲置 DOM/SVG 节点），并仅在 `<dialog open>` 状态绑定滚动驱动遮罩时间轴。
- **单次流式布局与低动效桥接**：将主内容列由全页 `flex-direction: column` 改为 `display: block`（消除 1,000+ 节点二次弹性测量），移动端 `.layout` 改为 `block`；简洁模式自动激活 `lowmotion` 低动效通道并关闭称号走马灯/扫光等全部后台动画（运行中动画 `0` 个），切回经典模式自动无损恢复用户原动效偏好。
- **rAF 合帧与竞态修复**：`MutationObserver` 改为 `requestAnimationFrame` 合帧 + 状态 diff 记忆化，消除同步 DOM 抖动；修复移动端抽屉懒挂载后首次点击被 `IntersectionObserver` 初始回调提前关闭的竞态问题。
- **实测对比（390px 移动端 4× CPU 限速）**：12 帧滚动由经典版 `867ms`（最差帧 339.9ms）/ `v174` `364ms` 降至 **`127ms–141ms`**（单帧 0.6–15.8ms 稳帧），样式重算次数降低 61%，脚本执行耗时由 `63ms` 降至 `40ms`。

### 2. 全站 9 视图 + 16 弹窗暗色模式显示问题清零
- **深色底座桥接**：简洁深色模式自动将内部渲染底座对齐深色通道（不改写用户保存的经典主题偏好，退出简洁模式立即还原），避免原有浅色主题 `linear-gradient(...)` 白底卡片穿透。
- **全量暗色修复**：彻底修复个人主页「下一步目标」（`#homeNextGoals .insight-goal` 白底白字）、乐曲成绩与 B50 卡片（`article.scorecard`）、分类 OP 子轨（`.subrail` 与 `PL` 水印）、收藏品曲目卡（`button.title-song`）、社区统计数值、页脚按钮换行，以及工具箱、谱面详情、待打清单、推 Rating / 补 OP 建议、分数导图、谱面查看、乐曲情报、称号查询、随机抽曲、定数变化、名片制作、账号管理、使用说明与许愿箱等全部 16 个弹窗的暗色对比度，25 屏梯度感知对比度扫描 **0 项异常**。

## 验证与交付
- `validate-artifact.mjs` & `verify-release.mjs`：PASS（SHA-256 `02896c256b32b39723e14807c549c0fd4f0ad064a8b333056129191164297400`）
- `tests/v174-clean-ui-browser.mjs`、`tests/qqbot132.mjs`、`tests/v151-arcade-charts-commands-browser.mjs`、`tests/v164-mega-upgrade-browser.mjs`：全部 PASS
- 25 屏暗色对比度审计（9 视图 + 16 弹窗）：**0 issues**
- 双域名线上验活：`https://deepchuni.xyz` & `https://deepchuni.qimusi.workers.dev` 全部 HTTP 200，`version: "v175"`，详见 [online-check.json](docs/validation/v175/online-check.json)。

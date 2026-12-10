# 原 WorkBuddy 站点升级到 v67

目标：<https://lxns-score-console.app.workbuddy.host/?sharecode=I6AG3BCAGM>  
应用：`wbapp_IIiNyHva7I5AAy425QMzQ9`  
原项目：`C:\Users\Cheems\WorkBuddy\2026-10-25-13-46-29`

## 当前交付状态

v67 已完成本地开发、浏览器与接口验收并生成发行包。当前会话没有可用的 WorkBuddy 发布入口，尚未发布到上述原站。旧的 chatgpt.site 地址不是本次升级目标。

## 只替换一个文件

使用 `CHUNI_RECORD_v67_workbuddy_update.zip` 中的 **app.mjs**，对应完整包内 `deploy/standalone/app.mjs`。`build-info.json` 记录本次构建编号；SHA256SUMS.txt 用于核对字节一致。

原站的增强 `admin.mjs`、平台适配 `server.mjs`、`db.mjs`、`drizzle/`、`data/`、环境变量、应用绑定文件必须保留。单文件升级包不包含这些运行文件，也不包含账号库或密钥。

此项目的通用独立部署包适合新建服务。它的后台与 HTTP 入口不是原 WorkBuddy 增强版本，不能把通用包整目录覆盖到原站。

## 发布顺序

1. 在原 WorkBuddy 项目中确认应用绑定仍指向上述应用，核对当前线上版本，防止另一会话已发布更新。
2. 在维护窗口保存当前 `app.mjs`；按原部署手册备份数据库和 `encryption.key`，备份只放私有目录。SQLite 在线备份应使用 `.backup` 或停止写入后的完整副本。
3. 核对新文件哈希，替换原项目的 `app.mjs`。本次没有新迁移，保留已有 0000–0002 迁移记录。
4. 使用原 WorkBuddy 项目的发布功能更新同一个应用，保留原入口、环境变量、持久化目录、应用绑定和域名。
5. 发布后先检查 `/healthz`，再请求 `/api/build`：应返回 `version: v67`，且 appRevision、interfaceRevision 与随包 build-info.json 相同。
6. 手机刷新原站，依次核对主页、工具箱、群体样本、乐曲成绩与分类 OP。推 Rating 选择每页 100 首后应可到最后一页；补 OP 初值为 10 / 16。
7. 用自己的可恢复记录核对改分、改标、刷新、同步保留及恢复原始记录。确认后台账号、样本数和管理功能保留；本地测试结果不能代替这一步线上验收。

## 回滚

发布上一步保留的旧 `app.mjs`，继续使用同一账号数据库与密钥。本次修正数据新增在 sources.preferences 的私有字段中，旧版本不会使用这些字段，原始来源 payload 保留。回滚期间不要在旧版资料编辑中保存偏好，以免旧逻辑清掉它不认识的修正字段；再次升级后可继续读取尚存的修正。

## 成绩修正的数据兼容

- 成绩增删改以谱面键保存到所属数据源的 preferences，不改表结构。
- 同步、重绑定及文件更新保留修正。恢复操作采用最新的来源原始成绩。
- 编辑冲突返回提示，刷新当前档案后重试；不会默默覆盖另一窗口的新修正。
- 改分不写回落雪或水鱼。本站真实群体样本继续用原始同步成绩。

已脱敏的上一版平台手册留在 `docs/archive/handovers/handoff-v66/DEPLOY-RUNBOOK.md` 供核对。任何密钥均由部署环境提供。

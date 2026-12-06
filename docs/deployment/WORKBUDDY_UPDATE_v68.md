# 用户自行更新 WorkBuddy：v68

本轮开发者只发布 ChatGPT 原站，没有修改 WorkBuddy 目录和服务。

完整包 deploy/standalone 内含新版 app.mjs 与 0003_feedback。保留原增强 admin.mjs、平台 server.mjs、DB 和密钥。升级前备份现有数据库、密钥与 app.mjs；核对新哈希。

v68 补齐旧 ChatGPT 站缺失的反馈表；已有 v66 WorkBuddy 的 feedbacks 表可保留。若库没有此表，先应用 drizzle/0003_feedback.sql；迁移为 IF NOT EXISTS，不清空已有表。将迁移及追加的 journal 与实际运行目录一致管理，不用通用后台/入口覆盖增强版。

发布后核对 /api/build、手机、登录、同步、样本和增强后台；失败恢复旧 app.mjs，原用户表未更改。详细平台操作参考原 DEPLOY-RUNBOOK。

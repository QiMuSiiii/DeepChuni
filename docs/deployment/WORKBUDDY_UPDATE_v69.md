# 用户自行更新 WorkBuddy：v69

本轮仅发布 ChatGPT 原站，未修改 WorkBuddy 目录或服务。沿用用户提供的 DEPLOY-RUNBOOK；保留增强版 admin.mjs、平台 server.mjs、环境配置、数据库和配套 encryption.key。

升级前备份原 app.mjs、数据库和密钥；将 v69 升级包 app.mjs 与 build-info.json 对应替换。本次无新表和新迁移；v68 的 0003_feedback 仅用于缺失 feedbacks 的旧库，已有表不重复清空或重建。完整包中的通用后台不覆盖现有增强后台。

启动后检查 `/api/build` 与包内版本／哈希、手机背景与名片、国服 NEW 20 和定数切换、登录同步、样本、后台。失败时恢复旧 app.mjs 与配套构建说明，原账号数据保留。

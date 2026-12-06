# v48 原站云端发布依据

2026-11-10：用户明确要求继续部署至 https://chuni-overpower-console.deepchuni-legacy.chatgpt.site/ ，方便手机查看。

已通过 Sites 确认原站属于当前账号，访问范围为 public，线上最新版本号为 47；远程源码 HEAD 为 5e2dbe321b958b0b394bc0571e505a4e042f51fc，与 v47 交接包相符。以此为基础更新已验证的 v48。

保留原项目 ID、公开访问范围、D1 的 DB 绑定、环境变量和数据库迁移记录。SQL 与 journal 内容均与远程基线一致，无需新增数据库迁移；不上传本机数据库或密钥。

v48 已通过 34 组自动测试、三页面七档宽度浏览器检查和独立启动持久化验证。Worker SHA256 为 466e43a128556d351d0630662e50420c12901ae1d30ed771f483ceaaab1c741a。

本文件记录发布依据；最终保存版本号与部署结果以 Sites 发布记录及本机 releases/v48-cloud-deployment.json 为准。

# v66 交接文件索引

此次继续开发以用户提供的 v66 为基线；不是重新实现 v47/v55。原始压缩包分别归档在项目 backups/v66，均不覆盖；SHA-256 与大小见 input-checksums.json。

| 文件 | 处理 |
| --- | --- |
| CHUNI_RECORD_v66_complete.zip | 原包备份；仅提取源码、资源、迁移、文档、测试和必要构建入口；历史 .work/data、密钥、旧输出不进入新发行包 |
| CHUNI_RECORD_v66_admin_system.zip | 原包备份；app/admin/server/db 四个入口与完整包内版本逐项同哈希 |
| CHUNI_RECORD_v55_to_v66_Handoff.md | 保存交接背景与后来需求覆盖先前默认值的记录 |
| UPDATE_LOG_v66.md | 保存原交付说明，不把其中线上成功声明当作本轮状态 |
| DEPLOY-RUNBOOK.md | 来自当前 WorkBuddy 项目，已脱敏保存；以保留原增强后台/入口/数据库/绑定为升级前提 |
| REFERENCE-mobile-v66.jpg | 用户提供的原手机截图，作为未对齐问题参照 |
| README_as_received.md / DEVELOPMENT_PROGRESS_as_received.md | 保留原包仍停在 v51 的文档原状；当前文档在项目根目录 |

v67 新需求见 docs/requirements/REQUEST_v67.md；新日志见 UPDATE_LOG_v67.md；最新运行源码与测试都在项目根目录。旧 ZIP 不随新版交付包再次分发。

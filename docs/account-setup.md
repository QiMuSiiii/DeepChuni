# 账号、加密与 OAuth 配置

本站使用自己的用户名 / 密码账号，数据源与第三方身份都绑定到已登录的本站账号。变量清单以 `.env.example` 为准，写入方式见 `README.md`「生产部署」，测试站的独立配置见 [DEV_SITE.md](DEV_SITE.md)。算分、底板与样本规则见 [GAME_RULES.md](GAME_RULES.md)。

## 加密

- `DATA_KEY`：64 位十六进制，用 AES-GCM 加密保存的数据源凭据。**跨部署必须保持不变**，更换后已有的数据源授权全部需要重新绑定。
- `PASSWORD_PEPPER`：参与密码哈希，可选。
- `SESSION_SECRET`：个人 API Key 与直连同步令牌的签名密钥，可选，至少 32 个字符；留空或过短时从 `DATA_KEY` 派生。

## 第三方 OAuth

回调地址是站点域名加下表的路径，要与应用登记的完全一致。落雪与水鱼的域名取自 `PUBLIC_ORIGIN`，QQ 互联取自当前访问的域名。

| 平台 | 回调路径 | 变量 | 未配置时 |
|---|---|---|---|
| 落雪 | `/oauth/lxns/callback` | `LXNS_CLIENT_ID`；机密应用另需 `LXNS_CLIENT_SECRET` | 仍可绑定个人 API 令牌 |
| 水鱼 | `/oauth/fish/callback` | `FISH_CLIENT_ID`、`FISH_CLIENT_SECRET` | OAuth 入口不可用 |
| QQ 互联 | `/oauth/qq/callback` | `QQ_CLIENT_ID`、`QQ_CLIENT_SECRET` | 不能验证 QQ 身份 |

- 用户在资料里填写的 QQ 号只是联系方式，不能用来登录或认领账号；只有 QQ OAuth 回调成功才建立身份关联。
- `LXNS_CATALOG_VERSION` 是国服曲库的数据版本，与界面的版本主题无关。

参考：[落雪 OAuth 指南](https://maimai.lxns.net/docs/oauth-guide)、[落雪 CHUNITHM API](https://maimai.lxns.net/docs/api/chunithm)。

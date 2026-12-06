# DeepChuni 原生直连同步器 (`deepchuni-sync`)

零第三方依赖（无需落雪、无需水鱼），直接通过本机微信内置浏览器同步 **CHUNITHM 国服（华立）** 的全量成绩与收藏品到 [DeepChuni](https://deepchuni.xyz)：

- **全 6 难度成绩**（BASIC / ADVANCED / EXPERT / MASTER / ULTIMA / WORLD'S END + FC/AJ/AJC/FullChain）
- **全部已拥有角色 + 每个角色的真实等级**（切换角色不再全变 Lv.1）
- **全部已拥有称号**（含稀有度配色，支持称号图鉴「已拥有 / 未拥有」全量对比，个人主页可直接装备任意已拥有称号）
- **天然稳定通过腾讯云 EdgeOne**：仅在 `chunithm.wahlap.com:443` 启用 MITM，复刻本机微信浏览器完整会话与家宽 IP，其余所有微信聊天、支付与普通网页流量 100% 透传不解密。

## 使用步骤（3 步完成）

1. 登录 [https://deepchuni.xyz](https://deepchuni.xyz) → 点击右上角「绑定数据源」→ 在 **DeepChuni 原生直连扒分** 卡片点击 **「生成 / 刷新密钥」** 并复制 `dc_sync_...` 密钥。
2. 运行 `deepchuni-sync.exe`（Windows）或 `deepchuni-sync`（macOS）：
   - 首次运行会自动为本机生成独立自签 CA 根证书并安装到用户信任库（用于解密 `chunithm.wahlap.com`），并自动切换系统代理；同步完成后会自动恢复原代理并退出，也可按 `Ctrl+C` 提前退出。
   - 按提示粘贴 `dc_sync_...` 密钥，校验通过后会自动保存到同目录 `deepchuni-sync.json`。
3. 打开 **PC 版微信** → 进入华立「中二节奏」公众号 → 点击进入个人主页。微信窗口内会自动显示 DeepChuni 实时同步进度条，数秒后完成全量入库！

## 常用命令行参数

```text
-addr 127.0.0.1:8033       本地代理监听地址
-token dc_sync_xxx         直接传入同步密钥
-endpoint https://deepchuni.xyz  自定义目标站点
-no-edit-global-proxy      不自动修改系统代理（适合手动配置代理/Clash 分流）
-check                     只统计各页条数，不上传、不写档案，8 分钟后自动恢复代理
-export-json               将本次结构化结果保存到同目录 JSON
-cert-dir <dir>            指定 CA 证书目录（-check 时复用已有证书）
-install-cert              仅安装本地 CA 根证书
-uninstall-cert            从系统卸载本地 CA 根证书
```

## 自行编译

```bash
cd tools/deepchuni-sync
go build -o deepchuni-sync.exe .
```

# 部署手册 · CHUNI RECORD 中二查分台

> 适用对象：本项目（落雪查分台）的每一次版本更新
> 线上：https://lxns-score-console.app.workbuddy.host/?sharecode=I6AG3BCAGM
> 应用 ID：`wbapp_IIiNyHva7I5AAy425QMzQ9`
> 部署目录：`C:\Users\Cheems\WorkBuddy\2026-10-25-13-46-29`

---

## 一、每次部署需要哪些文件

### 1.1 交付包里要取的文件

版本包通常是 `CHUNI_RECORD_vXX_complete.zip`（约 120 MB，含源码、文档、测试库）或 `CHUNI_RECORD_vXX_admin_system.zip`（约 9.4 MB，纯部署文件）。

**真正需要的只有 `deploy/standalone/` 这一层**（部分版本的包是扁平结构，文件直接在根目录）。

| 文件 | 是否替换到线上 | 说明 |
|---|:---:|---|
| `app.mjs` | ✅ **替换** | 唯一需要每次更换的文件。业务全在这里（12~16 MB，内联曲库 + 前端 + 服务端逻辑） |
| `admin.mjs` | ❌ **永不替换** | 后台管理系统。线上是本地增强版（47,675 B），包内是官方原版（42,448 B），覆盖会丢失以下功能：样本玩家列表、导出备份、查看玩家上传数据、登录计数展示、分页/详情/解绑/删号/操作日志 |
| `server.mjs` | ❌ **永不替换** | HTTP 入口。线上是平台适配版（6,694 B），包含固定 `PUBLIC_ORIGIN`、`TRUST_PROXY`、gzip/ETag、`/admin` 路由。包内原版 3,861 B 会导致所有写请求被 Origin 校验拒绝 |
| `db.mjs` | ❌ 不替换 | SQLite 封装 + 迁移执行器。包内与线上 md5 一致，无需动 |
| `drizzle/` | ⚠️ 仅在有新迁移时复制 | 当前为 `0000_accounts` / `0001_identities` / `0002_profile_preferences`。若包内出现 `0003_*`，需连同 `meta/_journal.json` 一起复制 |
| `package.json` | ❌ 不替换 | 仅声明 `type: module`，不变 |
| `favicon.png` | ❌ 不替换 | 已存在 |
| `README.md` / `ART-SOURCES.md` / `Dockerfile` / `Caddyfile` / `compose.yaml` | ❌ 不替换 | 文档与容器配置，不影响运行 |

### 1.2 目录里必须保留的本地文件

| 文件 | 作用 | 丢失后果 |
|---|---|---|
| `.wbapp_IIiNyHva7I5AAy425QMzQ9.genie` | 应用绑定标记 | 发布时会新建应用、生成新链接，旧链接不再更新 |
| `.workbuddy/applications.yaml` | 应用绑定清单（记录 locator） | 同上 |
| `admin.mjs` | 本地增强后台 | 见上表 |
| `server.mjs` | 平台适配入口 | 站点写操作全挂 |

### 1.3 绝对不要上传的目录

| 目录 | 原因 |
|---|---|
| `data/` | 线上用户数据（`chuni.sqlite` + `encryption.key`）。本地上传会用空库覆盖线上，导致账号消失、加密数据永久无法解密。**每次发布前必须确认它不存在** |

---

## 二、部署前检查清单

- [ ] 解压包，确认 `app.mjs` 的实际位置（`deploy/standalone/` 或根目录）
- [ ] **读说明书**：`deploy/standalone/UPDATE_LOG_vXX.md`；若不存在，看 `CHANGELOG.md` 顶部
- [ ] 比对 `app.mjs` 的 size / CRC，确认与上一版不同（同名包内容常变）
- [ ] 比对 `admin.mjs`：若与本地不同，**仍然不要覆盖**
- [ ] 检查样本门槛是否仍为 3（见第四节）
- [ ] 备份当前 `app.mjs`
- [ ] 确认 `data/` 不存在

---

## 三、标准操作流程

### 3.1 解压（只取 standalone 层）

```bash
cd "C:/Users/Cheems/WorkBuddy/2026-10-25-13-46-29"
rm -rf _stage && python -c "
import zipfile, os, shutil
z = zipfile.ZipFile(r'C:\Users\Cheems\Downloads\CHUNI_RECORD_vXX_complete.zip')
prefix = 'deploy/standalone/' if 'deploy/standalone/app.mjs' in z.namelist() else ''
print('prefix:', repr(prefix))
i = z.getinfo(prefix + 'app.mjs')
print('app.mjs:', i.file_size, 'B | CRC', hex(i.CRC), '| mtime', i.date_time)
dst = '_stage'; os.makedirs(dst, exist_ok=True)
for n in [x for x in z.namelist() if x.startswith(prefix) and x.count('/') <= prefix.count('/') + 1]:
    rel = n[len(prefix):]
    if not rel or n.endswith('/'): continue
    t = os.path.join(dst, rel)
    os.makedirs(os.path.dirname(t) or dst, exist_ok=True)
    with z.open(n) as f, open(t, 'wb') as o: shutil.copyfileobj(f, o)
print('ok')
"
```

### 3.2 比对

```bash
for f in app.mjs admin.mjs db.mjs server.mjs; do
  a=$(md5sum "$f" | cut -d' ' -f1); b=$(md5sum "_stage/$f" | cut -d' ' -f1)
  [ "$a" = "$b" ] && echo "  same  $f" || echo "  DIFF  $f ($(stat -c%s "$f") vs $(stat -c%s "_stage/$f"))"
done
```

### 3.3 样本门槛检查（重要）

```bash
python -c "
import re
s = open('_stage/app.mjs', encoding='utf-8').read()
print('count.n<:', sorted(set(re.findall(r'count\.n<\s*(\d+)', s))))
print('minimum :', sorted(set(re.findall(r'minimum\s*:\s*(\d+)', s))))
print('HAVING  :', sorted(set(re.findall(r'HAVING COUNT\(\*\)\s*>=\s*(\d+)', s))))
"
```

期望输出：`['3'] ['3'] ['3']`。若出现 `5`，执行补丁：

```bash
python tools/patch-sample-threshold.py _stage/app.mjs 3
```

### 3.4 备份并替换

```bash
mkdir -p _chuni-work-20261030/_backup-vXX
cp app.mjs _chuni-work-20261030/_backup-vXX/app.mjs   # 备份旧版
cp _stage/app.mjs app.mjs                              # 只换这一个
node --check app.mjs && echo "syntax OK | $(stat -c%s app.mjs) B"
```

### 3.5 本地冒烟

```bash
(PORT=3180 PUBLIC_ORIGIN=https://lxns-score-console.app.workbuddy.host node server.mjs > /tmp/smoke.log 2>&1 &)
sleep 5
curl -s http://127.0.0.1:3180/healthz
curl -s -o /tmp/r.html -w '%{http_code} %{size_download}B\n' 'http://127.0.0.1:3180/?sharecode=I6AG3BCAGM'
grep -o 'app\.js?v=[a-f0-9]*' /tmp/r.html | head -1
curl -s -o /dev/null -w '%{http_code}\n' 'http://127.0.0.1:3180/api/catalog?sharecode=I6AG3BCAGM'
```

通过标准：`healthz` 返回 `{"status":"ok"}`，首页 200 且体积合理，锚点已变化。

### 3.6 清理并发布

```bash
kill %1 2>/dev/null; rm -rf data                          # 必须删掉测试库
workbuddy_sites_deploy(directory="<项目目录>", userAskedToPublish=true)
```

### 3.7 线上验证

```bash
B=https://lxns-score-console.app.workbuddy.host; SC=I6AG3BCAGM
curl -s -m 25 --compressed -o /tmp/live.html -w '%{http_code} %{size_download}B\n' "$B/?sharecode=$SC"
grep -o 'app\.js?v=[a-f0-9]*' /tmp/live.html | head -1
curl -s "$B/api/community?sharecode=$SC" | head -c 120
```

**必须同时核对 hash 与首页字节数**——有些版本只改服务端，hash 不变而体积变化。

### 3.8 数据核对

```bash
curl -s -c /tmp/ck.txt -o /dev/null "$B/admin?sharecode=$SC&token=[redacted]
curl -s -b /tmp/ck.txt "$B/api/admin/stats"
```

期望：`users` / `bound` / `active` 与部署前一致（只增不减）。

### 3.9 写部署报告

`deploy-reports/YYYY-MM-DD_HHMM_vXX.md`，必须包含：

1. 版本信息（包名、时间、hash、首页体积）
2. 说明书要点与核验结果
3. 文件变更（哪些替换、哪些保留）
4. 部署流程记录
5. 数据完整性对比（前后）
6. 异常与处理
7. 回滚位置

---

## 四、容易踩的坑（都是实际遇到过的）

| 现象 | 原因 | 处理 |
|---|---|---|
| 账号全没了、要重新注册 | 上传了本地生成的 `data/` | 从导出备份恢复 `chuni.sqlite` + `encryption.key` |
| 所有写操作失败 | `server.mjs` 被包内原版覆盖（`PUBLIC_ORIGIN` 未固定） | 恢复平台适配版 `server.mjs` |
| 后台功能突然消失 | `admin.mjs` 被覆盖 | 恢复本地增强版（47,675 B 那份） |
| 首页 200 但只有 60 多 KB | 发布中断留下半写状态 | 重新发布一次 |
| 首页 200 但连接超时/空白 | 同上的沙箱数据面异常 | 同上一节，重试发布 |
| 样本图表空白 | 门槛被改回 5 | 跑 `tools/patch-sample-threshold.py` |
| 版本号对不上 | 同名包被重新导出过 | 比 `app.mjs` 的 CRC 与 `mtime` |
| `/api/admin/*` 返回 403 | 未带 Cookie（平台网关拦截） | 先访问 `/admin?token=[redacted]

---

## 五、版本锚点对照表

| 版本 | `app.js?v=` | 首页体积 |
|---|---|---:|
| v33 | `5b883fc722b00dab` | 167,369 |
| v39 | `7795b573535b05df` | 167,615 |
| v41 | `98071c39ac4efae3` | 167,176 |
| v44 | `606f587d8c4fe93b` | 167,514 |
| v54 | `8f424679717cdd1d` | 238,953 |
| v60 | `4b281b7cbe7bc8fe` | 242,930 |
| v61a | `f41910f16f37f66c` | 251,912 |
| v61b | `cfe196cbf777eccb` | 252,435 |
| v61c | `cfe196cbf777eccb` | 252,619 |
| v62 | `557d576fa0ad8be5` | 252,619 |
| v63 | `25c4da1fdee6ef78` | 255,019 |
| v64a | `618bb97f7d9e4ee3` | 263,030 |
| v64b | `1efc61748ad165bf` | 263,030 |
| v64c | `8947cb1d5fc4c93f` | 266,995 |
| v65 | `5f92291d15c48f0e` | 268,905 |
| **v66** | **`a19442cf49a9ea4d`** | **271,866** |

> 注意 v61c / v62、v64a / v64b、v65 存在「同体积不同 hash」或「同 hash 不同体积」的情况，**必须两项一起看**。

---

## 六、回滚

```bash
cp _chuni-work-20261030/_backup-vXX/app.mjs app.mjs
node --check app.mjs
# 重新发布
```

历史版本位置：`_chuni-work-20261030/_backup-v30 … _backup-v66/`

数据库回滚（仅在结构损坏时）：用后台「导出备份」下载的 zip，解出 `chuni.sqlite` + `encryption.key` 覆盖 `data/` 后重启。

---

## 七、当前关键参数

| 项 | 值 |
|---|---|
| 后台地址 | `/admin?sharecode=I6AG3BCAGM&token=[redacted]
| `ADMIN_TOKEN` 位置 | `server.mjs` 第 27 行，可用同名环境变量覆盖 |
| 数据快照 | `_chuni-backup/pre-v54-20261110/`、后台「导出备份」 |
| 完整备份 | `_chuni-backup/2026-11-10_v44/` |
| 样本门槛补丁 | `tools/patch-sample-threshold.py` |
| 登录计数触发器 | 数据库内 `users_login_count`（不随 `app.mjs` 变化） |

---

## 八、打包规范（给交付方）

每次出包时，`deploy/standalone/` 里应当包含：

| 文件 | 必需 | 说明 |
|---|:---:|---|
| `app.mjs` | ✅ | 本次修改的主体 |
| `admin.mjs` | ✅ | 官方版本（部署方不会覆盖，但需保留以核对差异） |
| `server.mjs` | ✅ | 官方版本（部署方不会覆盖，用于对比是否新增了路由） |
| `db.mjs` + `drizzle/` | ✅ | 判断是否新增数据库迁移 |
| `UPDATE_LOG_vXX.md` | ✅ **最重要** | 版本更新交付说明书：用户诉求 / 实际解决 / 与上版差异 |
| `CHANGELOG.md` | ✅ | 更新到当前版本（不要停留在上一版） |
| `README.md` | 可选 | 说明 |

**不要打进包里的内容**：

- `data/`（含 `chuni.sqlite`、`encryption.key`）——线上数据靠导出备份，不靠包传递
- `node_modules/`
- `.work/` 下的临时测试库（有的包里塞了几十个 98,304 B 的空 `chuni.sqlite`，纯属噪音）
- `dist/` 里的历史构建产物

**最容易出问题的一条**：包内文档滞后。已发生两次——v66 包里只有 `UPDATE_LOG_v65.md`、`CHANGELOG.md` 也停在 v65，导致部署方无法判断改了什么，只能靠字节数猜。建议打包脚本强制检查 `UPDATE_LOG_v<当前版本>.md` 存在，否则中止打包。

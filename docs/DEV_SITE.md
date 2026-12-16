# DeepChuni 合作开发手册

想发给别人试用时，把改动推到 `dev`。决定正式上线时，再向 `main` 提交 PR，通过 CI 后可以自行合并，无需等待站长批准。

| 目标 | 怎么发布 | 怎么确认 |
| --- | --- | --- |
| [测试站](https://dev.deepchuni.xyz) | 推送到 `dev`，每次自动构建 | [Deploy Dev](https://github.com/QiMuSiiii/DeepChuni/actions/workflows/deploy-dev.yml) 的 `publish` 通过 |
| [正式站](https://deepchuni.xyz) | 业务代码合入 `main`，自动发布 | [Auto Deploy Production](https://github.com/QiMuSiiii/DeepChuni/actions/workflows/deploy-prod.yml) 通过 |

**正式站没有额外的人工审批。** 直接推送业务代码到 `main` 也会触发正式发布，请按仓库约定走 PR。测试站部署成功不会自动把任何内容合入 `main`。

## 第一次使用

在已经克隆的项目目录里操作。先用 `git status` 确认没有未保存的改动。首次检出共享测试分支用下面两行。

```sh
git fetch origin main dev
git switch --track origin/dev
```

已有本地 `dev` 时，改用 `git switch dev` 和 `git pull --ff-only origin dev`。如果只做一次独立功能，建议使用下面的功能分支流程，方便只发布自己的改动。

## 推送试用，单独上线

1. 从最新正式版开一个功能分支。下面以 `feat/song-search` 为例，请换成自己的分支名。

```sh
git fetch origin main dev
git switch -c feat/song-search origin/main
npm ci
```

2. 在功能分支上完成开发。要进入正式站的功能按 [工程规则](ENGINEERING.md) 和 [版本规范](../AGENTS.md) 更新版本与日志。只做临时测试时，可以沿用当前版本号。只添加本次修改的文件，提交前检查暂存区。

```sh
git add -- <本次修改的文件路径>
git diff --cached --check
node scripts/debt-check.mjs
git commit -m "feat: 改进乐曲检索"
git fetch origin main dev
git push -u origin feat/song-search
```

3. 把功能分支合入共享的 `dev`，推送后等待测试站工作流变绿。

```sh
git switch dev
git pull --ff-only origin dev
git merge feat/song-search
git push origin dev
```

4. 打开 [测试站](https://dev.deepchuni.xyz) 体验。继续修改时先切回 `feat/song-search`，重复提交与合入 `dev` 的步骤。多人并行时请保留其他人的测试内容。遇到冲突先协调解决，禁止强推。
5. 正式上线前再次同步 `origin/main`。如主线有更新，在功能分支合入最新主线，按规则处理版本号冲突、重跑构建与测试后推送。开 PR 时选择 **base 为 main，compare 为自己的功能分支**。在 Files changed 确认范围，CI 通过后即可合并。不要把共享 `dev` 上别人的未完成功能一并发布。

若已经直接在 `dev` 提交，只想发布其中几笔改动，可以从最新 `origin/main` 新建功能分支，用 `git cherry-pick <提交号>` 按先后顺序挑出自己的提交，再按第 5 步发版。

## 测试范围和注意事项

- 测试站是公开网址。浏览器标签页带有「测试站」字样。优先用演示档案和虚构数据，注册测试账号时使用独立密码。不要上传真实玩家档案、私密图片或任何密钥。
- 测试站使用独立的数据库和私有图片桶。重新部署保留测试数据，发布正式版不会带走这些数据。正式站账号、成绩、排行榜和登录状态不会同步过来。
- 测试站不接入正式站的第三方授权、直连、QQ 机器人、香港出图服务及定时任务。对应接口可能提示不可用，空榜和空统计属于正常情况。
- 测试库按 `drizzle/meta/_journal.json` 依次应用迁移。新建迁移用新文件，已应用的文件不要改名或重写。正式库迁移仍按项目原流程处理。
- 不需要 Cloudflare 登录或本地部署。不要提交生产配置、环境变量、数据库备份或生成文件。

## 如何判断上线与排错

- [测试站健康检查](https://dev.deepchuni.xyz/healthz) 返回 `ok`。[构建信息](https://dev.deepchuni.xyz/api/build) 显示版本。小改动可能沿用相同版本号，此时以响应头 `X-DeepChuni-Dev` 的完整提交号为准，与 [dev 分支](https://github.com/QiMuSiiii/DeepChuni/commits/dev/) 最新提交对照。
- 页面仍旧时，先检查提交号，再试强制刷新或无痕窗口。工作流失败时先看 `build` 或 `publish` 的首条错误。手动重试请在 **Deploy Dev → Run workflow** 中选 **dev**。旧提交无法覆盖更新的分支头。
- 撤回测试改动时，在 `dev` 上用 `git revert <提交号>` 生成反向提交并推送。已经执行的数据库迁移不会自动撤销，需要另写兼容迁移。
- 正式发布完成后检查 [正式站健康状态](https://deepchuni.xyz/healthz) 和 [版本](https://deepchuni.xyz/api/build)。纯文档、测试、开发工具和所列工作流配置变更不会触发正式部署。

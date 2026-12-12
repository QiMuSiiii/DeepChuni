# 部署记录

从 v273 起，生产部署记录由「Auto Deploy Production」工作流（`.github/workflows/deploy-prod.yml`）在冒烟检查通过后生成，仓库里不再保存手动维护的部署状态文件。

## 为什么不放在仓库里

多人经 PR 合入 `main`。若每次部署都改同一个跟踪文件，并行 PR 会反复冲突；若让工作流把记录提交回 `main`，又要给生产工作流开 `contents: write`，还会和随后的 PR 合并相互竞争。工作流运行记录天然按部署区分，不需要合并。

`/api/build` 只返回构建时已知的版本与各修订号。提交 SHA 和 Worker 版本 ID 在部署时才确定，写进构建产物会让同一源码的三端构建结果不一致，所以不放进 `/api/build`。

## 去哪里看

- **当前线上版本**：`https://deepchuni.xyz/api/build` 的 `version`、`appRevision`、`cssRevision`、`renderRevision`。
- **某次部署**：在 Actions 打开对应的 Auto Deploy Production 运行，Summary 页的「Deployment record」表格；同一运行的 artifact `deployment-record-<run id>-<attempt>` 里是 `deployment-record.json`。
- **命令行**：

```bash
gh run list --workflow "Auto Deploy Production" --branch main --limit 5
```

```bash
gh run download <run id> --name deployment-record-<run id>-1
```

记录字段：`version`、`commit`、`workerVersionId`（取自 wrangler 输出的 `Current Version ID`）、`deployedAt`、`runId`、`runAttempt`、`runUrl`、`event`、`appRevision`、`cssRevision`、`renderRevision`、`rendererRolledOut`。只有冒烟检查通过的部署才会生成记录；冒烟失败会自动回滚，不留记录。

## 保留期与历史

- artifact 保留 90 天。更早的 Worker 版本 ID 与部署时间在 Cloudflare 控制台 Workers → deepchuni → Deployments 中查看；回滚用 `npx wrangler rollback <版本 ID> --config deploy/cloudflare/wrangler.prod.jsonc`，需事先获得授权。
- v272 及以前的部署历史冻结在 `docs/archive/DEPLOYMENT_STATUS_v272.json`（v271、v272 已补记；这两次的运行 ID 和精确部署时间当时未记录）。更早的基线和回滚目标见 `docs/archive/BASELINES.md`。
- 在工作流之外手动部署时，把 Worker 版本 ID 写进 `CHANGELOG.md` 该版本条目的「部署」一项。

# v291 更新日志 · debt-ratchet 运行时读取 PR 标签

日期：2026-12-12，基线：v290

## 变更

- `.github/workflows/ci.yml` 的 `debt-ratchet` job（#35）：原来用 `github.event.pull_request.labels` 判断 PR 有没有 `debt-baseline-raise` 标签。手动重跑会沿用触发时的事件载荷，所以先跑 CI 再加标签，重跑也读不到这个标签，只能推一个新 commit 或关闭再打开 PR。现在新增一步 “Read current PR labels”，用 `GITHUB_TOKEN` 调 `GET /repos/{repo}/pulls/{n}` 读取 PR 当前的标签。job 级权限为 `contents: read` 与 `pull-requests: read`，只在 `pull_request` 事件中运行。
- 查询失败时这一步失败，整个 job 也失败（fail closed），不会因为读不到标签而放行，也不会悄悄当作没有标签。push 到 `main` 时这一步跳过，不批准，与原来一致。
- 没有采用“为 `labeled` / `unlabeled` 事件单独触发”的方案：那样每次改标签都要重跑整套 CI。现在加标签后在 Actions 中重跑 `debt-ratchet` 即可。
- `docs/ENGINEERING.md` 第 5 节写明了重跑方式。

## 验证

- 把这一步的脚本取出，用与 Actions 相同的 `bash -e -o pipefail` 本地运行：
  - 真实 PR #42（无该标签）：输出 `approved=`，退出码 0。
  - 不存在的 PR（404）：这一步失败（退出码 1），不输出结果。
  - 模拟 `gh` 返回 `debt-baseline-raise`：输出 `approved=1`。
  - 模拟返回近似名 `debt-baseline-raise-x`：不批准（整行精确匹配）。
- 工作流 YAML 能正常解析，job 权限和步骤顺序正确。PR 自身的 CI 会实际运行这一步。
- `node scripts/debt-check.mjs`、`node tests/debt-check.mjs` 通过，构建指纹与 `origin/main` 一致。

## 部署

- 发布状态见 GitHub Auto Deploy Production 记录。站点代码不变，无 D1 迁移。

## 已知限制

- 有 triage 或 write 权限的人都能加标签。要做到“只由所有者批准”，需要所有者为 `main` 设置 Ruleset 或 CODEOWNERS。
- 加标签的正向路径没有在真实 PR 上演练过，因为这需要所有者给 PR 加审批标签。
- 目前标签只对基线上调起作用，新增测试排除项不论有无标签都会失败（#43 待所有者决定），`ENGINEERING.md` 已注明。
- 标签加上后一直有效，之后推送的新提交也算已批准，这一点和原来相同。如果需要逐次批准，可以在 `synchronize` 时移除标签，或把批准和 head SHA 绑定。
- 如果以后启用 merge queue（`merge_group` 事件），这一步会被跳过，基线上调在队列中会失败，届时需要另行处理。

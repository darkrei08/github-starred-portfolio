# Compare GitHub Actions and n8n for portfolio synchronization

Type: research
Status: resolved

## Question

Given the existing hourly/manual GitHub Actions workflow, `STARRED_REPOS_TOKEN`, GraphQL native-list synchronization, public `Personal` list, and absence of n8n configuration in this repository, which automation boundary is safer and more reproducible for the starred snapshot, catalog, taxonomy lists, and Personal list: GitHub Actions, n8n, or a constrained hybrid? Compare trigger support, credential scope, network-write safety, access to `/root/git/personale`, idempotency, observability, recovery, cost, and platform constraints. Return a recommendation and the facts that decision tickets need; do not write automation code.

## Answer

**Recommendation: keep GitHub Actions as the primary automation boundary for the starred snapshot, catalog, and taxonomy-list synchronization. Do not add n8n or a hybrid until a separate decision establishes a real n8n host and the Personal-list source of truth.**

### GitHub Actions

- Already present in `.github/workflows/refresh-starred.yml` with hourly `schedule`, manual `workflow_dispatch`, Ubuntu runners, concurrency cancellation, and repository checkout.
- Fits the code-owned path: the runner can execute `scripts/update-starred.sh`, `scripts/generate-catalog.mjs`, tests, and the native-list sync from the checked-out repository.
- Public-repository GitHub-hosted Actions are free according to GitHub's billing documentation; the workflow already has repository-native logs, summaries, commit history, and reruns.
- The current workflow grants `contents: write` and uses `STARRED_REPOS_TOKEN`. Native-list mutations additionally require the user scope confirmed during the earlier apply. That external credential must remain a narrowly scoped repository secret and must not be replaced with broad `GITHUB_TOKEN` permissions.
- It cannot see the controller's `/root/git/personale` filesystem. Therefore it can automate `Personal` only from a committed manifest or another repository-visible source, not from the current host-local inventory.
- The sync script's read-before-write, membership union, and idempotent comparison are appropriate for reruns, but sequential GraphQL mutations are not transactional; a failed run can stop after a partial set of successful assignments.

### n8n

- n8n supports Cloud and self-hosting through npm or Docker, a Schedule Trigger, encrypted credentials, execution history, and retrying failed executions.
- n8n Cloud cannot directly read `/root/git/personale`. A self-hosted instance could access that inventory only if deliberately deployed on or mounted into the host, which introduces infrastructure, filesystem, backup, and secret-boundary decisions absent from this repository.
- n8n adds a second operational owner and a second credential store. Its execution UI and retries are useful for multi-service workflows, but the workflow definition and permissions are not currently versioned or configured here.
- n8n Cloud has a recurring subscription; self-hosting avoids the hosted execution fee but adds infrastructure and maintenance cost. No n8n deployment exists to validate either route.

### Hybrid

A hybrid could use GitHub Actions for the reproducible repository pipeline and n8n for notifications or host-local Personal-list discovery. It is not the smallest safe route now: it duplicates triggers and credentials, complicates idempotency and partial-failure recovery, and still requires a source-of-truth decision for `Personal`.

### Decision input for the next tickets

- Use GitHub Actions for snapshot/catalog/taxonomy automation.
- Keep `Personal` manual until ticket `Choose the Personal list source of truth` decides between a committed manifest and host-local inventory.
- Do not grant automation permission to mutate `Personal` or bypass dry-run review yet.
- Treat partial GraphQL writes as a recoverable, idempotent rerun problem; require read-back verification and a failure summary before any automated mutation.

## Evidence

- Repository workflow: `.github/workflows/refresh-starred.yml`.
- Repository implementation: `scripts/update-starred.sh`, `scripts/generate-catalog.mjs`, and `scripts/sync-github-lists.mjs`.
- GitHub Actions events and scheduling: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
- GitHub Actions workflow syntax and permissions: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax
- GitHub Actions secrets: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets
- GitHub Actions reruns: https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs
- GitHub Actions billing: https://docs.github.com/en/actions/concepts/billing-and-usage
- n8n hosting and product documentation: https://docs.n8n.io/
- n8n executions and retries: https://docs.n8n.io/workflows/executions/all-executions/
- n8n pricing and credential handling: https://n8n.io/pricing/
- n8n source-control environments: https://docs.n8n.io/source-control-environments/create-environments/

## Comments

- 2026-11-27: Research completed from repository evidence and official GitHub/n8n documentation.
- Wayfinder resolution: use GitHub Actions as the primary automation boundary for the repository pipeline; do not introduce n8n or a hybrid before an explicit host and source-of-truth decision.

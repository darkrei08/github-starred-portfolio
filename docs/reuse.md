# Reuse this project

This repository can be reused as a deterministic portfolio and GitHub-list organizer. It has no hosted service and does not require a web UI.

## Prerequisites

- Node.js 22 or newer.
- `gh` authenticated as the account that owns the stars and native lists.
- `jq` for the snapshot refresh.
- A user/account GitHub token for reading starred repositories and managing native lists.

For a fine-grained token, grant Account > Starring: read and validate native-list access for the target account. The token used by GitHub Actions is stored as the repository secret `STARRED_REPOS_TOKEN`; it is never committed. Do not substitute the repository-scoped Actions `GITHUB_TOKEN`: this workflow needs the account that owns the stars and lists.

## Fork and configure

1. Fork or clone the repository.
2. Replace the account-specific `darkrei08` references in `.github/workflows/refresh-starred.yml` and `README.md` if you want your own scheduled publication.
3. Verify the authenticated account and add the token as a repository secret:

   ```bash
   read -rsp 'GitHub token: ' STARRED_REPOS_TOKEN; echo
   GH_TOKEN="$STARRED_REPOS_TOKEN" gh api user --jq '.login'
   GH_TOKEN="$STARRED_REPOS_TOKEN" gh api user/starred --paginate >/dev/null
   printf '%s' "$STARRED_REPOS_TOKEN" | gh secret set STARRED_REPOS_TOKEN --repo OWNER/REPOSITORY
   unset STARRED_REPOS_TOKEN
   ```

   The published workflow rejects a missing token and refuses to continue when the authenticated account does not match the configured owner.

4. Define the repository origins you want in the public `Personal` list by editing `data/personal-manifest.json`. Use canonical `owner/name` values only.
5. Adjust `data/list-definitions.json` if the default taxonomy does not match your collection. Each definition needs `id`, `name`, `purpose`, `signals` and an explicit `order`.
6. Keep human decisions in `data/curation-overrides.json` or `data/list-membership.json`; do not hand-edit the generated catalog or snapshot.

## Local workflow

Refresh the authenticated starred snapshot and regenerate outputs:

```bash
bash scripts/update-starred.sh
node scripts/generate-catalog.mjs
node scripts/generate-review-backlog.mjs
```

Run the checks:

```bash
node scripts/check-readme.mjs
node --test tests/*.test.mjs
bash scripts/init-tooling.sh --check
git diff --check
```

Review one repository or the full plan:

```bash
node scripts/classify-repository.mjs owner/repository
node scripts/sync-github-lists.mjs --dry-run
```

Apply only after reviewing the plan:

```bash
node scripts/sync-github-lists.mjs --apply
```

## What the automation does

- Diffs complete authenticated `GET /user/starred` snapshots to detect additions and removals.
- Classifies repositories using name, description, language and topics.
- Supports several native lists per repository when independent signals qualify.
- Keeps one primary list for the generated catalog.
- Preserves list memberships not managed by the taxonomy.
- Removes obsolete taxonomy memberships after unstar while preserving `Personal` and unrelated lists.
- Verifies mutation responses through native-list read-back.
- Publishes evidence in `docs/classification-evidence.md` and the review queue in `docs/curation-backlog.md`.

## Known limits

- Classification uses repository metadata, not README content.
- Repositories without sufficient evidence remain in `needs_review`.
- GitHub list names are kept ASCII because GitHub does not document emoji rendering or slug stability.
- Native list slugs are server-owned and should not be computed from names.
- Gmail notification is deferred and is not part of the active workflow.
- The workflow currently targets a single account. Multi-tenant operation is out of scope.

## License

MIT. See [LICENSE](../LICENSE).

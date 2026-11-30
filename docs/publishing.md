# Refreshing the portfolio and syncing native lists

This repository is public on GitHub. It does **not** use GitHub Pages and contains no local web interface. The durable outputs are the Markdown catalog and the native GitHub lists owned by `darkrei08`.

## Hourly starred refresh

`refresh-starred.yml` checks GitHub every hour, updates the snapshot, catalog, and classification evidence, plans native-list reconciliation, and applies the verified list plan on scheduled runs. Manual runs expose an explicit `dry-run` or `apply` mode. The complete workflow requires the repository secret `STARRED_REPOS_TOKEN`, containing a user/account token for `darkrei08` that can call `GET /user/starred` and update native lists. The workflow also verifies the authenticated login before reading or writing data.

`STARRED_REPOS_TOKEN` is a secret name chosen by this workflow, not a GitHub-required name. It can only be renamed together with the workflow's `GH_TOKEN` mapping. Do not replace the account token with `GITHUB_TOKEN`: Actions' `GITHUB_TOKEN` is scoped to this repository installation and cannot read `darkrei08`'s complete starred inventory or satisfy the native-list account check. For a fine-grained token, grant Account > Starring: read and validate native-list access with the target account before saving it.

Verify the token before saving it. These commands print only the account login and API status, never the token value:

```bash
read -rsp 'GitHub token: ' STARRED_REPOS_TOKEN; echo
GH_TOKEN="$STARRED_REPOS_TOKEN" gh api user --jq '.login'
GH_TOKEN="$STARRED_REPOS_TOKEN" gh api user/starred --paginate >/dev/null
printf '%s' "$STARRED_REPOS_TOKEN" | gh secret set STARRED_REPOS_TOKEN --repo darkrei08/github-starred-portfolio
unset STARRED_REPOS_TOKEN
```

No repository secrets are committed. GitHub Actions uses its short-lived `GITHUB_TOKEN` only for repository writes.

## Releasing a version

Releases are driven by pushed semantic-version tags. `release.yml` triggers only on tags matching `v*.*.*`, validates the tag as strict `vX.Y.Z`, and creates the GitHub Release automatically with generated notes and the tag as title. Existing releases are left unchanged, so repushing a tag is safe. Hourly catalog refreshes never create releases because the workflow has no push-to-`main`, schedule, or manual trigger.

Create and push an annotated tag from an up-to-date `main`:

```bash
git tag -a vX.Y.Z -m "vX.Y.Z"
git push origin vX.Y.Z
```

GitHub Actions provides `GITHUB_TOKEN` to the workflow; no custom secret is needed.

## Operator verification and deferred email

Every run writes a GitHub Step Summary with starred deltas, reconciliation mode, assignment counts, read-back results, and any missing repositories. The job status is the primary pass/fail signal. Gmail SMTP delivery is intentionally deferred; its configuration contract is tracked in the [Gmail notification configuration ticket](../.scratch/github-starred-portfolio/issues/08-gmail-notification-parameters.md) and is not wired into the active workflow. No SMTP secret is required for the current production run.

## Native GitHub lists

GitHub's native lists can be inspected through GraphQL even though the REST probe `GET /user/starred/lists` returns `404`:

```bash
gh api graphql -f query='query { viewer { lists(first: 100) { nodes { id name slug } } } }'
```

The repository uses these authenticated GraphQL operations:

- `createUserList(input: CreateUserListInput!)` to create public category lists;
- `updateUserListsForItem(input: UpdateUserListsForItemInput!)` to assign a repository to list IDs while preserving existing memberships;
- `viewer.lists` and `UserList.items` to verify current membership.

The public [Personal list](https://github.com/stars/darkrei08/lists/personal) is driven by the committed `data/personal-manifest.json`, containing canonical GitHub origins. Repositories without a GitHub origin are not represented in the manifest.

The sync script preserves all existing list memberships and does not delete or edit lists outside the planned assignments. A repository can enter multiple lists when separate definitions have independent evidence; the strongest list is the primary one used in the generated catalog.

Run the deterministic plan locally first:

```bash
node scripts/sync-github-lists.mjs --dry-run
```

Apply only the verified suggestions after reviewing the JSON plan:

```bash
node scripts/sync-github-lists.mjs --apply
```

A manual apply without `--previous-starred-file` never removes taxonomy membership for repositories absent from the current snapshot. The scheduled workflow supplies the prior complete starred snapshot so only known star-to-unstar transitions can remove managed taxonomy membership.

The scheduled workflow performs the same plan and apply sequence after repository checks. A manual workflow run accepts `dry-run` or `apply` as its native-list mode.

Regenerate the review queue and the deterministic evidence report after changing the snapshot or taxonomy:

```bash
node scripts/generate-review-backlog.mjs
```

The report writes `docs/curation-backlog.md` with excluded repositories and multi-list overlaps, and `docs/classification-evidence.md` with per-list scores and matched signals. Private repository analysis is published only in aggregate in [private repository evidence](private-repository-evidence.md).

The current snapshot count is recorded in the generated `docs/starred-catalog.md`. The dry run assigns only high-confidence or human-approved suggestions; low-confidence and overlapping evidence remains excluded with a reason instead of being silently forced into a category. Its `assignments` array lists every proposed repository-to-list change with status, confidence, evidence, and alternatives so the plan can be reviewed before writing.

Native lists are visible at:

```text
https://github.com/stars/darkrei08/lists/LIST_SLUG

# Current workspace collection
https://github.com/stars/darkrei08/lists/personal
```

## Verification workflow

`quality.yml` runs the tests, regenerates the catalog, validates the classifier, checks README structure, and checks whitespace on pushes to `main`, pull requests, and manual dispatch. After native-list synchronization, rerun the dry run and query `viewer.lists` plus each list's `items` connection to verify names, slugs, and repository counts.

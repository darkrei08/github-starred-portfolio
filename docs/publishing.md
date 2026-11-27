# Refreshing the portfolio and syncing native lists

This repository is public on GitHub. It does **not** use GitHub Pages and contains no local web interface. The durable outputs are the Markdown catalog and the native GitHub lists owned by `darkrei08`.

## Hourly starred refresh

`refresh-starred.yml` checks GitHub every hour, updates the snapshot and catalog, and pushes only when starred repositories changed. It requires the repository secret `STARRED_REPOS_TOKEN`, containing a token that can call `GET /user/starred` for `darkrei08`.

Verify the token before saving it:

```bash
read -rsp 'GitHub token: ' STARRED_REPOS_TOKEN; echo
GH_TOKEN="$STARRED_REPOS_TOKEN" gh api user/starred --paginate >/dev/null
unset STARRED_REPOS_TOKEN
gh secret set STARRED_REPOS_TOKEN --repo darkrei08/github-starred-portfolio
```

No repository secrets are committed. GitHub Actions uses its short-lived `GITHUB_TOKEN` for repository writes; only the hourly personal-star refresh needs `STARRED_REPOS_TOKEN`.

## Native GitHub lists

GitHub's native lists can be inspected through GraphQL even though the REST probe `GET /user/starred/lists` returns `404`:

```bash
gh api graphql -f query='query { viewer { lists(first: 100) { nodes { id name slug } } } }'
```

The repository uses these authenticated GraphQL operations:

- `createUserList(input: CreateUserListInput!)` to create public category lists;
- `updateUserListsForItem(input: UpdateUserListsForItemInput!)` to assign a starred repository to list IDs;
- `viewer.lists` and `UserList.items` to verify current membership.

The sync script preserves all existing list memberships and refuses to run if the protected `Hhh` list is missing. It never deletes or edits `Hhh` directly.

Run the deterministic plan first:

```bash
node scripts/sync-github-lists.mjs --dry-run
```

Apply only the verified suggestions after reviewing the JSON plan:

```bash
node scripts/sync-github-lists.mjs --apply
```

The current snapshot contains 497 repositories. The dry run assigns only high-confidence or human-approved suggestions; low-confidence and overlapping evidence remains excluded with a reason instead of being silently forced into a category. Its `assignments` array lists every proposed repository-to-list change with status, confidence, evidence, and alternatives so the plan can be reviewed before writing.

A native list is visible at:

```text
https://github.com/darkrei08/lists/LIST_SLUG
```

## Verification workflow

`quality.yml` runs the tests, regenerates the catalog, validates the classifier, checks README structure, and checks whitespace on pushes to `main`, pull requests, and manual dispatch. After native-list synchronization, rerun the dry run and query `viewer.lists` plus each list's `items` connection to verify names, slugs, and repository counts.

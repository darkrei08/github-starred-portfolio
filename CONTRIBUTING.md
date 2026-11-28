# Contributing

Thanks for improving `github-starred-portfolio`.

## Scope

This repository is a reproducible, evidence-led portfolio generator and GitHub native-list synchronizer. It is not a hosted application. Contributions should preserve deterministic output, explicit human approval and safe GitHub mutations.

## Before changing code

1. Open or update a local ticket under `.scratch/github-starred-portfolio/issues/`.
2. State the user-visible behavior and the verification command.
3. For behavior changes, add or update a focused test first.
4. Keep generated data and credentials out of commits.

## Local checks

```bash
node scripts/generate-catalog.mjs
node scripts/generate-review-backlog.mjs
node scripts/check-readme.mjs
node --test tests/*.test.mjs
bash scripts/init-tooling.sh --check
git diff --check
```

The native-list sync has a read-only default. Use this before any mutation:

```bash
node scripts/sync-github-lists.mjs --dry-run
```

Only run `--apply` after reviewing the JSON plan and confirming the authenticated account and target lists.

## Commit style

Use Conventional Commits, for example:

```text
feat: add a taxonomy signal
fix: preserve unrelated list memberships
docs: document reuse steps
test: cover stale taxonomy removal
```

Keep tests and documentation with the behavior they describe.

## Boundaries

- `data/starred-repositories.json` is generated; refresh it through `scripts/update-starred.sh`.
- `data/list-definitions.json` is the canonical taxonomy.
- `data/list-membership.json` and `data/curation-overrides.json` contain approved human decisions.
- Never commit tokens, App Passwords, dotenv files, `.gga`, CodeGraph or Engram runtime data.
- Do not add a local UI or GitHub Pages workflow.

## License

By contributing, you agree that your contribution is licensed under the repository's [MIT License](LICENSE).

# Changelog

## [0.2.2] - 2026-11-30

### Fixed

- Hardened native-list reconciliation for empty memberships, repository identity mismatches, pagination, and unstar transitions.
- Added structured apply-failure context without masking the original exit status.
- Made refresh commits target the checked-out branch instead of always pushing to `main`.
- Added an account preflight so refresh stops before data access when `STARRED_REPOS_TOKEN` is missing, invalid, or authenticated as the wrong account.

### Documentation and verification

- Documented account-token permissions and why repository-scoped `GITHUB_TOKEN` cannot replace `STARRED_REPOS_TOKEN`.
- Added workflow contract assertions and verified 29 tests, README/tooling checks, YAML parsing, token-output auditing, and a live `main` refresh.

[0.2.2]: https://github.com/darkrei08/github-starred-portfolio/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/darkrei08/github-starred-portfolio/releases/tag/v0.2.1

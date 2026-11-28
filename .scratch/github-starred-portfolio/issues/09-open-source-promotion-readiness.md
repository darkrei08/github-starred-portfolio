# Complete open-source promotion readiness

Type: task
Status: resolved

## Question

What is required to make `github-starred-portfolio` reproducible for other developers and ready for an open-source promotion?

## Answer

Adopt MIT because the project is a local Node.js/Bash tool with no hosted network service. Add `LICENSE`, `CONTRIBUTING.md`, a reuse guide and a share kit. Set a discoverable GitHub description and topics, enable Discussions, and publish an annotated `v0.1.0` tag with a GitHub release. Keep generated snapshots and credentials out of the release artifact. Describe the project as a public repository, not as a hosted application.

## Acceptance criteria

1. `LICENSE` contains the full MIT text and README links to it.
2. A developer can fork the repository, provide `STARRED_REPOS_TOKEN`, run the local checks and dry-run, then optionally apply list changes.
3. GitHub metadata exposes a clear description and searchable topics.
4. Discussions are enabled.
5. `v0.1.0` exists as an annotated tag and GitHub release.
6. Published social text contains only verified facts and no credentials or private repository names.
7. Verification covers git sync, repository metadata, release state and published links.

## Comments

Operator selected MIT after asking whether AGPL was appropriate. AGPL was not recommended because this repository is not a network-facing service.

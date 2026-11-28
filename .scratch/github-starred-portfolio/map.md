# Portfolio synchronization automation route

## Destination

Reach a verified, reproducible operating model for detecting starred-repository additions and removals for `darkrei08`, regenerating the catalog, selecting the correct taxonomy list, synchronizing native lists including `Personal`, and proving to the operator that each add/remove completed successfully. The automation owner, source of truth, triggers, permissions, removal semantics, and notification/read-back contract must be decided before implementation.

## Notes

This is a Wayfinder map, not an implementation queue. The effort covers `github-starred-portfolio` only; other repositories remain inventory context and are out of scope for implementation in this map.

Consult: Engineering Excellence, Wayfinder, grilling, domain-modeling, issue-ops/local Markdown tracker, and platform testing when OS-specific behavior is selected.

Current evidence:

- In this map, `github actin` is interpreted as a GitHub Action or Actions step, while `githb work` is interpreted as a GitHub Actions workflow. They are related but not interchangeable: the workflow owns triggers and sequencing; Actions provide reusable steps.
- `.github/workflows/refresh-starred.yml` runs hourly or manually, uses `STARRED_REPOS_TOKEN`, refreshes the snapshot/catalog, plans native-list reconciliation, applies only in `apply` mode, writes GitHub summaries, and commits only snapshot/catalog changes. Gmail notification parameters are specified in ticket 08.
- `scripts/update-starred.sh` replaces the local starred snapshot; `scripts/sync-github-lists.mjs` performs authenticated GraphQL list synchronization, preserves existing memberships, verifies mutation read-back, and exposes dry-run evidence before `--apply`. The temporary test list was deleted after explicit authorization.
- The public `Personal` list is driven by `data/personal-manifest.json` with 25 canonical GitHub origins; repositories without a GitHub origin are excluded from the manifest.
- No n8n workflow or n8n credential/configuration is present in this repository.
- The classifier can assign several native lists per repository when independent signals qualify. `docs/curation-backlog.md` and `docs/classification-evidence.md` are generated review/evidence artifacts.
- `Messaging and communication` is a canonical taxonomy list for WhatsApp/Telegram clients, multi-device bridges, and messaging gateways. `lucasapolinarioo/zapfast-plus` is corrected there because its description mentions privacy but its primary purpose is a fork of a messaging client.
- Native GitHub list names stay ASCII and stable; emoji are not used in `name` or `description` because GitHub does not document rendering or slug effects. Slugs are read-only server outputs.
- Gmail notification is deferred; ticket 08 defines the future SMTP parameter contract and is blocked on the operator's activation decision.
- Baseline verification is catalog generation, `npm test` 16/16, README checks, Node syntax checks, tooling checks, YAML parsing, sync dry-run, and `git diff --check`.

## Decisions so far

- [Native lists for starred repositories](issues/01-custom-starred-lists.md): the local UI experiment was retired; the deterministic classifier, generated catalog, and authenticated GraphQL synchronization are the active organization layer.
- [Compare GitHub Actions and n8n for portfolio synchronization](issues/02-compare-automation-platforms.md): GitHub Actions is the primary automation boundary; n8n and hybrid ownership are out until a separate operational need is decided.
- [Choose the Personal list source of truth](issues/03-personal-list-source-of-truth.md): use a committed manifest with canonical `owner/name` origins; include token-visible private repositories, exclude repositories without a GitHub origin with a report, and remove entries from the native lists governed by the policy when they leave the manifest.
- [Verify starred delta detection and native-list removal semantics](issues/05-starred-delta-and-list-removal-semantics.md): diff complete authenticated `/user/starred` snapshots and remove only managed list IDs while preserving the remaining memberships and verifying the result.
- [Define starred repository lifecycle and classification policy](issues/06-starred-repository-lifecycle.md): apply all deterministic classifications, report ambiguous cases for manual review, remove taxonomy memberships on unstar while leaving `Personal` manifest-governed, and preserve historical records for deleted repositories.
- [Define the automation mutation and failure contract](issues/04-automation-mutation-contract.md): run the controlled snapshot/catalog/taxonomy/`Personal` pipeline on hourly or manual triggers with explicit modes, a full apply gate, bounded idempotent retries, and protected rollback for current-run changes.
- [Define operator verification and notification contract](issues/07-operator-verification-and-notification.md): prove each run through GitHub summary/check plus mandatory email, require complete read-back and idempotency evidence, and classify notification urgency without changing execution precedence.

## Promotion readiness

- MIT license, reuse guide, contribution rules and share kit are published in the repository root and `docs/`.
- GitHub metadata and `v0.1.0` release track the public, reproducible entry point.
- Ticket 09 records the open-source promotion decision and acceptance criteria.

## Open implementation tickets

- [Implement Gmail SMTP notification parameters](issues/08-gmail-notification-parameters.md): configure the six repository secrets, Gmail App Password handling, preflight, summary body, and failure behavior without exposing credentials. Activation is deferred by the operator.

## Not yet specified

- The polling latency target and manual recovery procedure for the snapshot-diff detector.

## Out of scope

- Reintroducing the removed local web application.
- Changing or deleting starred repositories, starring/un-starring actions, or modifying other repositories in `/root/git/personale`.
- Writing n8n or GitHub automation code before the decision tickets resolve the source, platform, and mutation contract.

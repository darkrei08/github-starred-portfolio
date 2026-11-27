# 01: Manage custom lists for starred repositories

**What to build:** A local portfolio browser where a user can organize starred repositories into named lists with category, type, and macro-topic metadata, while preserving the underlying starred inventory.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Create, edit, and delete lists without deleting starred repositories.
- [x] Assign and unassign starred repositories to lists.
- [x] Browse all repositories and repositories in a selected list.
- [x] Preserve the no-list view and handle empty, malformed, and stale data.
- [x] Verify the behavior through deterministic tests.

## Answer

Implemented the optional local curation browser under `app/`, with normalized browser-local list state and repository membership that is independent from the generated starred snapshot. The profile-facing deliverable remains Markdown under `README.md`, `profile/README.md`, and `scaffold/`.

Verification: `node --test tests/*.test.mjs` passed 3/3; README/link/Mermaid checks passed; no-list and malformed/stale persistence cases are covered by the model tests.

## Comments

- 2026-11-27: Started from the user's screenshot-led implementation request. The repository is being implemented locally without a remote issue tracker.
- 2026-11-27: Resolved after the local list model and tests passed. The browser surface is optional local tooling, not a separate public website.

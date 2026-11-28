# Verify starred delta detection and native-list removal semantics

Type: research
Status: resolved

## Question

Using authoritative GitHub documentation and the repository's current API usage, determine how the automation can reliably detect both a newly starred and an unstarred repository for `darkrei08`, and how native GitHub list membership can be removed without deleting repository records or unrelated list memberships. Establish the available events or polling boundaries, the identifiers needed for add/remove mutations, list-membership read-back behavior, rate-limit and permission constraints, and any cases that require reconciliation rather than an event-driven update. Do not write automation code or resolve downstream policy decisions.

## Answer

- Use a complete authenticated `GET /user/starred` snapshot as the account-wide source of truth and diff it against the last successful snapshot to detect both stars and unstars.
- Events are incomplete for arbitrary user stars: user events are delayed and limited, and account-level webhooks are unavailable. Repository, organization, or App webhooks cannot observe all of `darkrei08`'s stars.
- For native-list removal, read current GraphQL list IDs, remove only the managed target ID, send every remaining ID including protected and unrelated memberships, verify the mutation response, and perform final read-back when retries or concurrent edits are possible.
- `itemId` and `listIds` are GraphQL node IDs. Star polling needs `User -> Starring: read`; repository `contents: write` does not grant native-list mutation. Mutations should be sequential and rate-limit aware.
- Reconciliation is required after first run, missed or partial runs, permission changes, concurrent manual edits, and repository renames or transfers. Exact token permission and empty-list behavior still require harmless live-account validation.

## Comments

- This research informs `Define the automation mutation and failure contract` and `Define starred repository lifecycle semantics`.
- Research handoff: `result:research-starred-deltas#1`. No live mutation was attempted.
- Research handoff completed (result ref: `result:research-starred-deltas#1`): use a complete authenticated `GET /user/starred` snapshot as the account-wide source of truth and diff it against the last successful snapshot. Events are incomplete for this use case: `WatchEvent` documents starts but not unstars, user events are delayed and limited, and account-level webhooks are unavailable; repository/org/App webhooks do not cover arbitrary user stars.
- The current workflow already compares sorted `full_name` sets after the paginated snapshot refresh, so it can detect both additions and removals, but it does not yet synchronize native lists.
- Safe list removal requires reading current list IDs, removing only the managed target ID, sending all remaining IDs (including protected/unrelated memberships), checking the mutation response, and doing a final read-back when retries or concurrent edits are possible. `itemId` and `listIds` are GraphQL node IDs; names are not mutation identifiers.
- `updateUserListsForItem` has no separate documented remove operation. Exact token permission for native-list mutation and empty-list behavior require a harmless live-account validation. Star polling needs `User -> Starring: read`; repository `contents: write` does not grant list mutation. GraphQL mutations should be sequential, rate-limit aware, and bounded with retry-after/reset handling.
- Reconciliation remains necessary after first run, missed/partial runs, permission changes, concurrent manual edits, and repository renames/transfers. No live mutation was attempted and this ticket remains open pending the downstream policy decisions.

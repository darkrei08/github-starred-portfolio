# Define operator verification and notification contract

Type: grilling
Status: resolved

## Question

Define how `darkrei08` can confirm in GitHub that an automation run executed correctly for both additions and removals: required preconditions, mutation counts, per-repository outcomes, post-write read-back, idempotency evidence, partial-failure reporting, retry and manual-recovery instructions, and the durable audit trail. Decide whether proof appears in workflow summaries, checks, issues, comments, email or another channel, and which failures must block success. Clarify the original wording «Ome faccionionitebte eprirotario dingithub»: determine whether it asks how the GitHub operator is notified, how a run is prioritised, or both, without assuming an answer.

## Answer

- The primary proof is a detailed `GITHUB_STEP_SUMMARY` plus the workflow job/check status. The summary must include preflight results, added and removed stars, mutation counts, per-repository outcomes, read-back results, excluded or ambiguous repositories, and the final mode.
- A run is successful only when preflight passes, expected counts are coherent, every repository outcome is known, native-list read-back matches the desired state, and a repeated reconciliation would be idempotent. Any mismatch, unverified repository, or failed read-back makes the job fail.
- Partial failures produce a failed job, a persistent summary of successful and failed operations, and manual `workflow_dispatch` recovery instructions. The rerun must reconcile the desired state rather than assume the previous run was atomic.
- Email notification is mandatory in addition to the GitHub summary/check. Delivery must distinguish success, warning, and critical failure; an unavailable mandatory notification must not be silently treated as a successful run.
- The original wording «come faccio a essere prioritario di GitHub» is interpreted as notification priority, not execution precedence. Informational results cover successful runs, warnings cover ambiguous or excluded repositories, and critical notifications cover mutation, read-back, rollback, or notification-delivery failures.
- No automatic issue is created for each run; the workflow summary, check, email, and rerun instructions form the audit trail.

## Comments

- Resolved through the Wayfinder grilling session. This ticket defines observable success and failure, not the implementation of the email provider.

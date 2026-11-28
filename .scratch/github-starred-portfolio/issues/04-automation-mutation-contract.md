# Define the automation mutation and failure contract

Type: grilling
Status: resolved

## Question

What exact operations may an automated run perform, and under which approval and failure rules? Decide whether a run may refresh the starred snapshot, regenerate the catalog, update taxonomy lists, update `Personal`, or only emit a dry-run; define required token scopes, list-membership preservation, idempotency, partial-write handling, retries, notifications, and the acceptance checks that must pass before delivery.

## Answer

- The workflow may run the complete controlled pipeline: refresh the starred snapshot, regenerate the catalog, apply deterministic taxonomy memberships, and synchronize `Personal` from the committed manifest. It must never star or unstar repositories or modify repository content outside the intended workflow outputs.
- Triggers are the existing hourly schedule and `workflow_dispatch`. Runs use single-run concurrency and explicit `dry-run` or `apply` modes; manual dispatch supports recovery and inspection.
- The selected credential boundary is one extended token/secret for star reads, native-list GraphQL mutations, and repository writes. It must have the required starring read permission, native-list mutation capability, and repository contents write access; the exact supported permission combination requires live validation before implementation.
- Apply requires the complete gate: dry-run, credential/list preflight, applicable tests and regression checks, and no blocking plan errors. Otherwise the run remains dry-run.
- Mutations are idempotent, sequential, and rate-limit aware with bounded retries. After an unrecoverable error, the run stops and reports the successful and failed operations.
- The selected rollback is protected: restore only membership changes made by the current run; if read-back detects a concurrent manual change or cannot identify a safe rollback target, do not overwrite it and report a conflict. Never restore all repositories to a stale global snapshot.
- The exact notification and operator evidence channel remains the responsibility of `Define operator verification and notification contract`.

## Comments

- Resolved through the Wayfinder grilling session. The extended-token choice is recorded as a user decision and remains subject to harmless live permission validation.
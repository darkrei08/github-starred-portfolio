# Implement Gmail SMTP notification parameters

Type: task
Status: ready-for-agent
Blocked by: operator decision on activation timing

## Question

How should the repository configure the parameters required to send the mandatory automation email through Gmail, without committing credentials or allowing a missing notification configuration to appear successful?

## Context

The operator-verification contract requires email in addition to the GitHub Step Summary and workflow check. The selected provider is Gmail SMTP. The workflow is `.github/workflows/refresh-starred.yml`; the notification body is built by `scripts/build-reconciliation-email.mjs`. No Gmail credentials are currently present in the repository's GitHub secrets.

## Implementation specification

- A future workflow revision may use Gmail SMTPS with `SMTP_HOST=smtp.gmail.com` and `SMTP_PORT=465`.
- Set the mail action's `secure` parameter to `true`.
- Read all credential and recipient values from repository secrets. Required names are `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `NOTIFICATION_FROM`, and `NOTIFICATION_TO`.
- `SMTP_PASSWORD` must be a Gmail App Password, never the normal account password. The sender should be the authenticated Gmail account or an address permitted by that account.
- Validate all six values before the starred snapshot or native-list mutation starts. A missing value must fail the job and must not allow a successful automation result.
- Build the body from the plan and apply JSON outputs. Include workflow status, mode, run URL, snapshot and assignment counts, excluded/review count, Personal manifest count, changed and verified membership counts, verified repository origins, and missing repository origins.
- Send the email with `if: always()` so a failed reconciliation is reported. If email delivery fails, the workflow remains failed; no success state may hide a notification failure.
- Keep the existing `dry-run`/`apply` guard and the sequential native-list read-back checks unchanged. Do not print or persist secret values in logs, artifacts, committed files, or the email body.

## Acceptance criteria

1. A workflow run fails before any repository or native-list mutation when one of the six required settings is absent.
2. A configured Gmail App Password sends a message through `smtp.gmail.com:465` with the configured recipient and the generated run summary.
3. The message distinguishes successful, warning, and critical outcomes through the workflow status and included counts; missing or unverified repositories are visible.
4. A mutation/read-back failure still produces an attempted email and leaves the workflow failed.
5. No secret value appears in source, generated body, workflow summary, or test output.
6. Tests cover body generation with a successful result and with no apply result after an earlier failure.
7. Verify with:

   ```bash
   node --test tests/*.test.mjs
   node scripts/check-readme.mjs
   bash scripts/init-tooling.sh --check
   git diff --check
   ```

## Evidence

- `.github/workflows/refresh-starred.yml`
- `scripts/build-reconciliation-email.mjs`
- `scripts/sync-github-lists.mjs`
- `tests/reconciliation-email.test.mjs`
- `docs/publishing.md`
- `.scratch/github-starred-portfolio/issues/07-operator-verification-and-notification.md`

## Comments

- Gmail delivery is intentionally deferred and is not wired into the active production workflow. The body builder should be implemented with the workflow steps when the operator activates this ticket. Actual Gmail delivery requires the operator to create an App Password, save the six repository secrets, and add the guarded workflow steps; those values are intentionally not part of this ticket.

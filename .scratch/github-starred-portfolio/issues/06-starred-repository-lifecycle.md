# Define starred repository lifecycle and classification policy

Type: grilling
Status: resolved
Blocked by: 05

## Question

For each starred repository lifecycle transition, decide the policy: a new star, an already-known star whose metadata changed, an unstar, a repository that cannot be classified, and a repository that belongs to multiple taxonomy lists. Decide whether the automation selects and applies the correct list automatically, requests review, or leaves the current membership unchanged; whether unstar removes membership from taxonomy lists and/or `Personal`; how unrelated memberships are preserved; and how duplicate origins, renamed repositories, deleted repositories, private repositories, and repositories without a GitHub origin are handled. The decision must distinguish repository records from list membership and must not silently discard human-approved memberships.

## Answer

- For a new star, apply every deterministic taxonomy classification automatically. If classification is ambiguous, do not mutate list membership; produce a suggested classification in the Action report and, when configured, send it by email for manual review.
- For an unstar, remove the repository only from managed taxonomy memberships. `Personal` remains governed by its committed manifest and is removed only when the origin is also removed from that manifest. Existing unrelated memberships remain preserved.
- Multiple valid deterministic classifications produce membership in every matching taxonomy list. Existing unrelated memberships are preserved during additions and targeted removals.
- Rename and duplicate cases are normalized automatically using the stable GitHub identity when available and the canonical `owner/name` origin for the resulting record. A deleted or unreachable repository keeps its local historical record, has managed taxonomy memberships removed, and is reported; local data is not deleted.
- Token-visible private repositories remain eligible under the decision in `Choose the Personal list source of truth`; repositories without a GitHub origin remain excluded and reported.

## Comments

- Resolved through the Wayfinder grilling session after the `Personal` source-of-truth and starred-delta research decisions.

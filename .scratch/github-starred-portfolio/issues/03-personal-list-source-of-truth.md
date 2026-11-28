# Choose the Personal list source of truth

Type: grilling
Status: resolved

## Question

What is the canonical input for the public `Personal` native list: a committed repository manifest, the host-local `/root/git/personale` inventory, or explicit manual membership? Decide how duplicate origins, repositories without a GitHub origin, private repositories, new local clones, and removals are handled without exposing local paths or silently deleting memberships.

## Answer

- The public `Personal` list is driven by a committed repository manifest. The host-local `/root/git/personale` inventory is not the canonical runtime input.
- New managed memberships come only from canonical GitHub origins present in that manifest and are deduplicated by `owner/name`. Local repositories without a GitHub origin are excluded and must be reported rather than represented with local identifiers.
- When a repository leaves the source of truth, automation may remove it from the native lists governed by this policy, including `Personal` and taxonomy lists. The temporary test list is no longer an exception; the remaining mutation scope is defined by ticket `Define the automation mutation and failure contract`.
- Private repositories visible to the authenticated token are included by this policy. The user explicitly confirmed the consequence that a public `Personal` list may expose private repository names or metadata; the implementation must make that exposure visible in its contract and verification evidence.
- The exact manifest path/schema, managed-list marker, and handling of repository renames remain implementation-contract details for ticket `Define the automation mutation and failure contract`.

## Comments

- Resolved through the Wayfinder grilling session. The private-repository choice was explicitly reconfirmed because `Personal` is public.
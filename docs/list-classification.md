# Starred repository list classification

The repository has two different list layers:

1. **Canonical taxonomy** in `data/list-definitions.json`: stable list identities, purposes, principles, required evidence, exclusion signals, and deterministic keywords.
2. **User membership** in `data/list-membership.json` or browser-local storage: accepted assignments. This starts empty so no repository is assigned without review.

The existing browser interface still allows personal lists to be created and edited. Canonical definitions are suggestions and vocabulary, not a forced replacement for user-created lists.

## Principles

### 1. Classify primary purpose

A repository belongs to the list that explains why someone would use it. A framework used by an AI project belongs to frameworks unless the repository itself provides an agent.

### 2. Require observable evidence

A name, description, topic, README section, package entry point, command, or documented workflow must support the assignment. A star is a discovery signal, never evidence of category membership.

### 3. Separate dimensions

- **List**: the practical purpose, such as AI agents or data and research.
- **Macro topic**: the broad subject area used for navigation.
- **Type**: the delivery shape, such as CLI, library, service, application, or collection.

Do not collapse these into one label.

### 4. Prefer one primary list and preserve ambiguity

The classifier returns one strongest suggestion plus alternatives. If evidence is weak or two lists are close, it returns `needs_review` instead of making a confident claim.

### 5. Human approval wins

An entry in `data/list-membership.json` is accepted membership. It outranks heuristics and is never silently replaced. A future UI can write that file only through an explicit review flow; the current browser app keeps its localStorage behavior for compatibility.

### 6. Keep the source snapshot immutable

Classification never edits `data/starred-repositories.json`. Generated catalog output remains reproducible, and list deletion never removes a starred repository.

## Verifiable requirements

An assignment can be accepted only when all of these are true:

- The target repository exists in the current starred snapshot.
- The proposed list exists in `data/list-definitions.json` or was explicitly created by the user.
- At least one configured signal matches a repository field, or a human has supplied an override.
- The repository README or documented entry point confirms the primary purpose.
- The assignment does not contradict an exclusion signal.
- The reviewer records either `approved` membership or `needs_review` with a reason.
- The repository record and starred count remain unchanged.

Run a deterministic suggestion:

```bash
node scripts/classify-repository.mjs darkrei08/pi-data-search
```

Review every repository in the snapshot:

```bash
node scripts/classify-repository.mjs --all > /tmp/starred-classifications.json
```

The command is read-only. It never writes membership or calls an LLM.

## TODOs

- TODO: create or confirm the public `darkrei08/darkrei08` profile repository before publishing `profile/README.md`.
- TODO: decide whether accepted memberships should be exported from browser localStorage into `data/list-membership.json`.
- TODO: add README fetching as an optional, bounded enrichment step before accepting low-confidence suggestions.
- TODO: verify whether GitHub's current mobile list UI exposes a supported public API; the authenticated `user/starred/lists` probe was unavailable in this session.

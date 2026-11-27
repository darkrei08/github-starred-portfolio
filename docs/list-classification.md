# Starred repository list classification

The repository has two list layers:

1. **Canonical taxonomy** in `data/list-definitions.json`: stable native-list identities, purposes, principles, required evidence, audiences, functions, and deterministic keywords.
2. **Native GitHub membership**: the authenticated list assignments written by `scripts/sync-github-lists.mjs`. `data/list-membership.json` remains the local human-approval layer for overrides and does not replace GitHub's native lists.

There is no local web interface. GitHub's native lists are the user-facing organization layer.

## Taxonomy basis

The categories combine the snapshot's real repository metadata with the documented references in [taxonomy-sources.md](taxonomy-sources.md): GitHub topics, PyPI's separation of topic and intended audience classifiers, and CNCF's infrastructure-function taxonomy.

The classifier emits four explicit dimensions:

- **Arguments**: repository topics and matched evidence keywords.
- **Function**: the primary job, such as `agent-orchestration` or `platform-operations`.
- **Purpose**: the plain-language reason someone would use the repository.
- **Audience**: the people expected to use or maintain it.

## Principles

### 1. Classify primary purpose

A repository belongs to the list that explains why someone would use it. A framework used by an AI project belongs to frameworks unless the repository itself provides an agent.

### 2. Require observable evidence

A name, description, topic, README section, package entry point, command, or documented workflow must support the assignment. A star is a discovery signal, never evidence of category membership.

### 3. Prefer one primary list and preserve ambiguity

The classifier returns one strongest suggestion plus alternatives. If evidence is weak or two lists are close, it returns `needs_review` and leaves the repository out of native-list writes instead of making a confident claim.

### 4. Human approval wins

An entry in `data/list-membership.json` or `data/curation-overrides.json` outranks heuristics and is never silently replaced.

### 5. Keep the source snapshot immutable

Classification never edits `data/starred-repositories.json`. Generated catalog output remains reproducible, and list operations never remove a starred repository.

## Verifiable commands

Suggest one repository:

```bash
node scripts/classify-repository.mjs darkrei08/pi-data-search
```

Run the full read-only dry run:

```bash
node scripts/classify-repository.mjs --dry-run > /tmp/starred-classifications.json
```

Build the native-list synchronization plan without calling a GitHub mutation:

```bash
node scripts/sync-github-lists.mjs --dry-run > /tmp/native-lists-dry-run.json
```

Apply category lists only after reviewing the dry-run output:

```bash
node scripts/sync-github-lists.mjs --apply
```

The scripts handle missing descriptions, missing topics, and mixed-language metadata without throwing. They only use snapshot metadata; they do not invent README facts.

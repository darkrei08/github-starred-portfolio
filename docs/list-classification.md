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

### 3. Use one primary list and allow independent secondary lists

The classifier returns one primary list for navigation plus every list with independent evidence within two points of the strongest score. A repository can therefore behave like an annotated item with several native-list memberships. If no list reaches the evidence threshold, it returns `needs_review` and leaves the repository out of native-list writes instead of making a confident claim. `docs/curation-backlog.md` is the generated review queue.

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

Regenerate the review backlog and the deterministic evidence report:

```bash
node scripts/generate-review-backlog.mjs
```

Apply category lists only after reviewing the dry-run output:

```bash
node scripts/sync-github-lists.mjs --apply
```

The scripts handle missing descriptions, missing topics, and mixed-language metadata without throwing. They only use snapshot metadata; they do not invent README facts.

## Overlap evidence

Each dry-run assignment contains `list_ids`, `list_names`, and `list_evidence`. `list_evidence` records the matched keyword, its configured weight, and the metadata field that produced the match. `docs/curation-backlog.md` records every multi-list assignment with its scores and signals, plus every excluded repository with its closest candidates. Review that file before changing a definition or adding a curation override.

## Native list order

Each definition has an explicit `order` field. The number is documentation metadata and does not rename native GitHub lists or change their server-generated slugs. `docs/classification-evidence.md` publishes the ordered list table, so navigation can follow AI agents, skills, messaging, applications, mobile/desktop, foundations, data, infrastructure, security, then reference curation.

## Native list naming and emoji

GitHub documents a required list `name`, an optional `description`, and UI editing of both. GraphQL exposes them as strings, but `slug` is a server-returned field: create and update inputs do not accept it, and GitHub does not document its slugification algorithm or guarantee redirects after a rename. Native Unicode emoji may appear in list names in community observations, while `:shortcode:` rendering is unreliable; that behavior is not an official GitHub contract.

This repository therefore keeps native list names ASCII and stable, and does not put emoji into `name` or `description`. Slugs are treated as read-only outputs: public URLs are derived from observed slugs, never computed from names. Emoji, if useful, belong only in generated Markdown where the repository controls rendering and accessibility.

Multi-list membership follows the established multi-label model: labels are nonexclusive and an item may have zero, one, or several of them. Strong GitHub topics are more specific evidence than incidental prose; common words such as `data`, `app`, `server`, `list`, `package`, and `cli` need corroboration before they justify a list. This repository keeps the simpler deterministic weighted-signal implementation, records every matched signal, and uses `docs/curation-backlog.md` as the human review gate instead of claiming statistical IDF weighting.

Sources: [GitHub lists](https://docs.github.com/en/get-started/exploring-projects-on-github/saving-repositories-with-stars), [UserList](https://docs.github.com/en/graphql/reference/objects#userlist), [CreateUserListInput](https://docs.github.com/en/graphql/reference/input-objects#createuserlistinput), [UpdateUserListInput](https://docs.github.com/en/graphql/reference/input-objects#updateuserlistinput), [community observation](https://github.com/orgs/community/discussions/204373), [GitHub topics](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics), [scikit-learn multi-label classification](https://scikit-learn.org/stable/modules/multiclass.html#multilabel-classification), [PyPI classifiers](https://packaging.python.org/en/latest/guides/writing-pyproject-toml/#classifiers), [CNCF Landscape guide](https://landscapeapp.cncf.io/cncf/guide).

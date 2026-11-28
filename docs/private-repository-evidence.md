# Private repository classification evidence

This report records an aggregate, read-only classification of the private repositories visible to the authenticated `darkrei08` GitHub account. It does not publish private repository names, descriptions, or identifiers.

Command used on 2026-11-28:

```bash
gh api 'user/repos?visibility=private&per_page=100' --paginate \
  --jq 'map({full_name, description, language, topics: (.topics // []), fork, private, updated_at})'
```

The resulting metadata was classified in memory with `classifyRepository`, `safeDefinitions`, and `safeMembership` from the committed taxonomy. No GitHub mutation was performed and no private metadata was written to the repository.

Aggregate result:

- Private repositories visible to the token: 13.
- Assigned to at least one list: 4.
- Needs review: 9.
- Assigned to multiple lists: 0.
- Assignments: `data-and-research` 1, `infrastructure-and-operations` 1, `skills-and-workflows` 2.

The nine repositories left in review lacked sufficient name, description, topic, or language evidence for the configured signals. Their names are intentionally omitted from this public repository. A private local review can repeat the command and feed the result through the same classifier when the operator wants to promote any of them into `data/curation-overrides.json` or into a canonical list definition.

The public `Personal` list remains governed only by `data/personal-manifest.json`. Private repository assignments are evidence for curation, not an automatic mutation of native GitHub lists.

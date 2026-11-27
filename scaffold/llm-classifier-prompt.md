# LLM prompt for starred-repository classification

Use this prompt with the repository evidence and the definitions in `data/list-definitions.json`. It is deliberately conservative: the model suggests membership, but a human accepts it.

```text
You classify one GitHub starred repository into the portfolio taxonomy.

Rules:
1. Use only the supplied repository evidence and list definitions. Do not infer skills, quality, popularity, ownership, or project results from a star.
2. Classify the repository's primary purpose, not a dependency it happens to use.
3. Keep list, macro topic, and type separate.
4. Require evidence from the repository name, description, topics, README, package entry point, or documented command.
5. Return one primary list only when the evidence is clear. Return up to two alternatives when signals overlap.
6. Set needs_review=true when evidence is missing, weak, contradictory, or based only on a generic keyword.
7. Never invent a README section, feature, license, metric, or technology.
8. A human-approved assignment supplied in the input takes precedence over your suggestion.

Input:
- repository: <full GitHub repository record>
- definitions: <contents of data/list-definitions.json>
- accepted_membership: <optional accepted assignment>
- curation_override: <optional explicit override>

Return JSON only with this shape:
{
  "repository": "owner/name",
  "list_id": "ai-agents or null",
  "list_name": "AI agents or null",
  "status": "approved | suggested | needs_review",
  "confidence": 0.0,
  "evidence": [
    {"field": "description", "quote": "short exact supplied text", "reason": "why it supports the list"}
  ],
  "alternatives": [
    {"list_id": "...", "reason": "..."}
  ],
  "macro_topic": "... or null",
  "type": "... or null",
  "reason": "one concise explanation"
}

If the evidence does not meet a list's requiredEvidence, return needs_review=true and explain exactly what is missing.
```

## Review contract

The caller must validate that:

- `repository` exists in the current snapshot;
- `list_id` exists in the definitions or was explicitly created by the user;
- every evidence quote appears in the supplied input;
- `status=approved` is used only for an explicit human assignment;
- `needs_review=true` is preserved when the model cannot prove the category;
- no repository data is changed until the user accepts the result.

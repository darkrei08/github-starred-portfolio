# GitHub Starred Portfolio

## Purpose

This repository presents and organizes the `darkrei08` GitHub starred-repository inventory. It contains a reproducible catalog generator, a deterministic classifier, native GitHub list synchronization, and local workflow configuration for planning and tickets. It has no local web interface and no GitHub Pages delivery.

## Agent skills

### Issue tracker

Issues and specifications use local Markdown under `.scratch/`; see `docs/agents/issue-tracker.md`.

### Triage labels

Use the canonical labels `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`; see `docs/agents/triage-labels.md`.

### Domain docs

This is a single-context repository; read `GLOSSARY.md` when present and relevant ADRs under `docs/adr/`; see `docs/agents/domain.md`.

## Working rules

- Keep technical artifacts in English.
- Never copy, print, commit, or infer secrets from dotenv files.
- `.gga` is a machine-local symlink to the shared Guardian Angel profile and must remain ignored.
- Treat `data/starred-repositories.json` as a generated snapshot. Refresh it only through `scripts/update-starred.sh` with authenticated `gh` access.
- Keep list metadata separate from starred-repository records. Deleting a native list must never delete a repository record.
- Treat `data/list-definitions.json` as the canonical taxonomy and `data/list-membership.json` as human-approved local evidence.
- The native-list sync script must preserve existing list memberships and must not delete lists outside an explicitly authorized operation.
- Do not add a local UI or GitHub Pages workflow; native GitHub lists are the user-facing organization layer.
- Run the catalog generator and tests after behavior changes.

## Checks

```bash
node scripts/generate-catalog.mjs
node scripts/classify-repository.mjs --dry-run > /tmp/starred-classifications.json
node scripts/sync-github-lists.mjs --dry-run > /tmp/native-lists-dry-run.json
node scripts/check-readme.mjs
node --test tests/*.test.mjs
bash scripts/init-tooling.sh --check
```

## Workflow references

- `docs/agents/skill-workflows.md` describes Wayfinder, Matt Pocock-style local tickets, and the related skills.
- `docs/TOOLING.md` describes GGA, CodeGraph, and Engram setup without credentials.

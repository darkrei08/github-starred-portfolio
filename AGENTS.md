# GitHub Starred Portfolio

## Purpose

This repository presents and organizes the `darkrei08` GitHub starred-repository inventory. It contains a dependency-free browser app, a reproducible catalog generator, and local workflow configuration for planning and tickets.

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
- Keep list metadata separate from starred-repository records. Deleting a list must never delete a repository record.
- Prefer browser-native APIs and the existing zero-dependency approach. Do not add a dependency for presentation-only behavior.
- Run the catalog generator and tests after behavior changes.

## Checks

```bash
node scripts/generate-catalog.mjs
node scripts/classify-repository.mjs --all > /tmp/starred-classifications.json
node scripts/check-readme.mjs
node --test tests/*.test.mjs
bash scripts/init-tooling.sh --check
```

For a local UI smoke test:

```bash
python3 -m http.server 4173 -d .
```

Open `http://127.0.0.1:4173/app/` and verify the list flows through the public UI.

## Workflow references

- `docs/agents/skill-workflows.md` describes Wayfinder, Matt Pocock-style local tickets, and the related skills.
- `docs/TOOLING.md` describes GGA, CodeGraph, and Engram setup without credentials.

# GitHub Starred Portfolio

An evidence-led GitHub Actions toolkit that turns a starred-repository list into a reproducible Markdown catalog and synchronizes native GitHub lists with deterministic, human-reviewable classification.

| Signal | Value |
| --- | --- |
| Runtime | Node.js 22+, GitHub Actions |
| Source snapshot | `data/starred-repositories.json` |
| Generated catalog | `docs/starred-catalog.md` |
| Classification | evidence + human overrides |
| Distribution | native GitHub lists |
| License | MIT, release `v0.2.2` |

## Architecture

![github-starred-portfolio architecture: GitHub account stars through the refresh pipeline to the snapshot, classifier with human overrides, generated catalog, and native GitHub lists](docs/archify/github-starred-portfolio.svg)

The refresh is reproducible locally and hourly in GitHub Actions; classification is evidence + human overrides, and `--apply` only runs after the JSON plan is reviewed.

## Quick path

Refresh requires an authenticated GitHub user/account token. The published repository runs the same refresh hourly through [refresh-starred.yml](.github/workflows/refresh-starred.yml) when `STARRED_REPOS_TOKEN` is configured. `GITHUB_TOKEN` cannot replace it because the workflow reads the account owner's stars and native lists.

```bash
bash scripts/update-starred.sh
node scripts/generate-catalog.mjs
node scripts/sync-github-lists.mjs --dry-run
```

Use `--apply` only after reviewing the JSON plan.

Verify the repository without installing packages:

```bash
node scripts/check-readme.mjs
node --test tests/*.test.mjs
bash scripts/init-tooling.sh --check
```

## Why this exists

The [starred repository catalog](docs/starred-catalog.md) keeps the source snapshot intact while making patterns visible through three explicit dimensions:

- **Macro topic** — the broad area, such as AI and automation or data and research.
- **Function** — the primary job, such as agent orchestration, knowledge curation, or platform operations.
- **Audience** — the people expected to use or maintain the repository.

This is a GitHub README portfolio and maintenance scaffold, not a separate public website. The presentation lives in Markdown and GitHub's native lists; it does not use GitHub Pages.

## What it produces

| Output | What it shows |
| --- | --- |
| [<img src="docs/screenshots/generated-catalog.png" alt="Generated starred-repository catalog with topic navigation and a table of repository, function, audience, language, stars and description" width="420">](docs/starred-catalog.md) | The [generated catalog](docs/starred-catalog.md) groups starred repositories by macro topic and keeps one row per repository with function, audience, language, stars, and description. |
| [<img src="docs/screenshots/native-list-ai-agents.png" alt="AI agents native GitHub list showing public repositories grouped by the project taxonomy" width="420">](https://github.com/stars/darkrei08/lists/ai-agents) | Native GitHub lists make the taxonomy visible where you already browse stars. The [AI agents list](https://github.com/stars/darkrei08/lists/ai-agents) is one of ten public category lists. |
| [<img src="docs/screenshots/refresh-workflow.png" alt="Refresh starred catalog GitHub Actions page showing scheduled and manual workflow runs" width="420">](https://github.com/darkrei08/github-starred-portfolio/actions/workflows/refresh-starred.yml) | [Refresh starred catalog](https://github.com/darkrei08/github-starred-portfolio/actions/workflows/refresh-starred.yml) runs hourly and on manual dispatch, then commits generated outputs and verifies native-list changes. |

Screenshots are dated snapshots of public GitHub surfaces. Counts and run history change as the stars and workflow runs change.

## Start with a route

The numbers below follow the `order` values in [list definitions](data/list-definitions.json). They are README labels only; native list names, slugs, and URLs are unchanged.

| Route | What it surfaces |
| --- | --- |
| [1. AI and automation](docs/starred-catalog.md#ai-and-automation) | Agents, model tooling, MCP, and automation systems |
| [2. Skills and workflows](docs/starred-catalog.md#skills-and-workflows) | Reusable skills, prompts, workflows, and engineering practice |
| [3. Messaging and communication](docs/starred-catalog.md#messaging-and-communication) | Messaging clients, chat platforms, bridges, and gateways |
| [4. Applications and products](docs/starred-catalog.md#applications-and-products) | Complete applications, product surfaces, and utilities |
| [5. Mobile and desktop](docs/starred-catalog.md#mobile-and-desktop) | Device-facing tools and cross-platform work |
| [6. Frameworks and libraries](docs/starred-catalog.md#frameworks-and-libraries) | Frameworks, SDKs, runtimes, and reusable foundations |
| [7. Data and research](docs/starred-catalog.md#data-and-research) | Search, scraping, knowledge, and analysis |
| [8. Infrastructure and operations](docs/starred-catalog.md#infrastructure-and-operations) | Deployment, self-hosting, platforms, and operations |
| [9. Security and privacy](docs/starred-catalog.md#security-and-privacy) | Defensive engineering, identity, and privacy |
| [10. Reference and curation](docs/starred-catalog.md#reference-and-curation) | Lists, learning material, and resource maps |

## How it works

```mermaid
flowchart LR
    stars["Authenticated stars"] --> snapshot["Snapshot<br/>data/starred-repositories.json"]
    snapshot --> classify["Deterministic classification"]
    overrides["Human overrides<br/>data/curation-overrides.json"] --> classify
    classify --> catalog["Generated catalog<br/>docs/starred-catalog.md"]
    classify --> plan["Dry-run JSON plan"]
    plan --> apply["Guarded apply"]
    apply --> readback["Native list read-back"]
```

The classifier provides a consistent first pass; an override is the place for a deliberate correction. The catalog and the reconciliation plan share that classification. The dry-run output is the review boundary, and apply verifies native-list IDs after each mutation. A repository can be assigned to several native lists when independent signals support each list.

## Evidence and review

Inspect one repository with `node scripts/classify-repository.mjs owner/repository`; use `--all` for the complete JSON export. Generate the excluded-repository queue and deterministic per-list evidence report with `node scripts/generate-review-backlog.mjs`:

- [Curation backlog](docs/curation-backlog.md) — repositories that still need review and multi-list assignments.
- [Classification evidence](docs/classification-evidence.md) — per-list scores, signals, and canonical order.
- [Publishing and native-list synchronization](docs/publishing.md) — workflow, plan, apply, and audit trail.

The public workspace list is [Personal](https://github.com/stars/darkrei08/lists/personal), driven by the canonical origins in `data/personal-manifest.json`. For deliberate reading paths, see the [catalog guide](docs/catalog-guide.md), [portfolio organization principles](docs/portfolio-principles.md), and [visual tooling evaluation](docs/visual-tooling.md).

## Reuse and license

Fork the repository, configure `STARRED_REPOS_TOKEN` with a user/account token that can read the owner's stars and manage native lists, adapt the account references in `.github/workflows/refresh-starred.yml`, and edit `data/personal-manifest.json` plus `data/list-definitions.json` for your collection. The workflow verifies the authenticated account before proceeding; `GITHUB_TOKEN` is not a substitute. See [reuse](docs/reuse.md) for the complete sequence and [share kit](docs/share.md) for verified descriptions and platform-specific posts. This project is licensed under the [MIT License](LICENSE).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for review rules, generated-file boundaries, and the required local checks before a pull request.

## Boundaries

- `data/starred-repositories.json` is a generated snapshot; do not hand-edit it.
- `data/curation-overrides.json` is the small, reviewable layer for catalog classification corrections.
- `data/list-definitions.json` defines canonical native-list principles, signals, functions, and audiences; `data/list-membership.json` contains only accepted local assignments and starts empty.
- Native-list synchronization uses authenticated GraphQL mutations and preserves existing list memberships. The public `Personal` list is a separate workspace-repository collection.
- The catalog is descriptive. It does not contain GitHub credentials, tokens, or dotenv contents. Private repository evidence is published only in aggregate in [private repository evidence](docs/private-repository-evidence.md).
- `.gga` is an ignored symlink to the shared local profile; runtime CodeGraph and Engram data are not portfolio content.

## Repository map

- [Starred repository catalog](docs/starred-catalog.md) — every repository, grouped and linked.
- [Catalog guide](docs/catalog-guide.md) — how to choose a route and read a row.
- [Organization principles](docs/portfolio-principles.md) — the information architecture and rationale.
- [List classification](docs/list-classification.md) — principles, dimensions, and acceptance requirements.
- [Taxonomy sources](docs/taxonomy-sources.md) — verified references behind the categories.
- [Local tooling](docs/TOOLING.md) — setup and security boundaries.
- [README style rules](scaffold/README_STYLE.md) — visual hierarchy and accessibility directives.
- [README scaffold](scaffold/README.md) — reusable template for future repositories.
- [Profile README draft](profile/README.md) — evidence-led profile draft to adapt after verifying the target repository.
- [LLM classifier prompt](scaffold/llm-classifier-prompt.md) — conservative, evidence-first reuse contract.
- [Screenshot assets](docs/screenshots) — public GitHub surfaces shown in this README.
- [Online alternatives](docs/online-alternatives.md) — comparable tools, licenses, stacks, and verification dates.

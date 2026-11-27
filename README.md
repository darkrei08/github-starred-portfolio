# GitHub Starred Portfolio

A portfolio map of **497 starred repositories**: a large personal research trail organized into practical routes instead of an undifferentiated bookmark pile.

The durable presentation is the generated [starred repository catalog](docs/starred-catalog.md). It keeps the source snapshot intact while making patterns visible through three layers:

- **Macro topic** — the broad area, such as AI and automation or data and research.
- **Category** — the practical role, such as agent, framework, tool, or collection.
- **Type** — the delivery shape, such as CLI, library, service, or application.

This is a GitHub README portfolio and maintenance scaffold, not a separate public website. The optional local browser under `app/` supports curation work; the profile-facing surfaces are Markdown files.

## Portfolio at a glance

| Signal | Value |
| --- | ---: |
| Starred repositories | 497 |
| Macro topics | 9 |
| Most common language | TypeScript (132 repositories) |
| Classification | Deterministic, with explicit overrides |
| Source of truth | `data/starred-repositories.json` |

## Start with a route

| Route | Repositories | What it surfaces |
| --- | ---: | --- |
| [AI and automation](docs/starred-catalog.md#ai-and-automation) | 147 | Agents, model tooling, MCP, and automation systems |
| [Software and projects](docs/starred-catalog.md#software-and-projects) | 145 | Product-shaped repositories and experiments |
| [Cloud and infrastructure](docs/starred-catalog.md#cloud-and-infrastructure) | 55 | Deployment, self-hosting, platforms, and operations |
| [Mobile and desktop](docs/starred-catalog.md#mobile-and-desktop) | 42 | Device-facing tools and cross-platform work |
| [Web development](docs/starred-catalog.md#web-development) | 41 | Frameworks, frontends, and web tooling |
| [Security and privacy](docs/starred-catalog.md#security-and-privacy) | 19 | Defensive engineering, identity, and privacy |
| [Developer experience](docs/starred-catalog.md#developer-experience) | 17 | Skills, workflows, and engineering practice |
| [Reference and curation](docs/starred-catalog.md#reference-and-curation) | 16 | Lists, learning material, and resource maps |
| [Data and research](docs/starred-catalog.md#data-and-research) | 15 | Search, scraping, knowledge, and analysis |

## How the portfolio is shaped

```mermaid
flowchart LR
    snapshot["Starred snapshot<br/>data/starred-repositories.json"]
    overrides["Human corrections<br/>data/curation-overrides.json"]
    classifier["Deterministic classifier<br/>macro topic · category · type"]
    catalog["Generated catalog<br/>docs/starred-catalog.md"]
    routes["Readable portfolio routes<br/>topics · roles · shapes"]

    snapshot --> classifier
    overrides --> classifier
    classifier --> catalog --> routes
```

The classifier provides a consistent first pass; an override is the right place for a deliberate correction. This keeps generated output reproducible and makes the distinction between source data and interpretation explicit.

## A few anchors

These are useful starting points for understanding the shape of the collection:

- [Gentleman-Programming/gentle-ai](https://github.com/Gentleman-Programming/gentle-ai) — configurable AI-agent tooling, memory, skills, and ODD.
- [Gentleman-Programming/engram](https://github.com/Gentleman-Programming/engram) — persistent memory with SQLite, FTS5, MCP, CLI, and TUI surfaces.
- [firecrawl/firecrawl](https://github.com/firecrawl/firecrawl) — search and web data infrastructure for agents.
- [n8n-io/n8n](https://github.com/n8n-io/n8n) — workflow automation across hosted and self-hosted environments.
- [public-apis/public-apis](https://github.com/public-apis/public-apis) — a broad reference collection for API exploration.
- [sindresorhus/awesome](https://github.com/sindresorhus/awesome) — the canonical example of a curated technical collection.

For more deliberate entry points, see the [catalog guide](docs/catalog-guide.md), [portfolio organization principles](docs/portfolio-principles.md), and [visual tooling evaluation](docs/visual-tooling.md).

## Profile-ready assets

- [Profile README draft](profile/README.md) — adapt for `darkrei08/darkrei08` after verifying the target repository exists.
- [README scaffold](scaffold/README.md) — reusable templates for future repositories.
- [README style rules](scaffold/README_STYLE.md) — hierarchy, icons, badges, diagrams, and accessibility.
- [Profile classification draft](profile/README.md) — evidence-led content for `darkrei08/darkrei08`.

## Refresh and verify

The snapshot refresh requires an authenticated GitHub CLI session and reads starred repositories without writing to GitHub. The published repository also runs the same refresh hourly through `refresh-starred.yml` when `STARRED_REPOS_TOKEN` is configured:

```bash
bash scripts/update-starred.sh
node scripts/generate-catalog.mjs
```

The generator reads the snapshot and curation overrides, then rewrites `docs/starred-catalog.md`. Generate a read-only membership suggestion for one repository with `node scripts/classify-repository.mjs owner/repository`; use `--all` for a review export. GitHub Actions runs these checks on `main`; the browser app is intentionally local-first. See [local app usage](docs/publishing.md). Verify the local tooling without installing packages:

```bash
node scripts/check-readme.mjs
node --test tests/*.test.mjs
bash scripts/init-tooling.sh --check
```

## Boundaries

- `data/starred-repositories.json` is a generated snapshot; do not hand-edit it.
- `data/curation-overrides.json` is the small, reviewable layer for catalog classification corrections.
- `data/list-definitions.json` defines canonical list principles and signals; `data/list-membership.json` contains only accepted assignments and starts empty.
- The catalog is local and descriptive. It does not contain GitHub credentials, tokens, or dotenv contents.
- `.gga` is an ignored symlink to the shared local profile; runtime CodeGraph and Engram data are not portfolio content.

## Repository map

- [Catalog guide](docs/catalog-guide.md) — how to choose a route and read a row.
- [Starred repository catalog](docs/starred-catalog.md) — every repository, grouped and linked.
- [Organization principles](docs/portfolio-principles.md) — the information architecture and rationale.
- [Local tooling](docs/TOOLING.md) — setup and security boundaries.
- [Persistence decision](docs/adr/0001-local-list-persistence.md) — the accepted local-list model.
- [List classification](docs/list-classification.md) — principles, acceptance requirements, and TODOs.
- [Online alternatives](docs/online-alternatives.md) — open-source organizers checked with Data Search.
- [LLM classifier prompt](scaffold/llm-classifier-prompt.md) — conservative, evidence-first reuse contract.
- [Publishing and local app](docs/publishing.md) — local app usage, GitHub-native lists, hourly refresh, and required commands.
- [Open-source alternatives](docs/online-alternatives.md) — comparable tools, licenses, stacks, and verification dates.

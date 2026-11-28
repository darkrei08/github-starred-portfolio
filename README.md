# GitHub Starred Portfolio

A portfolio map of starred repositories: a large personal research trail organized into practical routes instead of an undifferentiated bookmark pile.

The durable presentation is the generated [starred repository catalog](docs/starred-catalog.md). It keeps the source snapshot intact while making patterns visible through three explicit dimensions:

- **Macro topic** — the broad area, such as AI and automation or data and research.
- **Function** — the primary job, such as agent orchestration, knowledge curation, or platform operations.
- **Audience** — the people expected to use or maintain the repository.

This is a GitHub README portfolio and maintenance scaffold, not a separate public website. The presentation lives in Markdown and GitHub's native lists; it does not use GitHub Pages.

## Portfolio at a glance

| Signal | Value |
| --- | --- |
| Starred repositories | See the generated catalog |
| Macro topics and languages | See the generated catalog |
| Classification | See the classifier review export |
| Source of truth | `data/starred-repositories.json` |

## Start with a route

| Route | What it surfaces |
| --- | --- |
| [AI and automation](docs/starred-catalog.md#ai-and-automation) | Agents, model tooling, MCP, and automation systems |
| [Software and projects](docs/starred-catalog.md#software-and-projects) | Product-shaped repositories and experiments |
| [Cloud and infrastructure](docs/starred-catalog.md#cloud-and-infrastructure) | Deployment, self-hosting, platforms, and operations |
| [Mobile and desktop](docs/starred-catalog.md#mobile-and-desktop) | Device-facing tools and cross-platform work |
| [Web development](docs/starred-catalog.md#web-development) | Frameworks, frontends, and web tooling |
| [Security and privacy](docs/starred-catalog.md#security-and-privacy) | Defensive engineering, identity, and privacy |
| [Developer experience](docs/starred-catalog.md#developer-experience) | Skills, workflows, and engineering practice |
| [Reference and curation](docs/starred-catalog.md#reference-and-curation) | Lists, learning material, and resource maps |
| [Data and research](docs/starred-catalog.md#data-and-research) | Search, scraping, knowledge, and analysis |

## How the portfolio is shaped

```mermaid
flowchart LR
    snapshot["Starred snapshot<br/>data/starred-repositories.json"]
    overrides["Human corrections<br/>data/curation-overrides.json"]
    memberships["Approved memberships<br/>data/list-membership.json"]
    classifier["Deterministic classifier<br/>arguments · function · audience"]
    catalog["Generated catalog<br/>docs/starred-catalog.md"]
    routes["Readable portfolio routes<br/>topics · roles · shapes"]

    snapshot --> classifier
    overrides --> classifier
    memberships --> classifier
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

The generator reads the snapshot, taxonomy, approved memberships, and curation overrides, then rewrites `docs/starred-catalog.md`. Generate a read-only membership suggestion for one repository with `node scripts/classify-repository.mjs owner/repository`; use `--dry-run` for the complete review export. A repository can be assigned to several native lists when independent signals support each list. `node scripts/generate-review-backlog.mjs` writes the excluded-repository queue and the deterministic evidence report. GitHub Actions runs these checks on `main`. Preview native-list assignments without mutations with `node scripts/sync-github-lists.mjs --dry-run`; apply them with `--apply` only after reviewing the JSON output. The public workspace list is [Personal](https://github.com/stars/darkrei08/lists/personal), driven by the canonical origins in `data/personal-manifest.json`. See [publishing and native-list synchronization](docs/publishing.md). Verify the tooling without installing packages:

```bash
node scripts/check-readme.mjs
node --test tests/*.test.mjs
bash scripts/init-tooling.sh --check
```

## Boundaries

- `data/starred-repositories.json` is a generated snapshot; do not hand-edit it.
- `data/curation-overrides.json` is the small, reviewable layer for catalog classification corrections.
- `data/list-definitions.json` defines canonical native-list principles, signals, functions, and audiences; `data/list-membership.json` contains only accepted local assignments and starts empty.
- Native-list synchronization uses authenticated GraphQL mutations and preserves existing list memberships. The public `Personal` list is a separate workspace-repository collection.
- The catalog is descriptive. It does not contain GitHub credentials, tokens, or dotenv contents. Private repository evidence is published only in aggregate in [private repository evidence](docs/private-repository-evidence.md).
- `.gga` is an ignored symlink to the shared local profile; runtime CodeGraph and Engram data are not portfolio content.

## Repository map

- [Catalog guide](docs/catalog-guide.md) — how to choose a route and read a row.
- [Starred repository catalog](docs/starred-catalog.md) — every repository, grouped and linked.
- [Organization principles](docs/portfolio-principles.md) — the information architecture and rationale.
- [Local tooling](docs/TOOLING.md) — setup and security boundaries.
- [List classification](docs/list-classification.md) — principles, dimensions, acceptance requirements, and commands.
- [Taxonomy sources](docs/taxonomy-sources.md) — verified references behind the categories.
- [Online alternatives](docs/online-alternatives.md) — open-source organizers checked with Data Search.
- [LLM classifier prompt](scaffold/llm-classifier-prompt.md) — conservative, evidence-first reuse contract.
- [Publishing and native lists](docs/publishing.md) — hourly refresh, GraphQL list synchronization, and required commands.
- [Open-source alternatives](docs/online-alternatives.md) — comparable tools, licenses, stacks, and verification dates.
- [Reuse this project](docs/reuse.md) — fork, token, dry-run/apply and taxonomy configuration.
- [Share kit](docs/share.md) — verified descriptions and platform-specific posts.

## Reuse and license

Fork the repository, configure `STARRED_REPOS_TOKEN`, adapt the account references in `.github/workflows/refresh-starred.yml`, and edit `data/personal-manifest.json` plus `data/list-definitions.json` for your collection. See [reuse](docs/reuse.md) for the complete sequence and [contributing](CONTRIBUTING.md) for the review rules. This project is licensed under the [MIT License](LICENSE).

# Catalog guide

The [starred repository catalog](starred-catalog.md) is a generated, profile-friendly view of the 497-record snapshot. It is designed for browsing and comparison, not as a second source of repository data.

## Choose a route

Start with the broad question you are asking, then narrow by category and function inside that section.

| Macro topic | Count | Useful when you want to explore |
| --- | ---: | --- |
| [AI and automation](starred-catalog.md#ai-and-automation) | 238 | Agent runtimes, skills, MCP, model tooling, and automation |
| [Cloud and infrastructure](starred-catalog.md#cloud-and-infrastructure) | 42 | Hosting, deployment, self-hosting, and operational systems |
| [Data and research](starred-catalog.md#data-and-research) | 11 | Search, scraping, knowledge systems, and analysis |
| [Developer experience](starred-catalog.md#developer-experience) | 19 | Skills, prompts, workflows, and engineering practice |
| [Mobile and desktop](starred-catalog.md#mobile-and-desktop) | 61 | Device-facing and cross-platform software |
| [Reference and curation](starred-catalog.md#reference-and-curation) | 21 | Lists, books, roadmaps, and reusable references |
| [Security and privacy](starred-catalog.md#security-and-privacy) | 19 | Defensive tooling, identity, and privacy practices |
| [Software and projects](starred-catalog.md#software-and-projects) | 57 | Complete applications, experiments, and product-shaped work |
| [Web development](starred-catalog.md#web-development) | 29 | Web frameworks, frontends, and browser tooling |

## Read a row

Each row answers six quick questions:

1. **Repository** — where the project lives and its canonical GitHub URL.
2. **Function** — the primary job the repository performs.
3. **Audience** — the people expected to use or maintain it.
4. **Language** — the primary language reported in the snapshot; `—` means GitHub reported none.
5. **Stars** — a snapshot value, useful as context rather than a quality score.
6. **Description** — the repository's current short description.

The headings provide the other two dimensions: the section is the macro topic, and the subsection is the category.

## Curation contract

Classification is intentionally lightweight and inspectable:

- `scripts/generate-catalog.mjs` applies ordered keyword rules to repository name, description, language, and topics.
- `data/list-membership.json` records human-approved list assignments and takes precedence over heuristic suggestions.
- `data/curation-overrides.json` can replace the list assignment for a specific full name.
- `data/starred-repositories.json` remains the generated source snapshot and is never rewritten by classification.
- Re-running the generator produces the same grouping for the same snapshot, memberships, and overrides.

Use an override when the repository's actual role is clear but its words trigger the wrong heuristic. Keep the correction narrow; do not duplicate the whole repository record.

## Suggested reading paths

- **Build agent infrastructure:** [AI and automation](starred-catalog.md#ai-and-automation) → agent and framework sections.
- **Find reusable building blocks:** [Developer experience](starred-catalog.md#developer-experience) → skills, tools, and library sections.
- **Explore practical systems:** [Cloud and infrastructure](starred-catalog.md#cloud-and-infrastructure) → service and application sections.
- **Collect references:** [Reference and curation](starred-catalog.md#reference-and-curation) → collection sections.
- **Follow data from source to insight:** [Data and research](starred-catalog.md#data-and-research) → search, scraping, and knowledge sections.

## Maintenance checklist

After refreshing the starred snapshot:

```bash
bash scripts/update-starred.sh
node scripts/generate-catalog.mjs
node --test tests/*.test.mjs
```

Review the generated diff for unexpected classification shifts. If one repository is clearly misplaced, add one focused override and regenerate rather than editing the catalog output by hand.

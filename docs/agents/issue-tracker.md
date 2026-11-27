# Issue tracker: Local Markdown

This repository uses local Markdown files under `.scratch/` as its issue and specification tracker. No GitHub issue or remote repository is required for local planning.

## Conventions

- One effort per directory: `.scratch/<feature-slug>/`.
- The effort spec is `.scratch/<feature-slug>/spec.md`.
- Implementation tickets are `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`.
- Each ticket has `Status: ready-for-agent|claimed|resolved` near the top.
- Append discussion under `## Comments`.

## Wayfinding operations

- Map: `.scratch/<effort>/map.md`.
- Child ticket: `.scratch/<effort>/issues/NN-<slug>.md`.
- Ticket metadata includes `Type: research|prototype|grilling|task`, `Status: claimed|resolved`, and `Blocked by: NN, NN` when needed.
- The frontier is the first open, unblocked, unclaimed ticket by number.
- Claim before work by changing `Status: claimed`.
- Resolve by adding `## Answer`, changing `Status: resolved`, and adding a context pointer to the map's `## Decisions so far`.

`/wayfinder` and `/to-tickets` must preserve this shape. `/to-tickets` should confirm ticket granularity and blocking edges before publishing a new breakdown.

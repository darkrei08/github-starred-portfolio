# README visual and UX directives

## Design read

Read this as a GitHub profile and repository README for technical collaborators, maintainers, and hiring readers. Use a GitHub-native editorial system: strong hierarchy, restrained accent signals, short routes, factual evidence, and diagrams only when relationships are hard to explain in prose.

Target dials: `DESIGN_VARIANCE 5`, `MOTION_INTENSITY 1`, `VISUAL_DENSITY 4`. Markdown has no reliable motion layer; clarity outranks spectacle.

## Hierarchy

1. One sentence that names the project and its practical value.
2. A short evidence row: release, license, platform, tests, or stars only when sourced and current.
3. Three to five navigation links.
4. A "why" section before implementation detail.
5. Quickstart before deep reference.
6. One diagram only when it answers a real relationship question.
7. Contribution, security, and limitations near the end.

Use descriptive headings, short paragraphs, and lists for collections. Use tables only for genuine comparisons. Keep the first screen useful without requiring an image to load.

## Icons and visual signals

- Do not draw inline SVG icons or paste icon walls.
- Prefer text headings and GitHub's semantic emoji shortcodes only when the marker adds meaning.
- When a raster icon is genuinely useful, use a reviewed PNG/WebP source listed in `icons.md`, include descriptive alt text, and record its license.
- Keep badge rows to the smallest factual set. A badge is evidence, not decoration.
- Never hard-code a volatile star, fork, view, or download count as a quality claim. Link to the live GitHub surface or label the number as a dated snapshot.

## Diagrams and images

- Prefer GitHub-native Mermaid for small architecture, lifecycle, and data-flow maps.
- Use Archify only as an offline design/research aid for a complex code-backed map. Review its output, then commit a compact Mermaid diagram or a licensed PNG/WebP; do not embed Archify's interactive HTML in a profile README.
- Use images only when they convey a product surface, workflow, or relationship that text cannot. Every image needs meaningful alt text.
- Keep one diagram per README section at most. A diagram must have a sentence explaining what the reader should notice.

## Accessibility and maintenance

- Maintain heading order (`#` then `##` then `###`).
- Use descriptive link text; do not use "click here".
- Avoid color-only meaning and animated images that loop without information.
- Check that tables remain readable on narrow screens.
- Keep claims traceable to source files, tests, releases, or GitHub API snapshots.
- Refresh generated statistics with a script; never edit generated catalog output by hand.

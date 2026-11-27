# Visual tooling for GitHub READMEs

This repository targets GitHub-rendered profile and repository READMEs, not a standalone website. Tools are evaluated against that renderer and against the no-secrets, low-maintenance scope.

## Adopted

| Tool or pattern | Decision | Why |
| --- | --- | --- |
| GitHub profile README | Adopt | Native profile surface: a public repository named exactly after the username with a non-empty root README. |
| GitHub Mermaid | Adopt | Native Markdown rendering for compact flow, architecture, and lifecycle diagrams. |
| Markdown tables and links | Adopt | Stable, accessible structure for counts and routes when columns add meaning. |
| OpenMoji PNG | Policy-only | A reviewed raster option when a semantic icon genuinely helps; attribution is required. |
| Shields.io | Policy-only | Use only for a few factual, current signals; no decorative badge wall. |

## Evaluated but not embedded by default

### Archify

[Archify](https://github.com/tt-a1i/archify) is an external agent skill that can produce code-backed architecture, workflow, sequence, data-flow, lifecycle, ERD, tree, and explainer diagrams. It is not installed in the local skill roots, so it is not a repository dependency. It is suitable for a complex offline analysis, but its interactive HTML output is not a good profile-README asset. The safe path is:

1. run it only when the repository relationship is too complex for a small Mermaid map;
2. inspect the source-backed result;
3. export a reviewed PNG/WebP or reduce it to Mermaid;
4. commit only the reviewed, licensed artifact with alt text.

The current portfolio pipeline is simple enough for Mermaid, so Archify was evaluated and intentionally not added.

### Dynamic stats and view counters

Profile widgets that call third-party services can be useful, but they introduce rate limits, stale data, external availability, and an incentive to optimize for vanity metrics. This repository uses the GitHub snapshot count as a labeled, reproducible signal and links to live GitHub surfaces for volatile values. It does not hard-code views or claim that stars measure quality.

### Profile generators and template galleries

Generators and template collections are useful for inspiration, but their default output tends toward badge walls, unverified claims, and repeated layouts. The local `scaffold/` keeps the useful structure while requiring factual placeholders and explicit accessibility checks.

## Reference examples

The official Gentle Programming repositories were inspected through authenticated GitHub API reads. Their effective patterns are:

- a strong first sentence and product positioning;
- a compact badge row with release, stars, platform, and license signals;
- a short navigation row;
- a visible demo or explanation before the long feature list;
- clear quickstart, documentation, community, and author sections;
- ecosystem links between related repositories.

This repository adopts the hierarchy and evidence discipline, not their brand assets or claims.

## Sources

- [GitHub: Managing your profile README](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme)
- [GitHub: Using your profile to enhance your resume](https://docs.github.com/en/account-and-profile/tutorials/using-your-github-profile-to-enhance-your-resume)
- [GitHub: Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams)
- [Gentle-AI README](https://github.com/Gentleman-Programming/gentle-ai/blob/main/README.md)
- [Gentle Shell README](https://github.com/Gentleman-Programming/gentle-shell/blob/main/README.md)
- [Engram README](https://github.com/Gentleman-Programming/engram/blob/main/README.md)
- [Archify](https://github.com/tt-a1i/archify)
- [Shields.io](https://shields.io/docs/)
- [OpenMoji](https://github.com/hfg-gmuend/openmoji)
- [OpenMoji license](https://github.com/hfg-gmuend/openmoji/blob/master/LICENSE.txt)

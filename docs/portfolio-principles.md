# Portfolio organization principles

This repository uses a small, repeatable information architecture:

1. **Macro topic** answers what broad area the repository belongs to.
2. **Category** answers what a visitor can do with it, such as an AI agent, skill, framework, tool, or reference collection.
3. **Type** answers the repository shape, such as CLI, library, application, service, or collection.
4. **Curation overrides** in `data/curation-overrides.json` correct the deterministic classifier without rewriting the source snapshot.
5. **The app** is the visual browse surface; `docs/starred-catalog.md` is the durable Markdown export.

The presentation follows GitHub's guidance: concise introduction, selected projects, clear headings, descriptive links, accessible structure, and tables only where comparison benefits from columns. The [catalog guide](catalog-guide.md) adds a human-friendly set of routes without duplicating the generated repository rows.

The reusable [README scaffold](../scaffold/README.md) applies the same rules to the profile README and to future repositories. It favors native Mermaid, restrained factual badges, and reviewed raster icons over decorative SVG or unverified metric widgets. The [visual tooling evaluation](visual-tooling.md) records why Archify is a conditional offline aid rather than a README dependency.

## Presentation contract

- `README.md` is the profile-facing landing page: it explains the signal, offers routes, and points to a small set of anchors.
- `docs/starred-catalog.md` is generated output and remains the complete repository index.
- `docs/catalog-guide.md` is the durable interpretation layer: it explains how to choose a route, read a row, and correct classification safely.
- Mermaid is reserved for relationships that are harder to explain as prose; the README pipeline diagram shows source data, human overrides, classification, and generated presentation.

## Sources

- [Managing your profile README](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme)
- [Using your profile to enhance your resume](https://docs.github.com/en/account-and-profile/tutorials/using-your-github-profile-to-enhance-your-resume)
- [About READMEs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes)
- [Accessible GitHub profile pages](https://github.blog/developer-skills/github/5-tips-for-making-your-github-profile-page-accessible/)
- [GitHub style guide](https://docs.github.com/en/contributing/style-guide-and-content-model/style-guide)

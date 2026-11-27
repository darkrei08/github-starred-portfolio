# Taxonomy sources and classification contract

The native GitHub list categories combine repository metadata with three public taxonomy references:

- [GitHub repository topics](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics): the primary subject-area vocabulary already attached to repositories. GitHub topics are lowercase, hyphenated metadata labels.
- [PyPI classifiers](https://packaging.python.org/en/latest/guides/writing-pyproject-toml/): a standard model that separates `Topic`, `Intended Audience`, development status, and programming language. This project adopts the separation between subject, function, and audience without requiring Python packaging metadata.
- [CNCF Landscape taxonomy](https://landscapeapp.cncf.io/cncf/guide): a useful reference for infrastructure functions such as application definition, orchestration, runtime, provisioning, observability, and security. It is used only where a repository is operational or platform infrastructure; it is not applied to every repository.

## Classification dimensions

The classifier emits four explicit dimensions:

- `arguments`: repository topics plus the matched evidence keywords. Missing topics and descriptions produce an empty or smaller array; they never cause a crash.
- `function`: the primary job performed by the repository, such as `agent-orchestration`, `data-research`, or `platform-operations`.
- `purpose`: the list definition's plain-language use case.
- `audience`: the primary people expected to use or maintain the repository.

`list_id` is the native-list candidate. `status` is `suggested`, `approved`, or `needs_review`; `confidence`, `evidence`, and `alternatives` explain the result. A dry run never writes to GitHub.

The classifier uses the snapshot's `full_name`, `description`, `language`, and `topics`. It does not invent README facts. A missing description, missing topics, or mixed-language metadata remains valid input and is reported as weaker evidence when appropriate.

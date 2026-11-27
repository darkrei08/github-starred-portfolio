# Starred portfolio app

This is a dependency-free browser app for browsing the generated GitHub starred-repository snapshot and curating it into local named lists.

## Run locally

From the repository root, serve the files so the browser can fetch the catalog:

```bash
python3 -m http.server 4173 -d .
```

Open <http://127.0.0.1:4173/app/>. The app reads `data/starred-repositories.json` directly; it does not copy or mutate that generated snapshot.

## Features

- Browse all 497 starred repositories, or filter to unlisted and named-list views.
- Search by repository name, description, owner, language, or topic and sort by update date, stars, or name.
- Create, edit, and delete lists with name, description, category, type, and macro topic metadata.
- Assign a repository to any number of lists or remove it from a list without changing the starred catalog.
- Persist list metadata and assignments in `localStorage` under `github-starred-portfolio.lists.v1`.
- Ignore malformed persisted data and remove assignments to repositories no longer in the current snapshot.

## Tests

The browser-independent model tests use only Node's built-in test runner:

```bash
node --test tests/*.test.mjs
```

No package installation is required.

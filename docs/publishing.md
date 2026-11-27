# Publishing and local app usage

This repository is public on GitHub. It does **not** use GitHub Pages. The browser app is intentionally local-first because custom list assignments belong to the browser profile that created them.

## Open the app locally

From the repository root:

```bash
python3 -m http.server 4173 -d .
```

Open <http://127.0.0.1:4173/app/>. The app reads `data/starred-repositories.json` and stores custom lists in `localStorage` under `github-starred-portfolio.lists.v1`.

The app supports:

- creating, editing, and deleting custom lists;
- assigning and unassigning starred repositories through **Manage lists**;
- searching by repository name, description, language, owner, or topic;
- sorting by recent activity, stars, or name;
- removing stale list references when a repository is no longer in the refreshed starred snapshot.

These local lists are separate from GitHub's native public-preview lists. They are not uploaded to GitHub and do not sync between browsers.

## GitHub-native lists

GitHub documents native lists as a public-preview feature. Use **Your stars → Create list**, then add a starred repository through its **Starred** dropdown. A list can be opened at:

```text
https://github.com/USERNAME/lists/LIST_SLUG
```

GitHub's documented UI supports adding, removing, editing, and deleting list entries. The current REST probe for `/user/starred/lists` returns `404`, so this repository does not silently pretend that native list synchronization is available through the API.

## Hourly starred refresh

`refresh-starred.yml` checks GitHub every hour, updates the snapshot and catalog, and pushes only when starred repositories changed. It requires a repository secret named `STARRED_REPOS_TOKEN` containing a token that can call `GET /user/starred` for `darkrei08`.

Verify the token before saving it:

```bash
read -rsp 'GitHub token: ' STARRED_REPOS_TOKEN; echo
GH_TOKEN="$STARRED_REPOS_TOKEN" gh api user/starred --paginate >/dev/null
unset STARRED_REPOS_TOKEN
gh secret set STARRED_REPOS_TOKEN --repo darkrei08/github-starred-portfolio
```

The workflow reports added and removed repositories in its Actions summary. When the local app is reopened after a refresh, `reconcileState` removes stale repository references from browser-local lists and shows a notice.

## Verification workflow

`quality.yml` runs tests, regenerates the catalog, validates the classifier, checks README structure, and checks whitespace on pushes to `main`, pull requests, and manual dispatch.

No repository secrets are committed. GitHub Actions uses its short-lived `GITHUB_TOKEN` for repository writes; only the hourly personal-star refresh needs `STARRED_REPOS_TOKEN`.

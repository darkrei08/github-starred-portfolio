# Publishing

The repository publishes two things through GitHub Actions:

- `quality.yml` verifies the catalog, classifier, READMEs, tests, and whitespace.
- `pages.yml` copies the static browser app and the generated starred snapshot into a Pages artifact and deploys it.
- `refresh-starred.yml` checks GitHub every hour, updates the snapshot and catalog, and pushes only when starred repositories changed.

Pages and quality use the short-lived `GITHUB_TOKEN`. The hourly refresh additionally needs one repository secret because the default Actions token cannot read the personal `/user/starred` endpoint. The secret is never written to the repository or logs.

## First publication

The local repository has no remote yet. From the repository root, after reviewing `git status`:

```bash
git branch -M main
gh repo create darkrei08/github-starred-portfolio \
  --public \
  --source=. \
  --remote=origin \
  --push
gh repo edit darkrei08/github-starred-portfolio \
  --description 'Evidence-led portfolio and local organizer for my GitHub starred repositories.'
```

The `gh repo create` command creates the public repository and pushes the current `main` branch. It does not publish the private local `.gga` symlink, ignored runtime state, or credentials.

## Enable Pages

The Pages workflow requires GitHub Pages to use **GitHub Actions** as its source. With the repository created, this can be configured through the API:

```bash
gh api --method POST \
  repos/darkrei08/github-starred-portfolio/pages \
  -f build_type=workflow
```

If Pages is already configured, the API may return a conflict; verify the existing setting in **Settings → Pages → Build and deployment → Source → GitHub Actions** instead of changing another source.

The first push to `main` runs both workflows. The deployed app is then available at:

```text
https://darkrei08.github.io/github-starred-portfolio/
```

The browser app keeps lists in `localStorage`; publishing the app does not upload personal list assignments. The Pages root redirects to `/app/` so the app can keep its existing `../data` catalog path.

## Hourly starred refresh

Create a repository secret named `STARRED_REPOS_TOKEN` containing a token that can successfully call `GET /user/starred` for `darkrei08`. Verify the token before saving it:

```bash
GH_TOKEN='...token value...' gh api user/starred --paginate >/dev/null
```

Set it in the repository without putting it in a file committed to Git:

```bash
gh secret set STARRED_REPOS_TOKEN --repo darkrei08/github-starred-portfolio
```

The workflow runs at minute 0 of every hour and can also be started manually from **Actions → Refresh starred catalog → Run workflow**. It reports added and removed starred repositories in the Actions summary, regenerates `docs/starred-catalog.md`, and commits only the snapshot/catalog change. When the published app is reloaded, `reconcileState` removes stale repository references from browser-local lists and shows a notice.

## Subsequent releases

A normal push to `main` runs verification and publication. Manual runs are available from the Actions tab through `workflow_dispatch`. No tag or release convention existed before this workflow, so publication is intentionally tied to the protected default branch rather than inventing a release process.

## Before publishing a profile README

`profile/README.md` is still a draft for `darkrei08/darkrei08`. Publishing this project does not overwrite that profile repository. Review and copy the draft only after confirming that the profile repository exists and its links are correct.

# Open-source alternatives for starred-repository organization

Verification date: **2026-11-27**. Repository metadata was read with authenticated `gh api`; README evidence was checked through the reusable `pi-data-search` helper and bounded GitHub API reads. Stars and update timestamps are snapshots, not quality claims.

| Project | URL | Relevant functionality | License | Stack | Verified |
| --- | --- | --- | --- | --- | --- |
| GitHub Stars Organizer | [nishal21/github-stars-organizer](https://github.com/nishal21/github-stars-organizer) | Fetches stars, classifies by name/description/language/topics, previews a plan, and creates lists through a browser session; optional multi-provider AI mode. | MIT | Python 3.12+ CLI | 2026-11-27 |
| StarDash | [boffti/stardash](https://github.com/boffti/stardash) | Workspace for discovering and organizing stars, triage radar, search, contribution discovery, and a documented Docker Compose path. | MIT | TypeScript; Docker Compose path | 2026-11-27 |
| gh-stars-organizer | [vins13pattar/gh-stars-organizer](https://github.com/vins13pattar/gh-stars-organizer) | LLM classification, embedding-based similarity search, pagination, TUI, and GitHub Lists with a local fallback. | MIT | Python; LLM and embeddings | 2026-11-27 |
| Stard | [armanckeser/stard](https://github.com/armanckeser/stard) | GitHub Lists, tags, notes, ratings, dead-repository signals, profile cards, and self-hosting through `npx` or Docker. | AGPL-3.0 | TypeScript; browser app; Docker or npx | 2026-11-27 |
| Starred Repos Organizer | [uwla/starred_repos_organizer](https://github.com/uwla/starred_repos_organizer) | Organizes stars from multiple sources with localStorage/server modes, filters, sorting, import/export, and a web demo. | MIT | TypeScript web application | 2026-11-27 |
| GithubStarsManager | [dr-data/githubstarsmanager](https://github.com/dr-data/githubstarsmanager) | Local stars manager with semantic search, auto-categorization, releases, discovery, forks, optional backend, custom AI models, and vector search. | MIT | Desktop application; exact framework requires upstream verification | 2026-11-27 |

## What this project adopts

- A deterministic, inspectable first pass like GitHub Stars Organizer.
- An explicit review state and evidence trail rather than silent AI assignment.
- A local-first membership boundary like localStorage/offline tools.
- Human-editable taxonomy definitions instead of embedding category policy in one opaque model call.
- A reusable LLM prompt that returns evidence and `needs_review`.

## What this project does not copy

- It does not automate GitHub browser cookies or write to GitHub Lists.
- It does not send the starred snapshot to a hosted AI service.
- It does not claim that semantic similarity proves category membership.
- It does not copy upstream UI, logos, assets, or license text.

## Native GitHub limitation

The authenticated `GET /user/starred` endpoint was available and returned the snapshot. A read-only probe of `GET /user/starred/lists` was unavailable in this session. Therefore accepted membership stays local and explicit. TODO: verify GitHub's current supported list API or UI export before adding a remote write integration.

## Sources and provenance

- [GitHub Stars Organizer README](https://github.com/nishal21/github-stars-organizer)
- [StarDash README](https://github.com/boffti/stardash)
- [gh-stars-organizer README](https://github.com/vins13pattar/gh-stars-organizer)
- [Stard README](https://github.com/armanckeser/stard)
- [Starred Repos Organizer README](https://github.com/uwla/starred_repos_organizer)
- [GithubStarsManager README](https://github.com/dr-data/githubstarsmanager)
- [Reusable Data Search skill](https://github.com/darkrei08/pi-data-search/blob/main/skills/reusable-data-search/SKILL.md)

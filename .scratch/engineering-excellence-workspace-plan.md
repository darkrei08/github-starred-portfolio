# Engineering Excellence Workspace Plan

Status: reconnaissance complete; source code unchanged.
Scope: `/root/git/personale` repositories discovered from local Git metadata. Worktrees, PR worktrees, backups, recovery copies, and non-repository directories are excluded. The next phase requires an explicit implementation scope per repository or batch.

## Standards loaded

- SDD, TDD, testing, quality gates, platform testing
- Engineering principles, architecture, security, dependencies, production readiness
- Documentation, code review, engineering score
- Frontend interaction, accessibility, SEO, and environment awareness for web-facing repositories

## Workspace summary

- 33 primary repository roots inventoried.
- 26 unique GitHub origins identified and added to the public native GitHub list `Personal`.
- 2 local repositories have no GitHub origin and were not added: `apt-cache-zot-integration`, `apt-zot-cache`.
- Repeated origins were deduplicated: the APT backend/frontend variants, Agent Reach, and CLIProxy copies map to existing GitHub repositories.
- No source files were modified during reconnaissance.
- No repository test, build, lint, or deployment command was run during reconnaissance.

## Per-repository SDD plan

The activity recorded for every row is read-only inventory: branch, working-tree state, stack markers, documentation, and available test commands. Files modified: none. Tests and quality gates executed: none, by design. Implementation plans below name only existing commands or checks to verify; they do not add requirements.

| Repository | Branch | State | Stack / known checks | Next SDD/TDD focus |
| --- | --- | --- | --- | --- |
| `apt/apt-basilicata-osservatorio` | `docs/apt-statistical-report-analysis` | dirty | package.json, Composer, Vite; test command not identified | Map PHP/Node boundaries; identify focused test, build, and CI gates before any change. |
| `apt/apt-basilicata-osservatorio-automation` | `main` | dirty | package.json, Dockerfile; `npm test` | Verify unit command, Docker configuration, secret handling, and CI gates. |
| `apt/apt-basilicata-osservatorio-backend` | `docs/backend-publication-issues-9` | dirty | package.json, Composer, Dockerfile, Vite; test command not identified | Identify backend test entrypoint and API/security gates; no implementation scope yet. |
| `apt/apt-basilicata-osservatorio-backend-lerd` | `docs/backend-lerd-14` | clean | Same backend stack; test command not identified | Compare contract and test surface with backend without changing either repository. |
| `apt/apt-basilicata-osservatorio-frontend` | `fix/frontend-aggregate-row-validation-and-keys` | dirty | Bun, Vite, Playwright; `bun --no-env-file run test` and documented Playwright E2E | Run unit/E2E, accessibility, environment/indexing, and production build gates after scope approval. |
| `apt/apt-basilicata-osservatorio-frontend-echarts` | `perf/frontend-echarts-10` | dirty | Bun, Vite, Playwright; `bun --no-env-file run test` and documented Playwright E2E | Isolate ECharts performance seam; run unit/E2E, accessibility, and performance checks only after approval. |
| `apt/apt-basilicata-osservatorio-frontend-readme` | `docs/frontend-readme-echarts-11` | clean | Bun, Vite, Playwright; `bun --no-env-file run test` and documented Playwright E2E | Validate documentation/visual contract and frontend quality gates. |
| `apt/cron-albo-pretorio` | `main` | clean | No stack marker detected | Inspect workflow/scripts and YAML; identify shell/CI test route before implementation. |
| `apt-cache-zot-integration` | `master` | clean | No GitHub origin; no stack marker detected | Documentation/runbook review only until a test/build entrypoint is identified. |
| `apt-zot-cache` | `docs/apt-zot-cache-runbook` | clean | No GitHub origin; no stack marker detected | Documentation/runbook review only until a test/build entrypoint is identified. |
| `cliproxy/cliproxy-stack` | `fix/tailscale-management-binding` | dirty | Docker Compose | Validate Compose, health, secret boundaries, and operational rollback checks. |
| `cliproxy/cliproxy-store` | `main` | clean | No stack marker detected | Inspect configuration/data contract and safe operational checks before any change. |
| `cv-kit` | `feature/person-cv-init-scaffold` | dirty | Python `pyproject.toml`; pytest configuration | Run pytest and Python quality gates; review generated/public HTML only if in scope. |
| `data-research-stack` | `feat/lz4-scrapling` | clean | Makefile, Dockerfiles, nested package; `make test`, documented `cargo test` | Run Make, Rust, service, and container checks with secret-safe environment validation. |
| `data-research-stack-agent-reach` | `feat/agent-reach-bridge` | clean | Makefile, Dockerfiles, nested package; `make test` | Verify bridge contract, integration tests, and container health gates. |
| `dotenv` | `fix/control-route-gemini4` | dirty | Nested Node packages, nested Compose; package-specific `npm test`, documented `cargo test` | Identify package boundaries, run focused tests, and review secret/config safety. |
| `github-starred-portfolio` | `main` | clean | Node package; `npm test` | Preserve the completed native-list contract; run existing checks before any separate improvement proposal. |
| `media-distillation-toolkit` | `feat/docker-gui` | dirty | Python `pyproject.toml`; test command not identified | Identify pytest/CLI/media fixture gates and platform-dependent behavior. |
| `pi.dev/dotenv` | `feat/pi-unified-ui-20261026` | dirty | Bun lockfile, nested Node packages; `bun run test`, nested `npm test` | Map workspace/package ownership and run focused package tests before changes. |
| `pi.dev/pi-companion` | `feat/companion-resume-capsule` | dirty | package.json, tsconfig; `npm test` | Add no requirements; verify test, typecheck, and build scripts that already exist. |
| `pi.dev/pi-data-search` | `feat/standalone-data-search` | clean | package.json; `npm test` | Verify provider/data-search contract, tests, and failure handling. |
| `pi.dev/pi-dotenv` | `docs/dev-process-directives` | dirty | Nested Node packages; package-specific `npm test`, documented `cargo test` | Map nested package and Rust boundaries; apply security and dependency gates per package. |
| `pi.dev/pi-extensible-workflows` | `main` | dirty | Workspace package.json, package tsconfigs; `npm test` | Run workspace tests/typechecks and review extension API contracts before changes. |
| `pi.dev/pi-herdr-orchestration` | `feat/production-lifecycle-transport` | dirty | package.json, Rust orchestrator; `npm test`, `npm run test:rust` | Verify cross-language contract, integration, concurrency, and resource gates. |
| `pi.dev/pi-model-fit` | `feat/orchestrated-task-completion-20261125` | clean | No stack marker detected | Identify report/test entrypoints and preserve dated report fixtures. |
| `pi.dev/pi-skill-fit` | `main` | dirty | package.json; `npm test` | Verify extension behavior, prompt contract, tests, and compatibility. |
| `pi.dev/second-brain-backend` | `main` | clean | package.json; `npm test`, documented integration command | Verify API/data contracts, persistence safety, integration, and security gates. |
| `pi.dev/second-brain-shell` | `main` | dirty | `requirements.txt`; test command not identified | Identify Python entrypoint and shell integration tests before any change. |
| `pi.dev/second-brain-stack` | `main` | clean | package.json, pnpm lockfile, Dockerfile, nested requirements; `npm test` | Verify workspace/container contract and environment-specific configuration. |
| `pi.dev/setup-ai` | `main` | dirty | package.json; `npm test` | Verify setup scripts, portability, dependency, and secret-safe configuration gates. |
| `polform` | `master` | dirty | Rust project; documented `cargo test` | Run cargo test/check/clippy where configured; review CLI/data safety. |
| `realme-GT-Master-edition-RMX3363GDPR_11_F.18_2024062021490080` | `main` | dirty | No stack marker detected | Documentation/evidence integrity review only until a concrete implementation scope exists. |
| `remote-access-playbook` | `main` | clean | Documentation and scripts; test command not identified | Review shell/platform instructions and load native platform verification before changes. |

## Quality-gate contract for the implementation phase

For each approved repository task:

1. Write or update the repository specification before implementation.
2. Write a meaningful failing test at the agreed seam, when behavior is testable.
3. Implement the smallest change and refactor only after green tests.
4. Run the repository's existing test, lint, typecheck, build, security, documentation, and platform gates where applicable.
5. For frontend repositories, include keyboard/focus/semantic checks and environment-aware SEO checks when the surface is public.
6. For scripts, installers, CLI entrypoints, packaging, or OS-specific paths, verify the host and report Windows as `NOT RUN` unless a real Windows environment is available.
7. Score architecture, tests, security, performance, and documentation separately; never infer a pass from a missing command.
8. Preserve all pre-existing dirty work and stop when ownership or scope is ambiguous.

## Open decisions before implementation

- Which repository or batch should receive the first concrete Engineering Excellence change?
- What defect, feature, or quality gap should each task address? No implementation requirement was supplied beyond applying the standard.
- Should the public `Personal` list continue to include new local repositories automatically, or should synchronization remain an explicit command?
- Windows verification is not run during reconnaissance; availability of a real Windows host, VM, CI runner, or WinBoat prerequisites must be checked per applicable repository.

# Repository tooling

## Guardian Angel

`.gga` is a symlink to the shared machine-local profile:

```text
.gga -> /root/git/personale/dotenv/.gga
```

The target is outside this repository and is never copied or committed. The symlink itself is ignored. GGA reads `REVIEW_RULES.md` and reviews the configured file patterns. Install a hook only when the repository's owner explicitly wants commit-time review:

```bash
gga install
gga config
gga run --no-cache
```

Do not put provider credentials in this repository. GGA configuration precedence is environment, `.gga`, then the global configuration.

## CodeGraph

The repository can initialize its local CodeGraph index with:

```bash
gentle-ai codegraph init --cwd "$PWD"
```

or directly with `codegraph init -i "$PWD"` where supported. Generated `.codegraph/` state is ignored. `scripts/init-tooling.sh` uses the Gentle-AI route when available and otherwise reports the missing command.

## Engram

Initialize the project identity without exporting memory or credentials:

```bash
engram init github-starred-portfolio
```

The tracked `.engram/config.json` identifies the project. Runtime sync/export data is ignored. Engram remains the persistent-memory backend; this repository does not create a second memory store.

## Safe initialization

```bash
bash scripts/init-tooling.sh
bash scripts/init-tooling.sh --check
```

The script is idempotent, does not install global packages, and never reads or prints dotenv contents.

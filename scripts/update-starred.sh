#!/usr/bin/env bash
set -euo pipefail

ROOT=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
OUT="$ROOT/data/starred-repositories.json"
if [[ -L "$ROOT/data" || ! -d "$ROOT/data" ]]; then
  printf '%s/data must be a real directory inside the repository\n' "$ROOT" >&2
  exit 1
fi
if [[ -L "$OUT" ]]; then
  printf '%s must not be a symlink\n' "$OUT" >&2
  exit 1
fi
TMP=$(mktemp "$ROOT/data/.starred-refresh.XXXXXX")
OUT_TMP=$(mktemp "$ROOT/data/.starred-output.XXXXXX")
trap 'rm -f "$TMP" "$OUT_TMP"' EXIT

command -v gh >/dev/null 2>&1 || { printf 'gh is required to refresh starred repositories\n' >&2; exit 1; }
gh auth status >/dev/null 2>&1 || { printf 'gh is not authenticated; no data was changed\n' >&2; exit 1; }
gh api user/starred --paginate >"$TMP"
jq -s 'flatten | map({full_name, html_url, description, language, stargazers_count, topics, owner: .owner.login, fork, updated_at})' "$TMP" >"$OUT_TMP"
mv "$OUT_TMP" "$OUT"
node "$ROOT/scripts/generate-catalog.mjs"
printf 'Updated %s starred repositories.\n' "$(jq 'length' "$OUT")"

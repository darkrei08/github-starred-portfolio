#!/usr/bin/env bash
set -euo pipefail

ROOT=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
CHECK_ONLY=false
if [[ "${1:-}" == "--check" ]]; then
  CHECK_ONLY=true
elif [[ "$#" -gt 0 ]]; then
  printf 'Usage: %s [--check]\n' "$0" >&2
  exit 2
fi

missing=0
if command -v gentle-ai >/dev/null 2>&1; then
  if [[ "$CHECK_ONLY" == false ]]; then
    gentle-ai codegraph init --cwd "$ROOT"
  else
    printf 'gentle-ai: available\n'
  fi
else
  printf 'gentle-ai: unavailable\n'
  missing=1
fi

if command -v engram >/dev/null 2>&1; then
  if [[ "$CHECK_ONLY" == false ]]; then
    if [[ -f "$ROOT/.engram/config.json" ]]; then
      printf 'engram: .engram/config.json already initialized\n'
    else
      (cd "$ROOT" && engram init github-starred-portfolio)
    fi
  else
    printf 'engram: available\n'
  fi
else
  printf 'engram: unavailable\n'
  missing=1
fi

if command -v gga >/dev/null 2>&1; then
  printf 'gga: available\n'
else
  printf 'gga: unavailable\n'
  missing=1
fi

if [[ "$CHECK_ONLY" == true ]]; then
  [[ -L "$ROOT/.gga" ]] || { printf '.gga symlink: missing\n' >&2; exit 1; }
  gga_target=$(readlink "$ROOT/.gga")
  [[ -n "$gga_target" && "$(basename "$gga_target")" == '.gga' ]] || { printf '.gga symlink: invalid target name\n' >&2; exit 1; }
  [[ -f "$ROOT/.engram/config.json" ]] || { printf '.engram/config.json: missing\n' >&2; exit 1; }
  printf '.gga symlink: verified\n'
  printf '.engram/config.json: verified\n'
fi

if [[ "$missing" -ne 0 ]]; then
  printf 'One or more optional local tools are unavailable; repository files were not modified by this check.\n' >&2
  exit 1
fi

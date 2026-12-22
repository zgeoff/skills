#!/usr/bin/env bash
# Prints the Codex model ID for a model name, such as sol, or passes a model ID through.
# Usage: codex-model.sh <name or model ID>
# Exits 1, with the reason on stderr, when it can't build a missing cache, or the cache lists no
# model by that name.
set -euo pipefail

name="${1:?usage: codex-model.sh <name or model ID>}"

if [[ "$name" =~ ^gpt-[0-9]+(\.[0-9]+)*(-[a-z]+)+$ ]]; then
  echo "$name"
  exit 0
fi

# The codex CLI keeps its model list here, and CODEX_HOME moves its whole folder.
cache="${CODEX_HOME:-$HOME/.codex}/models_cache.json"
if [ ! -e "$cache" ]; then
  if ! command -v codex > /dev/null; then
    echo "codex-model: no model cache at $cache, and no codex on PATH to build it" >&2
    exit 1
  fi

  # This command fetches the account's list and caches it, with no model turn. Signed out, it prints
  # the list built into the CLI, exits 0 and caches nothing, so only the file shows that it worked.
  wait_seconds="${CODEX_MODEL_TIMEOUT:-30}"
  status=0
  timeout -k 5 "$wait_seconds" codex debug models < /dev/null > /dev/null || status=$?

  if [ ! -e "$cache" ]; then
    case "$status" in
      0) reason="cached nothing; check that codex is signed in and online" ;;
      124 | 137) reason="didn't finish in ${wait_seconds}s" ;;
      *) reason="exited $status" ;;
    esac
    echo "codex-model: no model cache at $cache, and 'codex debug models' $reason" >&2
    exit 1
  fi
fi

if [ ! -r "$cache" ]; then
  echo "codex-model: can't read $cache" >&2
  exit 1
fi

# Unlisted models are hidden from the codex model picker, so skip them.
model="$(jq -r --arg name "$name" '
  [.models[]
   | select(.visibility == "list" and (.slug | test("^gpt-[0-9.]+-" + $name + "$")))
   | {slug, version: (.slug | capture("^gpt-(?<v>[0-9.]+)-").v | split(".") | map(tonumber))}]
  | sort_by(.version) | last | .slug // empty' "$cache")"

if [ -z "$model" ]; then
  echo "codex-model: $cache lists no $name model" >&2
  exit 1
fi
echo "$model"

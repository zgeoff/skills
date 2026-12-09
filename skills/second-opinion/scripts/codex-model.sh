#!/usr/bin/env bash
# Prints the Codex model ID for a model name, such as sol, or passes a model ID through.
# Usage: codex-model.sh <name or model ID>
# Exits 1, with the reason on stderr, when the cache is missing or lists no model by that name.
set -euo pipefail

name="${1:?usage: codex-model.sh <name or model ID>}"

if [[ "$name" =~ ^gpt-[0-9]+(\.[0-9]+)*(-[a-z]+)+$ ]]; then
  echo "$name"
  exit 0
fi

# The codex CLI keeps its model list here, and CODEX_HOME moves its whole folder.
cache="${CODEX_HOME:-$HOME/.codex}/models_cache.json"
if [ ! -r "$cache" ]; then
  echo "codex-model: no model cache at $cache; run codex once to create it" >&2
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

#!/usr/bin/env bash
# Prints the [otel] table of the user's Codex config as one `otel={...}` value for `codex -c`, or
# nothing when the config has none.
# Usage: codex-otel.sh
# Always exits 0, so a config it can't read never stops a review. The reason goes to stderr.
set -euo pipefail

config="${CODEX_HOME:-${HOME:-}/.codex}/config.toml"
if [ ! -e "$config" ]; then
  exit 0
fi

if ! command -v python3 > /dev/null; then
  echo "codex-otel: no python3 on PATH to read $config" >&2
  exit 0
fi

python3 -I - "$config" << 'PYTHON' || true
import json
import sys


def to_toml(value):
    if isinstance(value, dict):
        return "{" + ", ".join(f"{to_toml(k)} = {to_toml(v)}" for k, v in value.items()) + "}"
    if isinstance(value, list):
        return "[" + ", ".join(to_toml(item) for item in value) + "]"
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, bool):
        return str(value).lower()
    if isinstance(value, (int, float)):
        return repr(value)
    raise TypeError


path = sys.argv[1]
try:
    import tomllib

    with open(path, "rb") as file:
        otel = tomllib.load(file).get("otel")
    if otel:
        value = "otel=" + to_toml(otel)
        # Codex refuses to start on a value it can't parse, so check it here first.
        tomllib.loads(value)
        print(value)
except ImportError:
    print("codex-otel: python3 is older than 3.11, which can't read TOML", file=sys.stderr)
except Exception as error:
    # The error's text can quote the config, which can hold a token.
    print(f"codex-otel: can't read {path}: {type(error).__name__}", file=sys.stderr)
PYTHON

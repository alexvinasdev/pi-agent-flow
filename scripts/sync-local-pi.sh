#!/usr/bin/env bash
# Install the local pi-agent-flow build into ~/.pi/agent/npm (what `pi` loads).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TARGET="${PI_AGENT_FLOW_INSTALL:-$HOME/.pi/agent/npm/node_modules/pi-agent-flow}"

echo "Building pi-agent-flow..."
npm run build --prefix "$ROOT"

echo "Syncing dist + agents to $TARGET"
mkdir -p "$TARGET"
cp -R "$ROOT/dist" "$TARGET/"
cp -R "$ROOT/agents" "$TARGET/"
cp "$ROOT/package.json" "$TARGET/package.json"
cp "$ROOT/README.md" "$TARGET/README.md" 2>/dev/null || true

if rg -q '-----/' "$TARGET/dist/tui/render-utils.js" 2>/dev/null; then
  echo "ERROR: dist still contains legacy -----/ context placeholder" >&2
  exit 1
fi

echo "OK: local pi-agent-flow synced ($(node -p "require('$TARGET/package.json').version"))"

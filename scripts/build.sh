#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

[ -d node_modules ] || npm install
npm run compile
npx vsce package --no-dependencies

VSIX=$(ls -t rust-on-drugs-*.vsix | head -1)
echo "✓ $VSIX"

if [[ "${1:-}" == "--install" ]]; then
  code --install-extension "$VSIX" --force
  echo "✓ Installed"
fi

if [[ "${1:-}" == "--zip" || "${2:-}" == "--zip" ]]; then
  zip -r rust-on-drugs.zip . \
    --exclude "node_modules/*" --exclude "out/*" \
    --exclude ".git/*" --exclude "*.vsix"
  echo "✓ rust-on-drugs.zip"
fi

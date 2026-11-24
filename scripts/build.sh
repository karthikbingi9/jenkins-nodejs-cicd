#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node --check server.js
node --check public/script.js
node --check tests/server.test.js
rm -rf -- dist
mkdir -p dist
cp server.js package.json package-lock.json dist/
cp -R public dist/
test -s dist/public/index.html
echo "Build complete: dist/"

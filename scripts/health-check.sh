#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
expected="$(git rev-parse HEAD)"
url="${HEALTH_URL:-http://127.0.0.1:3000/health}"
for attempt in $(seq 1 15); do
  if response="$(curl -fsS --max-time 3 "$url")" &&
    printf '%s' "$response" | node -e '
      try {
        const body = JSON.parse(require("node:fs").readFileSync(0,"utf8"));
        if (body.status !== "ok" || body.version !== process.argv[1]) process.exit(1);
        console.log("Healthy release:", body.version);
      } catch { process.exit(1); }
    ' "$expected"; then
    exit 0
  fi
  echo "Health check attempt $attempt/15 failed."
  sleep 2
done
echo "Deployment unhealthy or serving the wrong commit." >&2
exit 1

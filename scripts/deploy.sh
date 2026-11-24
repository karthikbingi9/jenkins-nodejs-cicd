#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 022
root=/opt/jenkins-nodejs-cicd
version="$(git rev-parse HEAD)"
test -f dist/server.js
test -f dist/package-lock.json
test -d "$root/releases"
release="$(mktemp -d "$root/releases/${version:0:12}.XXXXXX")"
next="$root/.next-$(basename "$release")"
published=0
cleanup() {
  rm -f -- "$next"
  if [ "$published" -eq 0 ]; then rm -rf -- "$release"; fi
}
trap cleanup EXIT
cp -R dist/. "$release/"
(cd "$release" && npm ci --omit=dev)
printf 'APP_VERSION=%s\n' "$version" > "$release/release.env"
chmod 0755 "$release"
previous="$(readlink "$root/current" || true)"
ln -s "$release" "$next"
mv -Tf "$next" "$root/current"
published=1
if ! sudo -n /usr/bin/systemctl restart jenkins-nodejs-cicd.service; then
  echo "Restart failed." >&2
  if [ -n "$previous" ]; then
    ln -s "$previous" "$next"
    mv -Tf "$next" "$root/current"
    sudo -n /usr/bin/systemctl restart jenkins-nodejs-cicd.service || true
  fi
  exit 1
fi
echo "Activated release: $release"

#!/usr/bin/env bash
# Builds dist/ (see build.sh) and publishes it to https://lanternbay.pages.dev
# (Cloudflare Pages project "lanternbay"). Locally needs `npx wrangler login` once;
# in CI it uses CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.
set -euo pipefail
cd "$(dirname "$0")"
bash build.sh
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
cp -R dist "$stage/site"
cp -R dist-functions "$stage/functions"
cd "$stage"
npx --yes wrangler@4 pages deploy site --project-name lanternbay --branch main --commit-dirty=true

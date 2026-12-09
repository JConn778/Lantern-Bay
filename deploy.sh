#!/usr/bin/env bash
# Publishes the site to https://lanternbay.pages.dev (Cloudflare Pages project "lanternbay").
# Uploads only files committed to git, so nothing local or private goes up.
# Needs `npx wrangler login` once on this machine.
set -euo pipefail
cd "$(dirname "$0")"

stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT

mkdir -p "$stage/site"
git ls-files -z | grep -zv -e '^functions/' -e '^deploy.sh$' -e '^make-kit.sh$' -e '^\.gitignore$' \
    -e '^projects/playoff-by-committee/kit/' \
  | rsync -a --from0 --files-from=- ./ "$stage/site/"
./make-kit.sh "$stage/site/projects/playoff-by-committee/fantasy-playoff-by-committee.zip"
cp -R functions "$stage/functions"

cd "$stage"
npx wrangler pages deploy site --project-name lanternbay --branch main --commit-dirty=true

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
# The buoy's answer lives only as a Pages secret (see functions/lib/pass.js). In CI it
# comes from the GitHub secret LANTERN_ANSWER and is copied in on every deploy. Without
# it nobody could get past the buoy, so the site is not published until it is set.
if [ -n "${LANTERN_ANSWER:-}" ]; then
  printf '%s' "$LANTERN_ANSWER" | npx --yes wrangler@4 pages secret put LANTERN_ANSWER --project-name lanternbay >/dev/null
fi
if ! npx --yes wrangler@4 pages secret list --project-name lanternbay 2>/dev/null | grep -q LANTERN_ANSWER; then
  echo "::error::The buoy's answer is not set. Add the repository secret LANTERN_ANSWER (Settings, Secrets and variables, Actions) and run the deploy again."
  exit 1
fi
# The Workbench's record works the same way: the Pages secret WORKBENCH_RECORD names the
# disc that turns the bench on (see functions/workbench/record.js). Without it the bench
# stays dark for everyone, but the bay is unaffected, so this only warns.
if [ -n "${WORKBENCH_RECORD:-}" ]; then
  printf '%s' "$WORKBENCH_RECORD" | npx --yes wrangler@4 pages secret put WORKBENCH_RECORD --project-name lanternbay >/dev/null
fi
if ! npx --yes wrangler@4 pages secret list --project-name lanternbay 2>/dev/null | grep -q WORKBENCH_RECORD; then
  echo "::warning::The Workbench's record is not set, so its bench will not turn on. Add the repository secret WORKBENCH_RECORD (a disc id from workbench/discs.json)."
fi
npx --yes wrangler@4 pages deploy site --project-name lanternbay --branch main --commit-dirty=true

#!/usr/bin/env bash
# Zips the committed kit into projects/playoff-by-committee/fantasy-playoff-by-committee.zip (or the path given).
# deploy.sh runs this; run it by hand to test the download link on a local server.
set -euo pipefail
cd "$(dirname "$0")"
out="${1:-$PWD/projects/playoff-by-committee/fantasy-playoff-by-committee.zip}"
rm -f "$out"
cd projects/playoff-by-committee/kit
git ls-files -z fantasy-playoff-by-committee | xargs -0 zip -q -X "$out"
echo "wrote $out ($(du -h "$out" | cut -f1))"

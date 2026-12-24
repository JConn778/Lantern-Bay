#!/usr/bin/env bash
# Assembles the site into dist/: this repo's committed pages, plus each project in
# sources.json pulled fresh from its own repo's lantern/ folder. A project's page is
# never copied into this repo, so there is one version of it: the one in its repo.
#
# Env (all optional):
#   SOURCES_TOKEN       GitHub token with read access to the source repos (needed in CI;
#                       locally, your normal git credentials are used)
#   LANTERN_BLOCKLIST   newline-separated words that must never be published (names etc.);
#                       kept as a secret so the list itself is never public
#   LANTERN_LOCAL_SRC   folder holding local checkouts named after each repo, to build
#                       from work in progress instead of fetching main
set -euo pipefail
cd "$(dirname "$0")"
root="$PWD"
dist="$root/dist"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

rm -rf "$dist"
mkdir -p "$dist"
# Server functions deployed with the site: this repo's own, plus any a project ships.
fn="$root/dist-functions"
rm -rf "$fn"
cp -R functions "$fn"

# 1. This repo's own committed site files.
git ls-files -z | grep -zv -e '^functions/' -e '^\.github/' -e '^build\.sh$' -e '^deploy\.sh$' -e '^make-kit\.sh$' \
  -e '^sources\.json$' -e '^\.gitignore$' -e '^README\.md$' \
  -e '^PRODUCT\.md$' -e '^DESIGN\.md$' -e '^\.impeccable/' -e '^ISLANDS\.md$' -e '^tools/' \
  | tar --null -T - -cf - | tar -xf - -C "$dist"

# Downloadable kits zipped from committed files.
if [ -f make-kit.sh ] && [ -d "$dist/projects/playoff-by-committee" ]; then
  bash make-kit.sh "$dist/projects/playoff-by-committee/fantasy-playoff-by-committee.zip"
fi

# 2. Each source project.
entries="$work/entries"
: > "$entries"
python3 -c 'import json,sys;[print(s["repo"],s.get("ref","main")) for s in json.load(open("sources.json"))]' |
while read -r repo ref; do
  name="${repo#*/}"
  if [ -n "${LANTERN_LOCAL_SRC:-}" ] && [ -d "$LANTERN_LOCAL_SRC/$name" ]; then
    src="$work/$name"
    cp -R "$LANTERN_LOCAL_SRC/$name" "$src"
  else
    url="https://github.com/$repo.git"
    [ -n "${SOURCES_TOKEN:-}" ] && url="https://x-access-token:${SOURCES_TOKEN}@github.com/$repo.git"
    src="$work/$name"
    if ! git clone -q --depth 1 --branch "$ref" "$url" "$src" 2>/dev/null; then
      echo "::warning::$repo: could not fetch $ref, skipped"; continue
    fi
  fi
  if [ ! -f "$src/lantern/lantern.json" ]; then
    echo "skip $repo: no lantern/ folder on $ref yet"; continue
  fi
  # The project's own build runs first: it may be what creates lantern/site/.
  # A project whose build fails is left out (loudly) so the rest still publish.
  if [ -f "$src/lantern/build.sh" ]; then
    echo "build $repo"
    if ! (cd "$src" && bash lantern/build.sh); then
      echo "::error::$repo: lantern/build.sh failed, project left out of this build"; continue
    fi
  fi
  if [ ! -f "$src/lantern/site/index.html" ]; then
    echo "::warning::$repo: no lantern/site/index.html after its build, skipped"; continue
  fi
  slug="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["slug"])' "$src/lantern/lantern.json")"
  case "$slug" in (*[!a-z0-9-]*|"") echo "::error::$repo: bad slug '$slug'"; exit 1;; esac
  if grep -qxF "$slug" "$work/seen" 2>/dev/null; then echo "::error::$repo: slug '$slug' already used by another source"; exit 1; fi
  echo "$slug" >> "$work/seen"
  if [ -e "$dist/projects/$slug" ]; then
    # A local page with this slug exists; the project's own repo is the source of truth.
    echo "replacing local projects/$slug with the page from $repo"
    rm -rf "$dist/projects/$slug"
  fi
  mkdir -p "$dist/projects/$slug"
  cp -R "$src/lantern/site/." "$dist/projects/$slug/"
  # Optional server pieces: files under lantern/functions/ (self-contained modules, no
  # build step) answer under /projects/<slug>/ on this site, e.g. api/flight-search.js
  # at /projects/<slug>/api/flight-search. A top-level api.js answers all of
  # /projects/<slug>/api/*. They get nothing of their own: only the bindings and
  # secrets set on the Pages project.
  rm -rf "$fn/projects/$slug"
  if [ -d "$src/lantern/functions" ]; then
    mkdir -p "$fn/projects/$slug"
    (cd "$src/lantern/functions" && find . -type f \( -name '*.js' -o -name '*.mjs' \) ! -name '*.test.*' -print0 \
      | tar --null -T - -cf -) | tar -xf - -C "$fn/projects/$slug"
    if [ -f "$fn/projects/$slug/api.js" ]; then
      mkdir -p "$fn/projects/$slug/api"
      mv "$fn/projects/$slug/api.js" "$fn/projects/$slug/api/[[path]].js"
    fi
    echo "  with server functions: $(cd "$fn/projects/$slug" && find . -type f | sed 's|^\./||' | tr '\n' ' ')"
  fi
  rev="$(git -C "$src" rev-parse --short HEAD 2>/dev/null || echo local)"
  python3 - "$src/lantern/lantern.json" "$repo" "$rev" >> "$entries" <<'PY'
import json, sys
meta = json.load(open(sys.argv[1]))
slug = meta["slug"]
entry = {
  "slug": slug,
  "title": meta["title"],
  "blurb": meta["blurb"],
  "cover": f"projects/{slug}/{meta.get('cover', 'cover.png')}",
  "href": f"projects/{slug}/",
  "tags": meta.get("tags", []),
  "date": meta.get("date", ""),
  "source": f"https://github.com/{sys.argv[2]}",
  "rev": sys.argv[3],
}
for key in ("play", "short", "island", "arcade"):
for key in ("play", "short", "island", "table"):
    if meta.get(key): entry[key] = meta[key]
if isinstance(entry.get("table"), dict) and isinstance(entry["table"].get("scan"), str):  # the page the Workbench reads, relative to site/
    entry["table"] = {**entry["table"], "scan": f"projects/{slug}/{entry['table']['scan']}"}
if "island" in entry:  # model asset paths are relative to the project's site/
    entry["island"] = {k: (f"projects/{slug}/{v}" if isinstance(v, str) and k != "kind" else v)
                       for k, v in entry["island"].items()}
if isinstance(meta.get("app"), str):  # where the app itself starts, relative to site/
    entry["app"] = f"projects/{slug}/{meta['app']}"
print(json.dumps(entry))
PY
  echo "added $slug from $repo@$rev"
done

# 3. Merge the gallery list: local entries, then sourced ones, newest first.
python3 - "$dist/projects.json" "$entries" <<'PY'
import json, sys
path, extra = sys.argv[1], sys.argv[2]
items = json.load(open(path))
by_slug = {p["slug"]: p for p in items}
for line in open(extra):
    if not line.strip():
        continue
    src = json.loads(line)
    if src["slug"] in by_slug:
        # A placeholder island for this project already exists: the project's repo
        # supplies the page, cover and text; the placeholder keeps its island model,
        # board name and the keeper's note on the chart unless the repo sets its own.
        local = by_slug[src["slug"]]
        for key in ("short", "island", "note", "arcade"):
        for key in ("short", "island", "note", "table"):
            if key in local and key not in src:
                src[key] = local[key]
        # The card's "Launch the app" link: the repo's own `app` wins; otherwise the
        # placeholder's, which is relative to the project's site/ like the repo's.
        if "app" in local and "app" not in src:
            src["app"] = f"projects/{src['slug']}/{local['app']}"
        if local.get("date"):  # the bay orders islands by first-commit date; keep it
            src["date"] = local["date"]
        local.clear(); local.update(src)
    else:
        items.append(src)
for p in items:  # no page yet (not sourced, no local page): nothing to launch
    if not p.get("href"):
        p.pop("app", None)
items.sort(key=lambda p: p.get("date", ""), reverse=True)
json.dump(items, open(path, "w"), indent=2)
print(f"{len(items)} projects in the gallery")
PY

# 4. Anonymity check: nothing with a blocked word in it is ever published.
# A hit inside a page pulled from a source repo leaves that one project's page out
# (its island keeps the entry committed here) and the rest still publish. A hit
# anywhere else, or one that is still there afterwards, stops the build.
scan() { # prints each file under dist/ holding a blocked word, relative to dist/
  # An entry matches anywhere, even inside a longer word. Written as "word:Name" it
  # matches only as a whole word, so a short name doesn't trip on a longer one.
  while IFS= read -r word; do
    word="$(echo "$word" | xargs)"; [ -z "$word" ] && continue
    w=""
    case "$word" in word:*) word="${word#word:}"; word="$(echo "$word" | xargs)"; w="-w"; [ -z "$word" ] && continue;; esac
    grep -rIli $w -F -- "$word" "$dist" | sed "s|^$dist/||" || true
    # server functions: a project's own counts against that project, the rest are fatal
    grep -rIli $w -F -- "$word" "$fn" | sed "s|^$fn/||" \
      | sed -e 's|^\(projects/[^/]*\)/.*|\1/(server function)|' -e t -e 's|^|functions/|' || true
    # Downloads: check the file names and text inside every zip too.
    while IFS= read -r -d '' z; do
      if unzip -Z1 "$z" | grep -qi $w -F -- "$word" \
         || unzip -p "$z" 2>/dev/null | grep -aqi $w -F -- "$word"; then
        echo "${z#$dist/}"
      fi
    done < <(find "$dist" -name '*.zip' -print0)
  done <<< "$LANTERN_BLOCKLIST" | sort -u
}
if [ -n "${LANTERN_BLOCKLIST:-}" ]; then
  hits="$(scan)"
  if [ -n "$hits" ]; then
    : > "$work/drop"
    fatal=0
    while IFS= read -r f; do
      slug="$(echo "$f" | sed -n 's|^projects/\([^/]*\)/.*|\1|p')"
      if [ -n "$slug" ] && grep -qxF "$slug" "$work/seen" 2>/dev/null; then
        echo "$slug" >> "$work/drop"
      elif [ "$f" != projects.json ]; then # projects.json is rechecked once the pages are out
        echo "::error::a blocked word appears in: $f"; fatal=1
      fi
    done <<< "$hits"
    [ "$fatal" = 0 ] || { echo "Not publishing: blocked words found (the words themselves are not printed)."; exit 1; }
    for slug in $(sort -u "$work/drop"); do
      echo "::warning::$slug: a blocked word appears in the page from its repo, so the page is left out of this build"
      rm -rf "$dist/projects/$slug" "$fn/projects/$slug"
      # put back the page committed here, if there is one
      if [ -n "$(git ls-files "projects/$slug")" ]; then
        git ls-files -z "projects/$slug" | tar --null -T - -cf - | tar -xf - -C "$dist"
      fi
      python3 - "$root/projects.json" "$dist/projects.json" "$slug" <<'PY'
import json, sys
local = {p["slug"]: p for p in json.load(open(sys.argv[1]))}
items = [p for p in json.load(open(sys.argv[2])) if p["slug"] != sys.argv[3]]
if sys.argv[3] in local:
    items.append(local[sys.argv[3]])
for p in items:  # no page yet (not sourced, no local page): nothing to launch
    if not p.get("href"):
        p.pop("app", None)
items.sort(key=lambda p: p.get("date", ""), reverse=True)
json.dump(items, open(sys.argv[2], "w"), indent=2)
PY
    done
    left="$(scan)"
    if [ -n "$left" ]; then
      echo "::error::a blocked word appears in: $(echo "$left" | tr '\n' ' ')"
      echo "Not publishing: blocked words found (the words themselves are not printed)."; exit 1
    fi
  fi
  echo "anonymity check passed"
else
  echo "::warning::LANTERN_BLOCKLIST not set, anonymity check skipped"
fi

# 5. The arcade (arcade/): each cabinet's attract loop is captured from the pages just
# built, after the anonymity check so a page that was left out is never recorded.
# A capture problem only costs the previews, never the build.
if [ -d "$dist/arcade" ] && command -v node >/dev/null 2>&1; then
  node tools/arcade/capture.mjs "$dist" || echo "::warning::arcade: screen capture failed; cabinets fall back to their title cards"
fi

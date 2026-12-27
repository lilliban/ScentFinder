#!/usr/bin/env bash
# Mette sito/dist nel ramo gh-pages (un solo commit, cosi' il repository non cresce ogni notte).
set -euo pipefail
cd "$(dirname "$0")/.."
test -s sito/dist/index.html && test -s sito/dist/dati/profumi.json
touch sito/dist/.nojekyll
export GIT_INDEX_FILE="$(git rev-parse --absolute-git-dir)/indice-sito"
rm -f "$GIT_INDEX_FILE"
git --work-tree=sito/dist add -A -f .
commit=$(git commit-tree "$(git write-tree)" -m "Sito")
rm -f "$GIT_INDEX_FILE"
git push --force origin "$commit:refs/heads/gh-pages"

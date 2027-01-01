#!/usr/bin/env bash
# Fetches and prepares the three libraries beside this repository, where the code sample tests look for them.
# Uses the branch named in $1 when a library has it, and the default branch otherwise.
# Usage: scripts/fetch-libraries.sh [branch] [folder]
set -euo pipefail

branch="${1:-}"
folder="${2:-$(cd "$(dirname "$0")/../.." && pwd)}"

for name in NodeJS Python PHP; do
  url="https://github.com/SandipGhimire/Nepali-Date-Library-$name.git"
  options=()
  if [ -n "$branch" ] && git ls-remote --exit-code --heads "$url" "refs/heads/$branch" > /dev/null; then
    options=(--branch "$branch")
  fi
  git clone --quiet --depth 1 "${options[@]}" "$url" "$folder/$name"
  echo "$name: $(git -C "$folder/$name" log -1 --format='%h %s')"
done

(cd "$folder/NodeJS" && pnpm install --frozen-lockfile && pnpm run build)
composer install --no-dev --no-interaction --quiet --working-dir="$folder/PHP"

#!/usr/bin/env bash
# Starts a TestFlight build, but only from exactly what is on GitHub's `staging` branch.
#
# EAS builds whatever is in this folder, not what is on GitHub. A copy that wasn't pulled (or has local
# edits) silently produces an old or unreviewed app: builds 9–11 (2026-12-01) were made from the #92
# merge while #95–#104 were already merged. So this refuses to start unless:
#   1. this copy is on the `staging` branch,
#   2. nothing is changed or new (uncommitted or untracked files would be uploaded too), and
#   3. it is at exactly the same commit as GitHub's `staging` (not behind, not ahead).
#
# Usage, from anywhere in the repo:  pnpm build:testflight            (extra args go to eas build,
#                                    pnpm build:testflight --auto-submit   e.g. --auto-submit)
set -euo pipefail

BRANCH="staging"
root=$(git rev-parse --show-toplevel)
cd "$root"

fail() {
  printf '\n✋ Not building: %s\n\n' "$1" >&2
  exit 1
}

current=$(git rev-parse --abbrev-ref HEAD)
[ "$current" = "${BRANCH}" ] || fail "this copy is on '$current'. Run: git checkout ${BRANCH} && git pull"

if [ -n "$(git status --porcelain)" ]; then
  git status --short >&2
  fail "there are uncommitted or new files (listed above). EAS would build them too. Commit, stash or remove them first."
fi

echo "Checking GitHub's ${BRANCH}…"
git fetch --quiet origin "${BRANCH}" || fail "couldn't reach GitHub to compare with origin/${BRANCH}. Check your connection."
local_sha=$(git rev-parse HEAD)
remote_sha=$(git rev-parse "origin/${BRANCH}")
if [ "$local_sha" != "$remote_sha" ]; then
  behind=$(git rev-list --count "HEAD..origin/${BRANCH}")
  ahead=$(git rev-list --count "origin/${BRANCH}..HEAD")
  [ "$behind" -gt 0 ] && fail "this copy is $behind commit(s) behind GitHub's ${BRANCH}. Run: git pull"
  fail "this copy has $ahead commit(s) that aren't on GitHub's ${BRANCH}. Builds come only from merged code."
fi

echo "✓ Building $(git log --oneline -1 HEAD)"
# TESTFLIGHT_DRY_RUN=1 runs the checks only (used to test this script).
[ "${TESTFLIGHT_DRY_RUN:-}" = "1" ] && { echo "(dry run: not starting the build)"; exit 0; }
cd apps/mobile
exec npx eas-cli@latest build --profile testflight --platform ios "$@"

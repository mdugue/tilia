#!/usr/bin/env bash
# The checks a change has to pass before it is called done; CI runs this
# script too (qa.yml).
# Works from a fresh clone with Bun installed and needs no services.
# Left to CI because they take too long here: the end-to-end tests
# (`bun run e2e`) and the tests of the desktop shell (`cargo test`).
set -euo pipefail
cd "$(dirname "$0")/.."

step() {
  echo
  echo "== $1"
  shift
  "$@"
}

command -v bun > /dev/null || {
  echo "check.sh: bun is not installed" >&2
  exit 1
}

# tree-utile is a private git dependency; without TREE_UTILE_TOKEN this is a no-op.
step "Install" sh -c 'sh scripts/tree-utile-auth.sh && bun install --frozen-lockfile'
step "Format" bun fmt --check
step "Typecheck" bun check
step "Lint" bun run lint
step "Tests" bun run test
step "Build web" bun run --filter @urahn/web build
step "Build desktop frontend" bun run --filter @urahn/desktop build
step "Build atelier" bun run --filter @urahn/atelier build
step "Build site" bun run --filter @urahn/site build

echo
echo "check.sh: all checks passed"

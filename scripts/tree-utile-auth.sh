#!/bin/sh
# tree-utile is a private repository and a git dependency of packages/core.
# bun fetches it with git, so git needs a token wherever no SSH key or
# credential helper is set up (GitHub Actions, Vercel). Without
# TREE_UTILE_TOKEN this does nothing, which is right on a developer machine.
set -eu

if [ -z "${TREE_UTILE_TOKEN:-}" ]; then
  exit 0
fi

target="https://x-access-token:${TREE_UTILE_TOKEN}@github.com/mdugue/tree-utile"
for source in \
  "ssh://git@github.com/mdugue/tree-utile" \
  "git@github.com:mdugue/tree-utile" \
  "https://github.com/mdugue/tree-utile"; do
  git config --global --add "url.${target}.insteadOf" "${source}"
done

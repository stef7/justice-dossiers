#!/bin/sh
# Git guard rails for Claude sessions. `check` and `pre-push` do nothing outside Claude (CLAUDECODE unset).
#   set         owner as author, Claude as committer
#   check       pre-commit: refuse a Claude commit with any other identity
#   pre-push    refuse a Claude push to main, however the push was written
set -eu

case "${1:-}" in
  set)
    git config --local author.name stef7
    git config --local author.email 1480673+stef7@users.noreply.github.com
    git config --local committer.name Claude
    git config --local committer.email noreply@anthropic.com
    ;;
  check)
    [ -n "${CLAUDECODE:-}" ] || exit 0
    case "$(git var GIT_AUTHOR_IDENT) | $(git var GIT_COMMITTER_IDENT)" in
      "stef7 <1480673+stef7@users.noreply.github.com>"*"| Claude"*"<noreply@anthropic.com>"*) ;;
      *) echo "Claude commits need stef7 as author and Claude as committer: sh scripts/claude-git.sh set" >&2; exit 1 ;;
    esac
    ;;
  pre-push)
    [ -n "${CLAUDECODE:-}" ] || exit 0
    while read -r _ _ remote_ref _; do
      [ "$remote_ref" != refs/heads/main ] || { echo "Claude may not push to main: open a pull request." >&2; exit 1; }
    done
    ;;
  *) echo "usage: $0 set | check | pre-push" >&2; exit 2 ;;
esac

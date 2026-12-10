# Project notes for coding agents

- Never push to `main` and never merge a pull request. Push a branch and open a pull request; the owner merges. Force-pushing your own branches is allowed. `.claude/settings.json` enforces this.
- Commits from Claude sessions: `stef7` is the author and `Claude` is the committer (`sh scripts/claude-git.sh set`). Name your full model in the trailer, e.g. `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Few, small pull requests made of thin commits: a small foundation first, then one small pull request per piece of work. Each commit is one discrete change, in a logical order, so each can be reviewed in turn. Its message says what changed and why.
- Keep the repository generic. Never commit a deployed address (a `workers.dev` subdomain or any other hostname), an account or resource ID, or any real name, reference or record, whether in code, config, tests, examples, commit messages or pull requests. Use placeholders such as `example.com`. Real content lives only in the database.
- Use Australian spelling in prose.

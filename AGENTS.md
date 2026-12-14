# Project notes for coding agents

- Never push to `main` and never merge a pull request. Push a branch and open a pull request; the owner merges. Force-pushing your own branches is allowed. `.claude/settings.json` and a pre-push hook enforce this.
- Commits from Claude sessions: `stef7` is the author and `Claude` is the committer (`sh scripts/claude-git.sh set`). Name your full model in the trailer, e.g. `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. A commit hook refuses any other identity.
- Few, small pull requests made of thin commits: a small foundation first, then one small pull request per piece of work. Each commit is one discrete change, in a logical order, so each can be reviewed in turn. Its message says what changed and why.
- Don't hard-wrap sentences in prose in pull request descriptions, issue bodies, issue comments or review comments.
  GitHub renders each newline in those fields as a line break, so text wrapped at a column width comes out ragged.
  Write one sentence per line instead, however long that line gets, and check the rendered result after posting.
  This gives each sentence equal emphasis by starting at the left margin, and balances GitHub's hard-wrap behaviour against long lines being awkward in some text editors.
  This applies to bodies passed via `--body`, `--body-file`, or a heredoc just as much as to text typed into the web UI.
  Hard-wrapping markdown files committed to a repository is a different matter and stays fine.
- Write for any coding agent, not only Claude.
  Shared rules and notes go in `AGENTS.md`, which most agents read.
  Don't commit a `CLAUDE.md` or any other one-tool instruction file: `.gitignore` blocks `CLAUDE.md`, so Claude Code falls back to `AGENTS.md`.
  In instructions, docs, settings and scripts, say "agent" rather than "Claude", and make a rule or guard work for any agent where it can.
  Name a specific tool only where something really applies to that tool alone, such as a commit trailer or a tool's own settings file.
  Don't make the owner depend on one agent or vendor: keep setup, scripts and guards usable by any agent, or by a person working alone, and explain what you did well enough that they could do it next time.
- Keep the repository generic. Never commit a deployed address (a `workers.dev` subdomain or any other hostname), an account or resource ID, or any real name, reference or record, whether in code, config, tests, examples, commit messages or pull requests. Use placeholders such as `example.com`. Real content lives only in the database.
- Run `pnpm check` before committing. It must pass.
- Lint and format with Oxlint and Oxfmt, not ESLint or Prettier.
- Type check with `pnpm typecheck` (TypeScript 7). `typescript` 5.x stays installed for Next.js and Payload.
- Never loosen access rules: every collection is private unless a task says otherwise.
- Keep version history on for every collection that holds case data, with `maxPerDoc: 0` (keep all).
- The app name lives only in `package.json` and `wrangler.jsonc`. Do not write the repository name anywhere.
- Generated files, never hand-edited: `src/payload-types.ts`, `cloudflare-env.d.ts`, `src/app/(payload)/`. Migrations in `src/migrations/` are generated too, with only the fixes below.
- After changing a collection: `pnpm generate:types`, then `pnpm payload migrate:create`.
- Read every generated migration that rebuilds a table (`__new_<table>`), and fix two things by hand: the copy must not select columns the old table lacks (SQLite reads a missing name as text), and the migration must call `keepLinkedRows` from `src/db/keepLinkedRows.ts` around the rebuild. D1 ignores `PRAGMA foreign_keys=OFF`, so dropping the old table would otherwise delete or empty every linked row. Test it on a local database that already holds linked rows.
- Use Australian spelling in prose.
- Loading real case data into the app: follow the `load-case` skill (`.claude/skills/load-case/`). It checks the case against the schema first and writes nothing without the owner's OK on each batch.
- The connector serves the skills in `.claude/skills/` to assistants (the MCP skills extension), built into the app from the files here. A new skill, or a new file in one, also goes in the list in `src/connector/skills.ts`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Dossiers

A private, structured record of cases: matters, sources, deadlines and the links between them.
Built on [Payload](https://payloadcms.com) and deployed to Cloudflare Workers, D1 and R2.

## Principles

- **Every write is validated.** A record with a missing or invalid value is refused, whether it
  comes from the admin screen, the API or an AI connector.
- **History is kept.** Every collection that holds case data keeps a version on every change.
- **Private by default.** Nothing is readable without signing in.
- **Each fact once.** Records link to each other instead of repeating details.

## Commands

| Command           | What it does                                               |
| ----------------- | ---------------------------------------------------------- |
| `pnpm install`    | Install dependencies and git hooks                         |
| `pnpm dev`        | Run locally at http://localhost:3000 with a local database |
| `pnpm check`      | Format check, lint, type check and tests                   |
| `pnpm format`     | Format every file (Oxfmt)                                  |
| `pnpm lint`       | Lint (Oxlint)                                              |
| `pnpm typecheck`  | Type check (TypeScript 7, native)                          |
| `pnpm test`       | Tests (Vitest) against a throwaway local database          |
| `pnpm run deploy` | Run migrations, then build and deploy to Cloudflare        |

First run: copy `.env.example` to `.env` and set `PAYLOAD_SECRET` (`openssl rand -hex 32`).

## Deploying

Every push to `main` deploys to Cloudflare once the checks pass. The database and file bucket
are found by name, and created on the first deploy, so no resource ID is stored anywhere.

The deploy needs these repository secrets (Settings, Secrets and variables, Actions):

| Secret                                                           | What it is                                                                                  |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`                                           | An API token with Account permissions: Workers Scripts, D1 and Workers R2 Storage, all Edit |
| `CLOUDFLARE_ACCOUNT_ID`                                          | The Cloudflare account to deploy to                                                         |
| `PAYLOAD_SECRET`                                                 | A long random string (`openssl rand -hex 32`)                                               |
| `CLOUDFLARE_ACCESS_CLIENT_ID`, `CLOUDFLARE_ACCESS_CLIENT_SECRET` | A Cloudflare Access service token allowed by the app's Access policy                        |

Put Cloudflare Access in front of the app before its first visit: the first account created
becomes the owner.

## Connecting an assistant

The connector lives at `/api/mcp`. It accepts either of two sign-ins:

- **Cloudflare Access sign-in (for claude.ai and other OAuth clients).** Turn on managed OAuth
  for the app's Access application, and set two Worker secrets: `ACCESS_TEAM_DOMAIN` (the team
  domain, e.g. `team.cloudflareaccess.com`) and `ACCESS_AUD` (the application's AUD tag). The
  connector then acts as the account whose email Access signed in. That account still needs a
  connector key (API Keys in the admin), which sets what the connector may do; the key itself is
  never pasted anywhere.
- **A connector key** sent as `Authorization: Bearer <key>`, for clients that can send headers.
  Behind Access, such a client also needs an Access service token.

## Git hooks

[Lefthook](https://lefthook.dev) formats and lints staged files on commit, and runs the type
check and tests on push. Skip once with `LEFTHOOK=0 git commit ...`.

## Names

The app is called `dossiers` in exactly two files: `package.json` (`name`) and `wrangler.jsonc`
(Worker, D1 database and R2 bucket). The repository's own name appears nowhere in the code, so
the repository can be renamed freely.

## Two TypeScripts

`typescript` (5.x) is what Next.js and Payload load. `typescript7` is the native compiler, used
only by `pnpm typecheck` because it is far faster. Remove the split once Next.js and Payload
support TypeScript 7 directly.

<img width="2560" height="1280" alt="justice-dossiers" src="https://github.com/user-attachments/assets/194078d5-d1d0-47eb-9dab-a63ede24730b" />

# Justice Dossiers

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

## Signing in

In production, Cloudflare Access is the only way in. There is no password screen: the app checks
the token Access adds to every request and opens the account with the email it names. Set two
Worker secrets: `ACCESS_TEAM_DOMAIN` (the team domain, e.g. `team.cloudflareaccess.com`) and
`ACCESS_AUD` (the Access application's AUD tag). Without them, nobody can sign in.

Passing Access is not enough on its own. To let someone in, add them to the Access policy, then
add an account with their email (Users, no password needed) and give it the cases they may see.

Development and tests run without Access, so they keep email and password. The first account,
created on Payload's first-user screen, becomes the owner; that screen needs a password, so
create the owner before switching a fresh install to production.

## Connecting an assistant

The connector lives at `/api/mcp`. Each connector sends a key, which decides what it may do:

1. In the admin, open API Keys, add a key, tick **Enable API Key** and the permissions this
   connector should have, and copy the key. Unticking Enable API Key deletes the key.
2. In claude.ai, add a custom connector with the app's `/api/mcp` address, sign-in method OAuth,
   and a header `x-api-key` set to the key.

claude.ai signs in through Access's managed OAuth (turn it on in the Access application, with
dynamic client registration). The connector acts as the person Access signed in, with the
permissions of the key they sent, and refuses a key that belongs to someone else. Claude Code
picks up connectors added in claude.ai.

A script with no browser uses an Access service token instead of OAuth, plus the same `x-api-key`
header; it acts as the key's owner. Without Access, as in development, the key alone decides, as
`x-api-key` or `Authorization: Bearer`.

### Uploading files through the connector

`attachFile` stores a file of up to 1 MiB sent as base64. For larger files, up to 50 MB,
`requestUpload` returns a 15-minute link that uploads one exact file (checked by size and SHA-256)
with a `PUT`, from a code sandbox or a terminal.

The `PUT` must get past Access. From somewhere that already passes Access, such as a Claude Code
cloud environment whose network proxy adds an Access service token, nothing more is needed. For
anywhere else, such as claude.ai's code sandbox, give the Access application a **Bypass** policy
for the path `/api/uploads/*` only, and allow the sandbox to reach the app's address (Settings,
Capabilities). The path accepts nothing without a valid signed link, and answers anything else
with 404, so the link alone carries the authority either way.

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

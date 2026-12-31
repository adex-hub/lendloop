# Commands

Run these from the project folder. Convex commands use your own development
database unless you add `--prod`, which means the live one.

## Every day

Run each in its own terminal, then open http://localhost:3000:

```bash
npx convex dev
```

```bash
npm run dev
```

`convex dev` sends backend changes to Convex each time you save. If the app says
a function is missing, it is probably not running.

## Admins

Nobody can become an admin through the app. It takes one of these commands, so
only people with access to the Convex project can do it.

1. Find the person's `_id`. They must have signed in once.

   ```bash
   npx convex data users
   ```

2. Make them an admin:

   ```bash
   npx convex run users:setRole '{"userId": "PASTE_ID", "role": "admin"}'
   ```

   Or back to a normal user:

   ```bash
   npx convex run users:setRole '{"userId": "PASTE_ID", "role": "user"}'
   ```

The Admin link appears or disappears by itself, with no need to sign in again.
Being a Trusted Lender is separate: an admin sets it in the app, under
Admin > Members.

The live site has its own users with their own ids, so run both steps there too:

```bash
npx convex data users --prod
```

```bash
npx convex run --prod users:setRole '{"userId": "PASTE_ID", "role": "admin"}'
```

## Demo data

Add demo neighbors, tools and requests around one account, or start them again
with fresh dates. This undoes anything done with the earlier demo data:

```bash
npx convex run demo:seed '{"userId": "PASTE_ID"}'
```

Remove all of it, including requests real people made for demo tools:

```bash
npx convex run demo:clear
```

## n8n

[automations.md](automations.md) covers the first setup. After that:

| To | Run |
| --- | --- |
| Start n8n, then open http://localhost:5678 | `docker compose --project-directory n8n up -d` |
| Start it with a public address for Convex | `docker compose --project-directory n8n --profile tunnel up -d` |
| Stop everything, keeping your data | `docker compose --project-directory n8n --profile tunnel stop` |
| See what came of each message | `npx convex data automationEvents` |

## The live site

[deploy.md](deploy.md) covers the first setup. After that, merging to `main`
updates the site and the live backend.

| To | Run |
| --- | --- |
| Sign the AWS tool in again | `aws login` |
| Put the current folder online without merging | `aws amplifygen3 deploy --env production` |
| See which settings the site has | `aws amplifygen3 var list --env production` |
| Watch the live backend | `npx convex logs --prod` |
| Open the live n8n at http://localhost:5679 | `ssh -N lendloop-n8n` |

## Look at the data and logs

| To | Run |
| --- | --- |
| Open the Convex dashboard | `npx convex dashboard` |
| List the tables | `npx convex data` |
| See the newest rows of one table | `npx convex data loans --limit 10` |
| Watch what the backend is doing | `npx convex logs` |

## Settings and keys

Next.js reads `.env.local`. Convex runs on its own servers and cannot see that
file, so its settings are set by command. Never commit or share either.

| To | Run |
| --- | --- |
| See which Convex settings exist, without their values | `npx convex env list --names-only` |
| Add or change one; it asks for the value | `npx convex env set NAME` |
| Remove one | `npx convex env remove NAME` |

## Before you commit

| To | Run |
| --- | --- |
| Check types | `npm run typecheck` |
| Check for common mistakes | `npm run lint` |
| Run the backend tests | `npm test` |
| Run the tests again on every save | `npm run test:watch` |
| Format the app code | `npx prettier --write src` |
| Try the production build | `npm run build` |

Commit messages need a type, or a Git hook rejects them:

| Type | For | Example |
| --- | --- | --- |
| `feat` | Something new | `feat: add borrow requests` |
| `fix` | A bug | `fix: keep the first day when picking the last` |
| `refactor` | Same behaviour, better code | `refactor: share the row layout` |
| `docs` | Documentation | `docs: list the commands` |
| `test`, `build`, `ci`, `chore` | Tests, packages, GitHub checks, upkeep | `build: add date-fns` |

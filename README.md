# LendLoop

A neighborhood tool-lending board. Neighbors list tools they are willing to lend
and ask to borrow from each other. LendLoop tells them when a request changes and
reminds borrowers when a tool is late.

**Try it: https://lendloop.amplify.app.** The home page is public; sign in with
Google or an email address to lend or borrow.

- [How it fits together](#how-it-fits-together)
- [Setup](#setup) and [settings](#settings)
- [Security decisions](#security-decisions)
- [Data we chose not to keep](#data-we-chose-not-to-keep)
- [When something fails](#when-something-fails)
- [What would change for production](#what-would-change-for-production)

## How it fits together

```mermaid
flowchart LR
  browser["Browser<br/>Next.js app"]
  clerk["Clerk<br/>who you are"]
  convex["Convex<br/>data and every rule"]
  n8n["n8n<br/>passes messages on"]
  discord["Discord channel"]

  browser -->|sign in| clerk
  browser -->|"reads and changes, with Clerk's token"| convex
  convex -->|"signed: a request changed"| n8n
  n8n -->|"signed: which loans are late?"| convex
  n8n -->|"signed: reminder sent or failed"| convex
  n8n --> discord
```

**Convex makes every decision.** It checks who is calling, who may approve a
loan, whether the dates are free and which loans are late. The app only decides
what to show, and n8n only passes messages on, so neither can break a rule.

| Part | Does | Live version runs on |
| --- | --- | --- |
| Next.js (App Router) | The screens | AWS Amplify |
| Clerk | Sign-in | Clerk |
| Convex | Database, permissions and lending rules | Convex |
| n8n | Request notifications, daily reminders, error alerts | Docker on a small AWS Lightsail server |

A borrow request and the loan it becomes are one row that moves through stages:

- `pending` becomes `approved`, `declined` or `cancelled`.
- `approved` becomes `returned`, or `cancelled` if the loan has not started.

Each change also adds a row to the loan's history and queues its notification,
all in one transaction. So a change is never saved without its history, and no
message goes out about a change that was not saved.

## Setup

You need free [Convex](https://convex.dev) and [Clerk](https://clerk.com)
accounts, and Node 22 or later.

1. Install packages and create a Convex project. The first push stops because
   `CLERK_FRONTEND_API_URL` is not set yet; step 3 fixes that.

   ```bash
   npm install
   npx convex dev --once
   ```

2. In Clerk, activate the
   [Convex integration](https://dashboard.clerk.com/apps/setup/convex) and copy
   the Frontend API URL it shows. Then, under Sessions > Claims, keep what is
   there and add the two names. Without them everyone is called "Neighbor".

   ```json
   {
     "given_name": "{{user.first_name}}",
     "family_name": "{{user.last_name}}"
   }
   ```

3. Tell Convex which Clerk app to trust:

   ```bash
   npx convex env set CLERK_FRONTEND_API_URL https://your-app.clerk.accounts.dev
   ```

4. Add the two Clerk keys to `.env.local`; `.env.example` lists the names.

5. Run these in two terminals, then open http://localhost:3000:

   ```bash
   npx convex dev
   npm run dev
   ```

Everything else you may need to run, such as making someone an admin, is in
[docs/commands.md](docs/commands.md).

**n8n is optional.** Without it the app works and sends no messages. To add it,
follow [docs/automations.md](docs/automations.md), which starts n8n from
[n8n/docker-compose.yml](n8n/docker-compose.yml) and loads the three
[exported workflows](n8n/workflows).

**To put it online,** follow [docs/deploy.md](docs/deploy.md).

### Demo data

An empty board is hard to try out. This adds six neighbors, about 30 tools and
some requests around your account, so you can approve, decline and return things
yourself. Sign in once first, then copy your `_id` from the first command:

```bash
npx convex data users
npx convex run demo:seed '{"userId": "..."}'
```

Everything it adds says "demo". Nobody is behind those neighbors, so they never
answer. Dates count from the day you run it; run it again to refresh them. To
remove it all, along with any requests made for demo tools:

```bash
npx convex run demo:clear
```

## Settings

Each one lives only where it is used. No secret is in the code or in the exported
workflows.

| Setting | Where it goes | Secret | What it is |
| --- | --- | --- | --- |
| `CONVEX_DEPLOYMENT` | `.env.local` | No | Your development backend. `npx convex dev` writes it |
| `NEXT_PUBLIC_CONVEX_URL` | `.env.local` | No | The backend's address. `npx convex dev` writes it |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `.env.local` | No | Which Clerk app to sign in with |
| `CLERK_SECRET_KEY` | `.env.local` | **Yes** | Clerk's server key |
| `CLERK_FRONTEND_API_URL` | Convex | No | The Clerk app whose tokens Convex accepts |
| `AUTOMATION_SECRET` | Convex, and n8n's credentials | **Yes** | Signs every call between Convex and n8n. Optional |
| `N8N_WEBHOOK_URL` | Convex | No | Where Convex sends notifications. Optional |
| Discord webhook URL | n8n's credentials | **Yes** | Lets n8n post in the channel |
| `CONVEX_SITE_URL` | `n8n/.env` | No | The address n8n calls, ending in `.site` |
| `TIMEZONE` | `n8n/.env` | No | Reminders go out at 9:00 here |

The live site also has `CONVEX_DEPLOY_KEY`, a secret that lets Amplify update the
live backend. The n8n server has two more settings, `COMPOSE_FILE` and `N8N_HOST`;
see [Run it on a server](docs/automations.md#run-it-on-a-server).

## Security decisions

- **Permissions are checked in Convex, not only in the app.** Every function
  that needs an account starts by finding the caller from their verified token.
  Nobody can pass in someone else's id. Hiding a button is a courtesy, never the
  protection.
- **Admins get only what they need.** They can remove any listing, see all loans
  and mark a Trusted Lender. They cannot approve, cancel or return other people's
  loans.
- **Nobody can become an admin through the app.** It takes a command from
  someone with access to the Convex project.
- **Other people's loans stay private.** If you try to approve or cancel a loan
  you are not part of, the answer is "not found", as if it did not exist. "Not
  allowed" would confirm that the loan is real.
- **Only the owner can mark a tool returned.** Otherwise a late borrower could
  stop the reminders and keep the tool.
- **Two people can't book the same days.** The dates are checked again on
  approval. Convex runs changes as if one after another, so two approvals at the
  same moment cannot both pass.
- **Calls between Convex and n8n are signed both ways.** Each carries an
  HMAC-SHA256 signature of its purpose, time and body. Changed, forged and
  misdirected calls are refused, and so is anything over five minutes old.
- **The n8n editor is never public.** The live server lets through one address,
  the one Convex calls, and answers "not found" to the rest.
- **Names can't misuse the Discord channel.** n8n strips the meaning from
  formatting and `@` in names, so a tool called "@everyone" tags nobody.
- **One person can't flood the others with messages.** You can make 10 borrow
  requests in a row. After that, you can make one more every 6 minutes. For
  listing tools, it is 20 in a row, then one more every 3 minutes.
- **Other sites can't embed LendLoop,** so none can trick someone into clicking a
  hidden Approve button.

The backend tests cover these rules by trying to break them: as the wrong person,
signed out, and with bad signatures.

## Data we chose not to keep

- **No email or phone number.** Clerk has the email, for signing in. LendLoop
  stores a first name and last initial, such as "Ada L.", and the id Clerk uses
  for the account.
- **No photos.** Listings use a fixed set of drawings, so there are none to
  moderate, and none that give away where they were taken.
- **The public page shows only a tool's name and category.** A validator on that
  query rejects any other field, so an owner's details can't slip in later.
- **Neighbors see when a tool is booked, not by whom.** Only the owner, the
  borrower and admins see that.
- **n8n gets only what goes in the message:** names, the tool, the dates and what
  happened. It also gets the id of the change or loan, to report back. It deletes
  its record of past runs after a week.

## When something fails

- **n8n or Discord is down.** n8n tries Discord three times. For a notification,
  Convex also tries n8n up to six times over about an hour. A failed reminder is
  tried again in the next day's run.
- **The same result arrives twice.** Each notification, and each loan's reminder
  for the day, has its own key. Repeating it saves one row.
- **A run fails for good.** An error workflow posts it to Discord, n8n lists it
  under Executions, and Convex records it. The loan then shows "Reminder failed
  yesterday", for example.

A message can, rarely, arrive twice: if Discord accepts it but Convex never hears
so, Convex sends it again. The other choice was to lose some, which is worse for a
reminder. More on this is in
[docs/automations.md](docs/automations.md#how-it-stays-safe-and-reliable).

## What would change for production

**Before real neighbors rely on it:**

1. **Private messages.** Everyone in the Discord channel sees every message. Send
   each person an email instead, and look up the address in Clerk when sending,
   so LendLoop still doesn't store it.
2. **A way to arrange the pickup.** Neighbors can't contact each other yet. Share
   a contact detail or open a chat only once a request is approved.
3. **Clerk's production version,** which needs a domain. The live site uses the
   development version, limited to 100 users. The domain would also replace
   sslip.io, the free service that gives the n8n server its web address.
4. **Deleting an account.** There is no way to do it, and loan history is kept
   forever. Both need a rule and a button.

**To run it with confidence:**

5. **Watch it from outside.** Error alerts use Discord too, so they go quiet when
   it is down. Add error tracking and an uptime check that don't depend on it.
6. **Back up n8n and deploy it automatically.** The server has no backups, and
   changes to `n8n/` are copied over by hand.
7. **Change the shared secret without a gap.** Today both sides must change at
   once. Accept the old and the new one for a short time.
8. **Record what admins do.** Marking a Trusted Lender does not save who did it,
   and neither does removing a listing that nobody has asked to borrow.
9. **Test the screens.** Only the backend has automated tests.

**To grow:**

10. **Page through the longer lists.** Browse and the admin lists already load as
    you scroll. My listings and both request lists stop at 200, and the public
    page at 100.
11. **Send more than 100 reminders a day.** Each daily run handles the 100
    longest overdue.

## Checks

These need no accounts or keys:

```bash
npm install
npm run typecheck
npm run lint
npm test
```

They also run on GitHub for every pull request and every push to `main`.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org),
such as `feat: add borrow requests`. A Git hook rejects anything else.

## Where things are

- `convex/schema.ts`: the tables and why they look the way they do
- `convex/*.ts`: functions the app can call, grouped by who uses them
- `convex/http.ts`: the two addresses n8n calls
- `convex/lib/`: shared rules (sign-in and admin checks, dates, bookings, limits)
- `convex/auth.config.ts`: which sign-in provider the backend trusts
- `src/app/`: the routes; everything under `(member)` needs a sign-in
- `src/components/`: the screens and the pieces they share
- `src/lib/`: dates, loan stages, error messages and small hooks
- `n8n/`: Docker setup and the exported workflows
- `docs/`: [commands](docs/commands.md), [n8n](docs/automations.md),
  [putting it online](docs/deploy.md) and [what is left](docs/todo.md)

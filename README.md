# LendLoop

A neighborhood tool-lending board: list tools you are willing to lend, and
request to borrow from your neighbors.

Requests and overdue loans also send messages through n8n; see
[docs/automations.md](docs/automations.md). [docs/todo.md](docs/todo.md) lists
what is left.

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

The app works without n8n and then sends no messages. To add it, follow
[docs/automations.md](docs/automations.md).

## Demo data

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

## Put it online

The website runs on AWS Amplify, next to a live Convex deployment. Follow
[docs/deploy.md](docs/deploy.md).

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
- `convex/lib/`: shared rules (sign-in and admin checks, dates, bookings)
- `convex/auth.config.ts`: which sign-in provider the backend trusts
- `src/app/`: the routes; everything under `(member)` needs a sign-in
- `src/components/`: the screens and the pieces they share
- `src/lib/`: dates, loan stages, error messages and small hooks
- `n8n/`: Docker setup and the exported workflows

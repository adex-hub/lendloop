# Put LendLoop online

| Part | Runs on |
| --- | --- |
| Website | AWS Amplify, free Basic plan |
| Database and backend | Convex, a live deployment separate from the development one |
| Sign-in | Clerk's development instance, until there is a domain (see [Limits](#limits)) |

Merging to `main` updates both the website and the backend.

## Before you start

- An [AWS account](https://aws.amazon.com/free/), with multi-factor sign-in
  turned on.
- The AWS command line tool. `aws login` opens your browser to sign in.

  ```bash
  brew install awscli
  ```

  ```bash
  aws login
  ```

  Check that it knows Amplify. If not, run `brew upgrade awscli`.

  ```bash
  aws amplifygen3 help
  ```

## 1. Prepare the live backend

1. In the Convex dashboard, open the project's production deployment. Under
   Settings > General, generate a **production deploy key**. Keep the page open
   for step 2.

2. Tell the live backend which Clerk app to trust. Use the same address as in
   development:

   ```bash
   npx convex env set --prod CLERK_FRONTEND_API_URL https://your-app.clerk.accounts.dev
   ```

## 2. Create the app on Amplify

1. Create it. Nothing is built yet.

   ```bash
   aws amplifygen3 create
   ```

   This may rewrite `amplify.jsonc` and drop its comments. If it does, undo that
   with `git restore amplify.jsonc`.

2. Add the settings. The two secrets are asked for without being shown.

   ```bash
   aws amplifygen3 var set CONVEX_DEPLOY_KEY --secret --env production
   ```

   ```bash
   aws amplifygen3 var set CLERK_SECRET_KEY --secret --env production
   ```

   ```bash
   aws amplifygen3 var set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY pk_test_YOUR_KEY --env production
   ```

   `NEXT_PUBLIC_CONVEX_URL` is not needed: the build fills it in.

3. Connect GitHub, so that every merge to `main` goes live. If AWS cannot see
   the repository yet, the command explains how to allow it.

   ```bash
   aws amplifygen3 app edit --git https://github.com/adex-hub/lendloop --git-branch main
   ```

4. Build only `main`. Otherwise every branch is built too, which uses up the
   free allowance and fails, because previews have no keys.

   ```bash
   aws amplifygen3 env edit --env preview --git-branch ""
   ```

5. Put it online. The command prints the address.

   ```bash
   aws amplifygen3 deploy --env production
   ```

## 3. Check it

1. Open the address, sign in and list a tool.
2. Make yourself an admin on the live site: see [commands.md](commands.md#admins).
3. Sign in as a second person in a private window. Borrow the tool, approve it
   and mark it returned.

The live database starts empty. Demo data can be added with
`npx convex run --prod demo:seed '{"userId": "PASTE_ID"}'`.

## Limits

- **The free plan pauses instead of charging.** Basic includes 5 vCPU-hours a
  month, builds included. When a limit is reached, that part of the site stops
  until next month.
- **The AWS account can expire.** On AWS's own Free plan, the account is
  suspended after six months or when its credits run out, unless it is upgraded.
- **Sign-in is Clerk's development version,** because the live version needs a
  domain you own. It allows up to 100 users. Development and the live site share
  the same sign-ins, but not the same data.
- **Long addresses are blocked.** Amplify's firewall refuses addresses with more
  than 2,048 characters after the `?`, and Clerk's development version can return
  people to one. So the app has no `clerkMiddleware()`, and Google sign-in opens
  in a popup. The middleware is not needed: Clerk runs in the browser, and every
  Convex function checks who is calling.
- **No messages from the live site yet.** n8n runs on one computer and serves the
  development backend. The live site works without it.
- **Tool pages are slightly slower than they could be.** Amplify renders them on
  each visit, instead of sending the ready-made part first.

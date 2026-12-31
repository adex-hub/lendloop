# Automations with n8n

n8n sends the notifications and reminders. LendLoop makes every decision, such
as who may approve a loan and which loans are late; n8n only passes messages on.

| Workflow | Starts when | Does |
| --- | --- | --- |
| Request notification | Convex calls it after a request is made, approved, declined, cancelled or returned | Checks the signature, then posts to Discord |
| Overdue reminders | Every day at 9:00 | Asks Convex which loans are late, reminds each borrower, reports back |
| Errors | One of the other two fails | Posts what broke |

## Set it up

You need Docker Desktop running and a Discord server of your own.

1. **Settings.** Copy the example, then fill in your Convex address (the one
   that ends in `.site`) and your time zone. Neither is a secret.

   ```bash
   cp n8n/.env.example n8n/.env
   ```

2. **Start n8n,** open http://localhost:5678 and create a login. It lives only on
   your computer, so any email address works.

   ```bash
   docker compose --project-directory n8n up -d
   ```

3. **Load the workflows,** along with two empty credentials:

   ```bash
   ./n8n/import.sh
   ```

4. **Make the shared secret.** This copies it without showing it (on a Mac):

   ```bash
   openssl rand -hex 32 | tr -d '\n' | pbcopy
   ```

   Paste it in two places:
   - In n8n: Credentials > LendLoop signing secret > Hmac Secret.
   - In the Convex dashboard (`npx convex dashboard`): Settings > Environment
     Variables, as `AUTOMATION_SECRET`.

5. **Connect Discord.** In your channel's settings, go to Integrations >
   Webhooks, create one and copy its URL. In n8n, paste it into Credentials >
   LendLoop Discord channel. Anyone with that URL can post in your channel, so
   treat it like a password.

6. **Publish** the three workflows in n8n, starting with Errors.

7. **Give Convex a way in.** Convex runs online and cannot reach your computer,
   so this opens a temporary public address. Only the one address Convex needs
   gets through; the n8n editor stays private.

   ```bash
   docker compose --project-directory n8n --profile tunnel up -d
   ```

   Find the address, which ends in `trycloudflare.com`:

   ```bash
   docker compose --project-directory n8n logs tunnel | grep trycloudflare
   ```

   Then give it to Convex, with `/webhook/loan-event` at the end:

   ```bash
   npx convex env set N8N_WEBHOOK_URL https://YOUR-ADDRESS.trycloudflare.com/webhook/loan-event
   ```

**The address changes whenever the tunnel restarts,** so repeat the last two
commands then. The reminders do not need the tunnel, because there n8n is the
one calling.

## Try it

- **Notification:** request a tool in the app. A message should appear in
  seconds.
- **Reminder:** open Overdue reminders in n8n and choose Execute workflow. The
  demo data includes late loans. Run it again and nothing is sent twice.
- **Failure:** stop n8n with `docker compose --project-directory n8n stop`,
  request a tool, then start it again. The message arrives on a later attempt.

## How it stays safe and reliable

- **Signed both ways.** Each call carries an HMAC-SHA256 signature of its
  purpose, time and body. Changed, forged and misdirected calls are refused, and
  so is anything older than five minutes.
- **Little data.** n8n gets display names, the tool, the dates and what happened.
  No email, no account ids. Past runs are deleted after a week.
- **Retries.** n8n tries Discord three times. If that fails, or n8n is off,
  Convex tries the whole notification six times over about an hour.
- **No double reminders.** Each loan has one key per day. Reporting the same
  result twice saves one row, and a loan already reminded today is left out.
- **Nothing fails silently.** Failed runs post to Discord and are listed in n8n
  under Executions. Convex keeps each result in the `automationEvents` table.

## Known limits

- A message can, rarely, arrive twice: if Discord accepts it and the connection
  drops before Convex hears, Convex tries again. The other choice would be to
  lose messages.
- Everyone in the Discord channel sees every message. It stands in for private
  email, since LendLoop stores no contact details.
- If the computer is off at 9:00, that day's reminders are skipped. Late loans
  are picked up the next day.
- Error alerts also go through Discord, so they stop if Discord is down. The
  records in n8n and Convex remain.

## Change a workflow

Edit it in n8n, publish it, then save it back to the project:

```bash
docker compose --project-directory n8n exec -T n8n n8n export:workflow --id=LendLoopNotify01 --pretty > n8n/workflows/request-notification.json
```

The other ids are `LendLoopOverdue1` and `LendLoopErrors01`. Exports hold the
names of credentials, never their values. Set `convexUrl` in the reminders
export back to `https://your-deployment-123.convex.site`, so that `import.sh`
can fill it in for others.

`import.sh` replaces the workflows in n8n with the ones in the project, and
unpublishes them, so publish again after running it.

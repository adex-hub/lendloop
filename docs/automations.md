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

## Run it on a server

The live site uses a second n8n, on a small AWS Lightsail server, so messages do
not depend on anyone's computer. It is the same setup with a fixed address in
place of the tunnel. It costs $12 a month (2 GB of memory; n8n needs about 600
MB, so 1 GB is too tight).

1. **Make a login key.** The server accepts no passwords.

   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/lendloop_n8n
   ```

   ```bash
   aws lightsail import-key-pair --key-pair-name lendloop-n8n --public-key-base64 "$(cat ~/.ssh/lendloop_n8n.pub)"
   ```

2. **Create the server.** `server-setup.sh` installs Docker and turns on
   automatic security updates.

   ```bash
   aws lightsail create-instances --instance-names lendloop-n8n-server --availability-zone eu-north-1a --blueprint-id ubuntu_24_04 --bundle-id small_3_0 --key-pair-name lendloop-n8n --user-data file://n8n/server-setup.sh
   ```

3. **Give it a fixed address,** and open only web traffic and key logins.

   ```bash
   aws lightsail allocate-static-ip --static-ip-name lendloop-n8n-ip
   ```

   ```bash
   aws lightsail attach-static-ip --static-ip-name lendloop-n8n-ip --instance-name lendloop-n8n-server
   ```

   ```bash
   aws lightsail put-instance-public-ports --instance-name lendloop-n8n-server --port-infos fromPort=22,toPort=22,protocol=tcp fromPort=80,toPort=80,protocol=tcp fromPort=443,toPort=443,protocol=tcp
   ```

4. **Add the server to `~/.ssh/config`,** with its fixed address:

   ```
   Host lendloop-n8n
     HostName 203.0.113.10
     User ubuntu
     IdentityFile ~/.ssh/lendloop_n8n
     IdentitiesOnly yes
     LocalForward 5679 localhost:5678
   ```

5. **Copy the files,** once `~/lendloop/ready` exists on the server:

   ```bash
   COPYFILE_DISABLE=1 tar -C n8n --exclude .env -cf - . | ssh lendloop-n8n 'mkdir -p lendloop/n8n && tar -C lendloop/n8n -xf -'
   ```

   There, create `lendloop/n8n/.env`. `N8N_HOST` is the fixed address with
   dashes. sslip.io is a free service that turns it into a web address, so no
   domain is needed.

   ```
   COMPOSE_FILE=docker-compose.yml:docker-compose.server.yml
   N8N_HOST=203-0-113-10.sslip.io
   CONVEX_SITE_URL=https://your-live-deployment.convex.site
   TIMEZONE=UTC
   ```

6. **Start it** on the server, in `lendloop/n8n`: `docker compose up -d`, then
   `./import.sh`.

7. **Open the editor** through a private connection. Leave this running and go
   to http://localhost:5679.

   ```bash
   ssh -N lendloop-n8n
   ```

   Make a **new** secret. This gives it to the live backend and copies it, both
   without showing it. Paste it into LendLoop signing secret > Hmac Secret
   before copying anything else.

   ```bash
   openssl rand -hex 32 | tr -d '\n' | tee >(pbcopy) | npx convex env set --prod AUTOMATION_SECRET --force
   ```

   Then follow steps 5 and 6 of [Set it up](#set-it-up), with a Discord channel
   of its own.

8. **Tell the live backend** where n8n is:

   ```bash
   npx convex env set --prod N8N_WEBHOOK_URL https://203-0-113-10.sslip.io/webhook/loan-event
   ```

To remove it all and stop the cost, delete the server and release the address:
`aws lightsail delete-instance --instance-name lendloop-n8n-server`, then
`aws lightsail release-static-ip --static-ip-name lendloop-n8n-ip`. The n8n login
and its credentials are deleted with it.

## Try it

- **Notification:** request a tool in the app. A message should appear in
  seconds.
- **Reminder:** open Overdue reminders in n8n and choose Execute workflow. The
  demo data includes late loans. Run it again and nothing is sent twice.
- **Failure:** stop n8n with `docker compose --project-directory n8n stop`,
  request a tool, then start it again. The message arrives on a later attempt.

**No message?** Look at Request notification > Executions in n8n:

- No run at all: the workflow is not published, or Convex has the wrong
  `N8N_WEBHOOK_URL`.
- The run ends at "Answer: refused": the two secrets differ.
- "Post to Discord" is red: the webhook URL is wrong.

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
- There are no backups of the server. The workflows are in the project, so only
  the login and the two credentials would need setting up again.
- If the computer or server is off at 9:00, that day's reminders are skipped. Late loans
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

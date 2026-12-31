# To do

What is done and what is left. Change `- [ ]` to `- [x]` when something is
finished and checked.

## 1. Data and permissions

- [x] Tables for users, tools, loans and their history
- [x] Permission rules enforced in the backend, with tests
- [x] Two people can't book the same tool for the same days

## 2. The app

- [x] Sign-in with Clerk
- [x] Public page, Browse and the tool page
- [x] My listings, My requests and Incoming
- [x] Admin: remove listings, see all loans, mark Trusted Lenders
- [x] Date range picker
- [x] Demo data that can be added and removed
- [x] Logo, favicon and home screen icon
- [x] Command guide
- [x] Show the motto once, as the home page headline
- [ ] Trusted Lender icon that doesn't look like an identity check
- [x] Try the admin pages with a real admin account

## 3. GitHub checks

- [x] Workflow for commit messages, formatting, lint, types, tests and build
- [x] First run passes on GitHub
- [x] Pull request merged

## 4. Automations with n8n

Setup:

- [x] Install Docker Desktop
- [x] Choose where notifications go: a Discord channel
- [x] `docker-compose` file that starts n8n
- [x] A safe way for Convex, which runs online, to reach n8n on this computer

Request notification:

- [x] Convex calls n8n when a request is created or changes status
- [x] The call is signed, and n8n refuses a wrong signature
- [x] n8n notifies the right person, using only the fields it needs

Overdue reminders:

- [x] Convex endpoint that lists overdue loans, for n8n only
- [x] Daily workflow that reminds each borrower
- [x] n8n reports the result back to Convex, signed
- [x] Reporting the same result twice saves it once and sends no second reminder

When things go wrong:

- [x] Failed steps are retried
- [x] An error workflow makes every failed run visible
- [x] Try it with n8n switched off, a wrong signature and a repeated call

Finishing:

- [x] Set up your own n8n and Discord ([steps](automations.md)), and send real
  overdue reminders
- [x] Get a real request notification in Discord, through the tunnel
- [x] Workflows exported as JSON, with no secrets in them
- [x] Bonus: show "Reminder sent 2 days ago" on a loan

## 5. Put it online

- [x] Check that the app builds for AWS Amplify
- [x] Create the AWS account ([steps](deploy.md))
- [x] Live Convex database, separate from the development one
- [ ] Deploy to AWS Amplify
- [ ] Make the owner an admin on the live site
- [ ] Try borrowing and lending there with two real accounts
- [ ] Move n8n to a small server, so messages work for the live site
- [ ] Invite friends to list tools

## 6. README

- [ ] Setup, including n8n and every environment variable
- [ ] How the parts fit together
- [ ] Security decisions, and what data we chose not to store
- [ ] Known gap: neighbors can't contact each other to arrange a pickup
- [ ] What would change to run this in production

## 7. Before sharing

- [ ] Test on a real phone, in Safari and Firefox, and with a screen reader
- [ ] Follow the setup steps on a fresh copy
- [ ] Check the whole Git history for secrets and private details
- [ ] Make the repository public

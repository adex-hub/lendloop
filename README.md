# LendLoop

A neighborhood tool-lending board: list tools you are willing to lend, and
request to borrow from your neighbors.

The data model and permission rules are in place; the screens and the n8n
automations come next.

## Checks

These need no accounts or keys:

```bash
npm install
npm run typecheck
npm run lint
npm test
```

## Where things are

- `convex/schema.ts`: the tables and why they look the way they do
- `convex/*.ts`: functions the app can call, grouped by who uses them
- `convex/lib/`: shared rules (sign-in and admin checks, dates, bookings)
- `src/app/`: the Next.js app, a placeholder for now

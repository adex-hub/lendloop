import type { AuthConfig } from "convex/server";
import { env } from "./_generated/server";

// Convex checks every token against Clerk's public keys at this address, so a
// made-up or altered token is rejected before any of our functions run. The
// value lives on the Convex deployment, not in .env.local:
//   npx convex env set CLERK_FRONTEND_API_URL https://....clerk.accounts.dev
export default {
  providers: [
    {
      domain: env.CLERK_FRONTEND_API_URL,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;

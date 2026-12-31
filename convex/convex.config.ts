import rateLimiter from "@convex-dev/rate-limiter/convex.config";
import workpool from "@convex-dev/workpool/convex.config";
import { defineApp } from "convex/server";
import { v } from "convex/values";

// Declared here so a deploy fails straight away if a required setting is
// missing. The two n8n ones are optional: without them the app works as usual
// and simply sends no notifications.
const app = defineApp({
  env: {
    CLERK_FRONTEND_API_URL: v.string(),
    N8N_WEBHOOK_URL: v.optional(v.string()),
    AUTOMATION_SECRET: v.optional(v.string()),
  },
});

app.use(workpool, { name: "notificationPool" });
app.use(rateLimiter);

export default app;

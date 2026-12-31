import { HOUR, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { fail } from "./errors";

// Anyone can sign up, and every request sends a message, so without a limit one
// person could flood their neighbors. Both allow a burst, such as listing a
// whole shed, then refill bit by bit over the hour.
const limiter = new RateLimiter(components.rateLimiter, {
  requestLoan: { kind: "token bucket", rate: 10, period: HOUR },
  listTool: { kind: "token bucket", rate: 20, period: HOUR },
});

const messages = {
  requestLoan: "You have made a lot of requests in the last hour.",
  listTool: "You have listed a lot of tools in the last hour.",
};

// Only what succeeds counts: when a mutation fails, everything it wrote is
// undone, and that includes this.
export async function assertNotTooMany(
  ctx: MutationCtx,
  name: keyof typeof messages,
  userId: Id<"users">,
): Promise<void> {
  const { ok } = await limiter.limit(ctx, name, { key: userId });
  if (!ok) fail("TOO_MANY", messages[name]);
}

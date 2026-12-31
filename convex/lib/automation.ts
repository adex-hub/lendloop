import { Workpool } from "@convex-dev/workpool";
import { type Infer, v } from "convex/values";
import { components, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { env, type MutationCtx, type QueryCtx } from "../_generated/server";
import { automationKind, automationOutcome } from "./validators";

// Convex runs an action at most once, so on its own a notification would be
// lost whenever n8n is off. The pool tries again after 10 seconds, then waits
// four times longer each time, and gives up after about an hour.
const pool = new Workpool(components.notificationPool, {
  maxParallelism: 5,
  retryActionsByDefault: true,
  defaultRetryBehavior: { maxAttempts: 6, initialBackoffMs: 10_000, base: 4 },
});

// Runs in the same transaction as the change it is about: if the change is
// rolled back, nothing is sent.
export async function queueNotification(
  ctx: MutationCtx,
  loanId: Id<"loans">,
  eventId: Id<"loanEvents">,
): Promise<void> {
  if (!env.N8N_WEBHOOK_URL || !env.AUTOMATION_SECRET) return;
  await pool.enqueueAction(
    ctx,
    internal.automation.sendNotification,
    { eventId },
    {
      onComplete: internal.automation.notificationFinished,
      context: { loanId, eventId },
    },
  );
}

// One key per borrower, loan and day, so a loan gets one reminder a day however
// often the workflow runs.
export function reminderKey(loanId: Id<"loans">, reminderDate: string): string {
  return `overdue_reminder:${loanId}:${reminderDate}`;
}

export async function findAutomationEvent(
  ctx: QueryCtx,
  idempotencyKey: string,
) {
  return await ctx.db
    .query("automationEvents")
    .withIndex("by_idempotencyKey", (q) =>
      q.eq("idempotencyKey", idempotencyKey),
    )
    .unique();
}

// The latest message about a loan, for showing on its row. Null if none was
// ever tried, as when n8n is not set up.
export const loanActivity = v.union(
  v.null(),
  v.object({
    kind: automationKind,
    outcome: automationOutcome,
    at: v.number(),
  }),
);

export async function latestActivity(
  ctx: QueryCtx,
  loanId: Id<"loans">,
): Promise<Infer<typeof loanActivity>> {
  const event = await ctx.db
    .query("automationEvents")
    .withIndex("by_loan", (q) => q.eq("loanId", loanId))
    .order("desc")
    .first();
  return (
    event && {
      kind: event.kind,
      outcome: event.outcome,
      at: event._creationTime,
    }
  );
}

// Safe to repeat: the same key never makes a second row. A later success
// replaces a failure, but nothing replaces a success.
export async function recordOutcome(
  ctx: MutationCtx,
  event: {
    loanId: Id<"loans">;
    kind: Infer<typeof automationKind>;
    outcome: Infer<typeof automationOutcome>;
    idempotencyKey: string;
  },
): Promise<void> {
  const existing = await findAutomationEvent(ctx, event.idempotencyKey);
  if (existing === null) {
    await ctx.db.insert("automationEvents", event);
  } else if (existing.outcome === "failed" && event.outcome === "sent") {
    await ctx.db.patch("automationEvents", existing._id, { outcome: "sent" });
  }
}

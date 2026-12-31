import { vOnCompleteValidator } from "@convex-dev/workpool";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  env,
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import {
  findAutomationEvent,
  recordOutcome,
  reminderKey,
} from "./lib/automation";
import { signatureHeaders } from "./lib/signing";
import { automationOutcome, loanEventType } from "./lib/validators";

// The most reminders one run hands out, oldest first. A neighborhood with more
// late loans than this in a day would need paging.
const REMINDER_LIMIT = 100;

// n8n may take a while, because it tries Discord a few times itself.
const TIMEOUT_MS = 45_000;

// ---- Request notifications: Convex calls n8n

// Everything n8n learns about an event. Names, but no ids of people, no email
// and no other loan details.
const notification = v.object({
  eventId: v.id("loanEvents"),
  type: loanEventType,
  recipientName: v.string(),
  otherName: v.string(),
  toolName: v.string(),
  startDate: v.string(),
  endDate: v.string(),
});

export const getNotification = internalQuery({
  args: { eventId: v.id("loanEvents") },
  returns: v.union(v.null(), notification),
  handler: async (ctx, { eventId }) => {
    const event = await ctx.db.get("loanEvents", eventId);
    const loan = event && (await ctx.db.get("loans", event.loanId));
    if (!event || !loan) return null;

    // The person who did not make the change. When an admin removes a listing,
    // the borrower is the one whose request was declined.
    const toOwner = event.actorId === loan.borrowerId;
    const [tool, owner, borrower] = await Promise.all([
      ctx.db.get("tools", loan.toolId),
      ctx.db.get("users", loan.ownerId),
      ctx.db.get("users", loan.borrowerId),
    ]);
    const ownerName = owner?.displayName ?? "Neighbor";
    const borrowerName = borrower?.displayName ?? "Neighbor";
    return {
      eventId,
      type: event.type,
      recipientName: toOwner ? ownerName : borrowerName,
      otherName: toOwner ? borrowerName : ownerName,
      toolName: tool?.name ?? "Removed tool",
      startDate: loan.startDate,
      endDate: loan.endDate,
    };
  },
});

// Throwing is what makes the pool try again. n8n answers only after Discord has
// taken the message, so success here means it was really posted.
export const sendNotification = internalAction({
  args: { eventId: v.id("loanEvents") },
  returns: v.null(),
  handler: async (ctx, { eventId }) => {
    const { N8N_WEBHOOK_URL: url, AUTOMATION_SECRET: secret } = env;
    if (!url || !secret) throw new Error("The n8n settings were removed.");
    const payload = await ctx.runQuery(internal.automation.getNotification, {
      eventId,
    });
    // The loan was deleted while this waited, which only the demo data does.
    if (payload === null) return null;

    const body = JSON.stringify(payload);
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(await signatureHeaders(secret, "loan-event", body)),
      },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`n8n answered ${response.status}.`);
    return null;
  },
});

// Called once, after the last attempt.
export const notificationFinished = internalMutation({
  args: vOnCompleteValidator(
    v.object({ loanId: v.id("loans"), eventId: v.id("loanEvents") }),
  ),
  returns: v.null(),
  handler: async (ctx, { context: { loanId, eventId }, result }) => {
    if ((await ctx.db.get("loans", loanId)) === null) return null;
    if (result.kind === "failed") {
      console.error(`Notification ${eventId} failed: ${result.error}`);
    }
    await recordOutcome(ctx, {
      loanId,
      kind: "request_notification",
      outcome: result.kind === "success" ? "sent" : "failed",
      idempotencyKey: `request_notification:${eventId}`,
    });
    return null;
  },
});

// ---- Overdue reminders: n8n calls Convex, through `http.ts`

export const listOverdue = internalQuery({
  args: { today: v.string() },
  returns: v.array(
    v.object({
      loanId: v.id("loans"),
      reminderDate: v.string(),
      borrowerName: v.string(),
      toolName: v.string(),
      endDate: v.string(),
    }),
  ),
  handler: async (ctx, { today }) => {
    const overdue = ctx.db
      .query("loans")
      .withIndex("by_status_and_endDate", (q) =>
        q.eq("status", "approved").lt("endDate", today),
      );
    const due = [];
    for await (const loan of overdue) {
      const reminder = await findAutomationEvent(
        ctx,
        reminderKey(loan._id, today),
      );
      if (reminder?.outcome === "sent") continue;
      const [tool, borrower] = await Promise.all([
        ctx.db.get("tools", loan.toolId),
        ctx.db.get("users", loan.borrowerId),
      ]);
      due.push({
        loanId: loan._id,
        reminderDate: today,
        borrowerName: borrower?.displayName ?? "Neighbor",
        toolName: tool?.name ?? "Removed tool",
        endDate: loan.endDate,
      });
      if (due.length === REMINDER_LIMIT) break;
    }
    return due;
  },
});

// False if there is no such loan.
export const recordReminder = internalMutation({
  args: {
    loanId: v.string(),
    reminderDate: v.string(),
    outcome: automationOutcome,
  },
  returns: v.boolean(),
  handler: async (ctx, { loanId, reminderDate, outcome }) => {
    const id = ctx.db.normalizeId("loans", loanId);
    if (id === null || (await ctx.db.get("loans", id)) === null) return false;
    await recordOutcome(ctx, {
      loanId: id,
      kind: "overdue_reminder",
      outcome,
      idempotencyKey: reminderKey(id, reminderDate),
    });
    return true;
  },
});

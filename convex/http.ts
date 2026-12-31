import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { env, httpAction } from "./_generated/server";
import { isIsoDate, todayAroundTheWorld } from "./lib/dates";
import { hasValidSignature } from "./lib/signing";

// These addresses are public, so each one checks n8n's signature before it does
// anything else.
const http = httpRouter();

const unauthorized = () => new Response("Unauthorized", { status: 401 });

http.route({
  path: "/automation/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const secret = env.AUTOMATION_SECRET;
    if (
      !secret ||
      !(await hasValidSignature(secret, "overdue-loans", request.headers, ""))
    ) {
      return unauthorized();
    }
    // Late only once the day is over everywhere, as in the rest of the app.
    const { earliest: today } = todayAroundTheWorld(Date.now());
    const loans = await ctx.runQuery(internal.automation.listOverdue, {
      today,
    });
    return Response.json({ loans });
  }),
});

http.route({
  path: "/automation/reminder-result",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const secret = env.AUTOMATION_SECRET;
    const body = await request.text();
    if (
      !secret ||
      !(await hasValidSignature(
        secret,
        "reminder-result",
        request.headers,
        body,
      ))
    ) {
      return unauthorized();
    }
    const result = parseReminderResult(body);
    if (result === null) return new Response("Bad request", { status: 400 });
    const found = await ctx.runMutation(
      internal.automation.recordReminder,
      result,
    );
    return found
      ? Response.json({ saved: true })
      : new Response("Not found", { status: 404 });
  }),
});

function parseReminderResult(body: string) {
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    return null;
  }
  const { loanId, reminderDate, outcome } = (value ?? {}) as Record<
    string,
    unknown
  >;
  if (typeof loanId !== "string") return null;
  if (typeof reminderDate !== "string" || !isIsoDate(reminderDate)) return null;
  if (outcome !== "sent" && outcome !== "failed") return null;
  return { loanId, reminderDate, outcome } as const;
}

export default http;

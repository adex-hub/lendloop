import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { toIsoDate } from "./lib/dates";
import { DEMO_NOTE, LOANS, NEIGHBORS, TOOLS } from "./lib/demoData";
import { fail } from "./lib/errors";
import { changeLoanStatus, createRequest } from "./lib/loans";

const DAY_MS = 24 * 60 * 60 * 1000;

// Clerk's tokens start with a web address, so no real account can match this.
const DEMO_TOKEN = "demo|";

// Both functions are internal, so they can only be run by someone with deploy
// access to this Convex project, never from a browser.

// Fills the app with neighbors, tools and loans around one real account. Dates
// count from today, so run it again when they get old:
//   npx convex run demo:seed '{"userId": "..."}'
export const seed = internalMutation({
  args: { userId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, { userId }) => {
    if ((await ctx.db.get("users", userId)) === null) {
      fail("NOT_FOUND", "User not found.");
    }
    await clearDemo(ctx);

    const people: Record<string, Id<"users">> = { you: userId };
    for (const [key, neighbor] of Object.entries(NEIGHBORS)) {
      people[key] = await ctx.db.insert("users", {
        ...neighbor,
        tokenIdentifier: DEMO_TOKEN + key,
        role: "user",
      });
    }

    const tools: Record<string, Id<"tools">> = {};
    for (const [key, { owner, description, ...tool }] of Object.entries(
      TOOLS,
    )) {
      tools[key] = await ctx.db.insert("tools", {
        ...tool,
        description: `${description} ${DEMO_NOTE}`,
        ownerId: people[owner],
        status: "listed",
      });
    }

    const now = Date.now();
    const quiet = { notify: false };
    for (const { tool, borrower, days, status } of LOANS) {
      const ownerId = people[TOOLS[tool].owner];
      const loanId = await createRequest(
        ctx,
        {
          toolId: tools[tool],
          ownerId,
          borrowerId: people[borrower],
          startDate: toIsoDate(now + days[0] * DAY_MS),
          endDate: toIsoDate(now + days[1] * DAY_MS),
        },
        quiet,
      );
      if (status === "returned") {
        await changeLoanStatus(ctx, loanId, "approved", ownerId, quiet);
      }
      if (status !== "pending") {
        await changeLoanStatus(ctx, loanId, status, ownerId, quiet);
      }
    }
    return null;
  },
});

// Removes the neighbors, every demo listing and every loan that involves them,
// including requests real people made for demo tools:
//   npx convex run demo:clear
export const clear = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await clearDemo(ctx);
    return null;
  },
});

// Rows are really deleted here. The app itself only hides listings, because
// real loans need their history; demo loans go together with their tools.
async function clearDemo(ctx: MutationCtx): Promise<void> {
  const neighbors = await ctx.db
    .query("users")
    .withIndex("by_tokenIdentifier", (q) =>
      q.gte("tokenIdentifier", DEMO_TOKEN).lt("tokenIdentifier", "demo}"),
    )
    .collect();

  const loans = new Map<Id<"loans">, Doc<"loans">>();
  const tools = new Set<Id<"tools">>();
  for (const { _id } of neighbors) {
    const [owned, lent, borrowed] = await Promise.all([
      ctx.db
        .query("tools")
        .withIndex("by_owner_and_status", (q) => q.eq("ownerId", _id))
        .collect(),
      ctx.db
        .query("loans")
        .withIndex("by_owner", (q) => q.eq("ownerId", _id))
        .collect(),
      ctx.db
        .query("loans")
        .withIndex("by_borrower", (q) => q.eq("borrowerId", _id))
        .collect(),
    ]);
    for (const tool of owned) tools.add(tool._id);
    for (const loan of [...lent, ...borrowed]) loans.set(loan._id, loan);
  }

  // Demo listings on real accounts. Each has a loan to a neighbor, which leads
  // here. One whose note was edited out is somebody's real listing now.
  for (const loan of [...loans.values()]) {
    if (tools.has(loan.toolId)) continue;
    const tool = await ctx.db.get("tools", loan.toolId);
    if (!tool?.description.endsWith(DEMO_NOTE)) continue;
    tools.add(tool._id);
    const all = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status_and_borrower", (q) =>
        q.eq("toolId", tool._id),
      )
      .collect();
    for (const other of all) loans.set(other._id, other);
  }

  for (const loanId of loans.keys()) {
    const [events, automations] = await Promise.all([
      ctx.db
        .query("loanEvents")
        .withIndex("by_loan", (q) => q.eq("loanId", loanId))
        .collect(),
      ctx.db
        .query("automationEvents")
        .withIndex("by_loan", (q) => q.eq("loanId", loanId))
        .collect(),
    ]);
    for (const { _id } of events) await ctx.db.delete("loanEvents", _id);
    for (const { _id } of automations) {
      await ctx.db.delete("automationEvents", _id);
    }
    await ctx.db.delete("loans", loanId);
  }
  for (const toolId of tools) await ctx.db.delete("tools", toolId);
  for (const { _id } of neighbors) await ctx.db.delete("users", _id);
}

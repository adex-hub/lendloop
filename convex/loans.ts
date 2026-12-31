import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireUser } from "./lib/auth";
import { latestActivity, loanActivity } from "./lib/automation";
import {
  assertBookableRange,
  rangesOverlap,
  todayAroundTheWorld,
} from "./lib/dates";
import { fail } from "./lib/errors";
import { assertNotTooMany } from "./lib/limits";
import {
  assertNotBooked,
  changeLoanStatus,
  createRequest,
  getLoanForParticipant,
} from "./lib/loans";
import { getListedTool } from "./lib/tools";
import { loanStatus, toolPicture } from "./lib/validators";

const LIST_LIMIT = 200;

const loanSummary = {
  _id: v.id("loans"),
  _creationTime: v.number(),
  toolId: v.id("tools"),
  toolName: v.string(),
  // Null only if the tool row itself is gone, which nothing does today.
  picture: v.union(v.null(), toolPicture),
  startDate: v.string(),
  endDate: v.string(),
  status: loanStatus,
  activity: loanActivity,
};

async function toSummary(ctx: QueryCtx, loan: Doc<"loans">) {
  const [tool, activity] = await Promise.all([
    ctx.db.get("tools", loan.toolId),
    latestActivity(ctx, loan._id),
  ]);
  return {
    _id: loan._id,
    _creationTime: loan._creationTime,
    toolId: loan.toolId,
    toolName: tool?.name ?? "Removed tool",
    picture: tool?.picture ?? null,
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
    activity,
  };
}

// "My requests": what I have asked to borrow.
export const listMyRequests = query({
  args: {},
  returns: v.array(v.object({ ...loanSummary, ownerName: v.string() })),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .take(LIST_LIMIT);
    return await Promise.all(
      loans.map(async (loan) => ({
        ...(await toSummary(ctx, loan)),
        ownerName:
          (await ctx.db.get("users", loan.ownerId))?.displayName ?? "Neighbor",
      })),
    );
  },
});

// "Incoming requests": what others have asked to borrow from me.
export const listIncoming = query({
  args: {},
  returns: v.array(v.object({ ...loanSummary, borrowerName: v.string() })),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .take(LIST_LIMIT);
    return await Promise.all(
      loans.map(async (loan) => ({
        ...(await toSummary(ctx, loan)),
        borrowerName:
          (await ctx.db.get("users", loan.borrowerId))?.displayName ??
          "Neighbor",
      })),
    );
  },
});

export const request = mutation({
  args: { toolId: v.id("tools"), startDate: v.string(), endDate: v.string() },
  returns: v.id("loans"),
  handler: async (ctx, { toolId, startDate, endDate }) => {
    const user = await requireUser(ctx);
    const tool = await getListedTool(ctx, toolId);
    if (tool.ownerId === user._id) {
      fail("OWN_TOOL", "You cannot borrow your own tool.");
    }

    const now = Date.now();
    const range = { startDate, endDate };
    assertBookableRange(range, now);
    await assertNotBooked(ctx, toolId, range, now);

    const myPending = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status_and_borrower", (q) =>
        q
          .eq("toolId", toolId)
          .eq("status", "pending")
          .eq("borrowerId", user._id),
      )
      .collect();
    if (myPending.some((loan) => rangesOverlap(loan, range))) {
      fail(
        "DUPLICATE_REQUEST",
        "You already have a pending request for some of those dates.",
      );
    }

    await assertNotTooMany(ctx, "requestLoan", user._id);
    return await createRequest(ctx, {
      toolId,
      ownerId: tool.ownerId,
      borrowerId: user._id,
      startDate,
      endDate,
    });
  },
});

export const approve = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const user = await requireUser(ctx);
    const { loan, isOwner } = await getLoanForParticipant(ctx, loanId, user._id);
    if (!isOwner) fail("FORBIDDEN", "Only the owner can approve a request.");
    if (loan.status !== "pending") {
      fail("INVALID_STATE", `This request is already ${loan.status}.`);
    }

    const now = Date.now();
    if (loan.startDate < todayAroundTheWorld(now).earliest) {
      fail("REQUEST_EXPIRED", "The start date of this request has passed.");
    }
    // Checked again because another request may have been approved since this
    // one was made. Convex transactions are serializable, so of two approvals
    // at the same moment, one is retried and then fails here.
    await assertNotBooked(ctx, loan.toolId, loan, now);
    await changeLoanStatus(ctx, loanId, "approved", user._id);
    return null;
  },
});

export const decline = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const user = await requireUser(ctx);
    const { loan, isOwner } = await getLoanForParticipant(ctx, loanId, user._id);
    if (!isOwner) fail("FORBIDDEN", "Only the owner can decline a request.");
    if (loan.status !== "pending") {
      fail("INVALID_STATE", `This request is already ${loan.status}.`);
    }
    await changeLoanStatus(ctx, loanId, "declined", user._id);
    return null;
  },
});

// The borrower can withdraw a pending request, and either side can call off an
// approved loan that has not started. After that it has to be returned.
export const cancel = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const user = await requireUser(ctx);
    const { loan, isOwner } = await getLoanForParticipant(ctx, loanId, user._id);
    if (loan.status === "pending") {
      if (isOwner) {
        fail("FORBIDDEN", "Decline the request instead of cancelling it.");
      }
    } else if (loan.status !== "approved") {
      fail("INVALID_STATE", `This request is already ${loan.status}.`);
    } else if (loan.startDate <= todayAroundTheWorld(Date.now()).earliest) {
      fail("INVALID_STATE", "This loan has started, so it must be returned.");
    }
    await changeLoanStatus(ctx, loanId, "cancelled", user._id);
    return null;
  },
});

// Owner only: they are the one who can see the tool is back. If borrowers could
// do this, an overdue borrower could stop the reminders without returning it.
export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const user = await requireUser(ctx);
    const { loan, isOwner } = await getLoanForParticipant(ctx, loanId, user._id);
    if (!isOwner) fail("FORBIDDEN", "Only the owner can confirm a return.");
    if (loan.status !== "approved") {
      fail(
        "INVALID_STATE",
        loan.status === "returned"
          ? "This loan was already returned."
          : "Only an approved loan can be returned.",
      );
    }
    if (loan.startDate > todayAroundTheWorld(Date.now()).latest) {
      fail("INVALID_STATE", "This loan has not started. Cancel it instead.");
    }
    await changeLoanStatus(ctx, loanId, "returned", user._id);
    return null;
  },
});

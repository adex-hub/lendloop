import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { type DateRange, rangesOverlap, todayAroundTheWorld } from "./dates";
import { fail } from "./errors";

type FinalOrApproved = Exclude<Doc<"loans">["status"], "pending">;

// Approved and not yet returned, so the tool is out or promised to someone.
export async function getActiveLoans(
  ctx: QueryCtx | MutationCtx,
  toolId: Id<"tools">,
): Promise<Doc<"loans">[]> {
  return await ctx.db
    .query("loans")
    .withIndex("by_tool_and_status_and_borrower", (q) =>
      q.eq("toolId", toolId).eq("status", "approved"),
    )
    .collect();
}

export async function assertNotBooked(
  ctx: MutationCtx,
  toolId: Id<"tools">,
  range: DateRange,
  now: number,
): Promise<void> {
  const { earliest, latest } = todayAroundTheWorld(now);
  for (const loan of await getActiveLoans(ctx, toolId)) {
    // An overdue tool is still at the borrower's, so it stays booked past its
    // end date, up to today. Later dates remain open.
    const isOverdue = loan.endDate < earliest;
    const occupied = {
      startDate: loan.startDate,
      endDate: isOverdue ? latest : loan.endDate,
    };
    if (rangesOverlap(occupied, range)) {
      fail("DATES_UNAVAILABLE", "The tool is already booked for those dates.");
    }
  }
}

// Loans are private to the two people involved. Everyone else, admins included,
// gets the same answer as for a loan that does not exist.
export async function getLoanForParticipant(
  ctx: MutationCtx,
  loanId: Id<"loans">,
  userId: Id<"users">,
): Promise<{ loan: Doc<"loans">; isOwner: boolean }> {
  const loan = await ctx.db.get("loans", loanId);
  if (
    loan === null ||
    (loan.ownerId !== userId && loan.borrowerId !== userId)
  ) {
    fail("NOT_FOUND", "Request not found.");
  }
  return { loan, isOwner: loan.ownerId === userId };
}

// The only place a loan's status changes, so no change can skip the history.
// Stage 3 will schedule the n8n webhook from here and from `createRequest`.
export async function changeLoanStatus(
  ctx: MutationCtx,
  loanId: Id<"loans">,
  status: FinalOrApproved,
  actorId: Id<"users">,
): Promise<void> {
  await ctx.db.patch("loans", loanId, { status });
  await ctx.db.insert("loanEvents", { loanId, type: status, actorId });
}

export async function createRequest(
  ctx: MutationCtx,
  request: DateRange & {
    toolId: Id<"tools">;
    ownerId: Id<"users">;
    borrowerId: Id<"users">;
  },
): Promise<Id<"loans">> {
  const loanId = await ctx.db.insert("loans", { ...request, status: "pending" });
  await ctx.db.insert("loanEvents", {
    loanId,
    type: "requested",
    actorId: request.borrowerId,
  });
  return loanId;
}

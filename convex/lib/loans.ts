import type { WithoutSystemFields } from "convex/server";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { queueNotification } from "./automation";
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

// Demo data passes `notify: false`, so loading it does not send messages about
// things nobody did.
type EventOptions = { notify?: boolean };

async function addLoanEvent(
  ctx: MutationCtx,
  event: WithoutSystemFields<Doc<"loanEvents">>,
  { notify = true }: EventOptions,
): Promise<void> {
  const eventId = await ctx.db.insert("loanEvents", event);
  if (notify) await queueNotification(ctx, event.loanId, eventId);
}

// The only place a loan's status changes, so no change can skip the history or
// the notification.
export async function changeLoanStatus(
  ctx: MutationCtx,
  loanId: Id<"loans">,
  status: FinalOrApproved,
  actorId: Id<"users">,
  options: EventOptions = {},
): Promise<void> {
  await ctx.db.patch("loans", loanId, { status });
  await addLoanEvent(ctx, { loanId, type: status, actorId }, options);
}

export async function createRequest(
  ctx: MutationCtx,
  request: DateRange & {
    toolId: Id<"tools">;
    ownerId: Id<"users">;
    borrowerId: Id<"users">;
  },
  options: EventOptions = {},
): Promise<Id<"loans">> {
  const loanId = await ctx.db.insert("loans", {
    ...request,
    status: "pending",
  });
  await addLoanEvent(
    ctx,
    { loanId, type: "requested", actorId: request.borrowerId },
    options,
  );
  return loanId;
}

import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { latestActivity, loanActivity } from "./lib/automation";
import { fail } from "./lib/errors";
import { getListedTool, removeListing } from "./lib/tools";
import { loanStatus, role } from "./lib/validators";

// Unlike an owner, an admin can remove a listing that is on loan: a harmful
// listing should not have to wait. The loan itself carries on.
export const removeTool = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, { toolId }) => {
    const admin = await requireAdmin(ctx);
    await getListedTool(ctx, toolId);
    await removeListing(ctx, toolId, admin._id);
    return null;
  },
});

export const setTrustedLender = mutation({
  args: { userId: v.id("users"), isTrustedLender: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { userId, isTrustedLender }) => {
    await requireAdmin(ctx);
    if ((await ctx.db.get("users", userId)) === null) {
      fail("NOT_FOUND", "User not found.");
    }
    await ctx.db.patch("users", userId, { isTrustedLender });
    return null;
  },
});

export const listUsers = query({
  args: { paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(
    v.object({
      _id: v.id("users"),
      displayName: v.string(),
      role,
      isTrustedLender: v.boolean(),
    }),
  ),
  handler: async (ctx, { paginationOpts }) => {
    await requireAdmin(ctx);
    const result = await ctx.db.query("users").paginate(paginationOpts);
    return {
      ...result,
      page: result.page.map((user) => ({
        _id: user._id,
        displayName: user.displayName,
        role: user.role,
        isTrustedLender: user.isTrustedLender,
      })),
    };
  },
});

export const listLoans = query({
  args: { paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(
    v.object({
      _id: v.id("loans"),
      _creationTime: v.number(),
      toolName: v.string(),
      ownerName: v.string(),
      borrowerName: v.string(),
      startDate: v.string(),
      endDate: v.string(),
      status: loanStatus,
      activity: loanActivity,
    }),
  ),
  handler: async (ctx, { paginationOpts }) => {
    await requireAdmin(ctx);
    const result = await ctx.db
      .query("loans")
      .order("desc")
      .paginate(paginationOpts);
    const page = await Promise.all(
      result.page.map(async (loan) => {
        const [tool, owner, borrower, activity] = await Promise.all([
          ctx.db.get("tools", loan.toolId),
          ctx.db.get("users", loan.ownerId),
          ctx.db.get("users", loan.borrowerId),
          latestActivity(ctx, loan._id),
        ]);
        return {
          _id: loan._id,
          _creationTime: loan._creationTime,
          toolName: tool?.name ?? "Removed tool",
          ownerName: owner?.displayName ?? "Neighbor",
          borrowerName: borrower?.displayName ?? "Neighbor",
          startDate: loan.startDate,
          endDate: loan.endDate,
          status: loan.status,
          activity,
        };
      }),
    );
    return { ...result, page };
  },
});

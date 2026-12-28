import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { fail } from "./errors";
import { changeLoanStatus } from "./loans";

export async function getListedTool(
  ctx: MutationCtx,
  toolId: Id<"tools">,
): Promise<Doc<"tools">> {
  const tool = await ctx.db.get("tools", toolId);
  if (tool === null || tool.status !== "listed") {
    fail("NOT_FOUND", "This tool is no longer listed.");
  }
  return tool;
}

// Hides the listing and declines requests nobody can approve any more. Approved
// loans are left alone: the tool still has to come back.
export async function removeListing(
  ctx: MutationCtx,
  toolId: Id<"tools">,
  actorId: Id<"users">,
): Promise<void> {
  await ctx.db.patch("tools", toolId, { status: "removed" });
  const pending = await ctx.db
    .query("loans")
    .withIndex("by_tool_and_status_and_borrower", (q) =>
      q.eq("toolId", toolId).eq("status", "pending"),
    )
    .collect();
  for (const loan of pending) {
    await changeLoanStatus(ctx, loan._id, "declined", actorId);
  }
}

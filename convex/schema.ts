import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  automationKind,
  automationOutcome,
  loanEventType,
  loanStatus,
  role,
  toolCategory,
  toolCondition,
  toolPicture,
  toolStatus,
} from "./lib/validators";

export default defineSchema({
  // One row per person who has signed in. Clerk proves who someone is; this
  // table decides what they may do. No email or phone number is stored.
  users: defineTable({
    tokenIdentifier: v.string(),
    displayName: v.string(),
    role,
    isTrustedLender: v.boolean(),
  }).index("by_tokenIdentifier", ["tokenIdentifier"]),

  // Listings are never hard-deleted: loans point at them, and past loans must
  // still be able to show which tool they were for.
  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: toolCategory,
    condition: toolCondition,
    description: v.string(),
    picture: toolPicture,
    status: toolStatus,
  })
    // Kept beside the next index so the unfiltered list is newest first rather
    // than grouped by category.
    // eslint-disable-next-line @convex-dev/no-duplicate-indexes
    .index("by_status", ["status"])
    .index("by_status_and_category", ["status", "category"])
    .index("by_owner_and_status", ["ownerId", "status"]),

  // A borrow request and the loan it turns into are the same row at different
  // points in its life; see `loanStatus` for the stages.
  loans: defineTable({
    toolId: v.id("tools"),
    // Copied from the tool so "incoming requests" can use an index. Safe
    // because a tool's owner never changes.
    ownerId: v.id("users"),
    borrowerId: v.id("users"),
    // Calendar days as "YYYY-MM-DD", both inclusive.
    startDate: v.string(),
    endDate: v.string(),
    status: loanStatus,
  })
    .index("by_tool_and_status_and_borrower", [
      "toolId",
      "status",
      "borrowerId",
    ])
    .index("by_owner", ["ownerId"])
    .index("by_borrower", ["borrowerId"])
    // Also answers "which loans are overdue?": approved, endDate before today.
    .index("by_status_and_endDate", ["status", "endDate"]),

  // Append-only record of what people did to a loan, written in the same
  // transaction as the change. In stage 3 an event's _id identifies its webhook.
  loanEvents: defineTable({
    loanId: v.id("loans"),
    type: loanEventType,
    actorId: v.id("users"),
  }).index("by_loan", ["loanId"]),

  // What n8n reports back about a loan. Nothing writes here until stage 3.
  // Convex has no unique constraint, so the write-back must look the key up in
  // `by_idempotencyKey` first. Mutations are serializable, so that is race-free.
  automationEvents: defineTable({
    loanId: v.id("loans"),
    kind: automationKind,
    outcome: automationOutcome,
    idempotencyKey: v.string(),
  })
    .index("by_loan", ["loanId"])
    .index("by_idempotencyKey", ["idempotencyKey"]),
});

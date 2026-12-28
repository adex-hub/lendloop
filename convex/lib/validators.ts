import { v } from "convex/values";

export const role = v.union(v.literal("user"), v.literal("admin"));

export const toolCategory = v.union(
  v.literal("power_tools"),
  v.literal("hand_tools"),
  v.literal("garden"),
  v.literal("kitchen"),
  v.literal("camping"),
  v.literal("other"),
);

export const toolCondition = v.union(
  v.literal("like_new"),
  v.literal("good"),
  v.literal("worn"),
);

export const toolStatus = v.union(v.literal("listed"), v.literal("removed"));

// pending  -> approved | declined | cancelled
// approved -> returned | cancelled (only before the loan starts)
// declined, cancelled and returned are final.
export const loanStatus = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("cancelled"),
  v.literal("returned"),
);

export const loanEventType = v.union(
  v.literal("requested"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("cancelled"),
  v.literal("returned"),
);

export const automationKind = v.union(
  v.literal("request_notification"),
  v.literal("overdue_reminder"),
);

export const automationOutcome = v.union(
  v.literal("sent"),
  v.literal("failed"),
);

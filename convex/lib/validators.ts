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

// Which of the app's own drawings to show. A fixed set means no uploads, so
// there are no photos to store, moderate or strip of location data.
export const toolPicture = v.union(
  v.literal("drill"),
  v.literal("saw"),
  v.literal("sander"),
  v.literal("hammer"),
  v.literal("wrench"),
  v.literal("spade"),
  v.literal("shears"),
  v.literal("strimmer"),
  v.literal("barrow"),
  v.literal("washer"),
  v.literal("mixer"),
  v.literal("pasta"),
  v.literal("tent"),
  v.literal("stove"),
  v.literal("ladder"),
  v.literal("toolbox"),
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

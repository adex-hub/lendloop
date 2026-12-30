import type { Doc } from "../../convex/_generated/dataModel";

export type Category = Doc<"tools">["category"];
export type Condition = Doc<"tools">["condition"];
export type Picture = Doc<"tools">["picture"];

// Record<...> makes TypeScript complain here if the backend gains a value.
export const CATEGORIES: Record<Category, string> = {
  power_tools: "Power tools",
  hand_tools: "Hand tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  other: "Other",
};

export const CONDITIONS: Record<Condition, string> = {
  like_new: "Like new",
  good: "Good",
  worn: "Worn",
};

export function entries<K extends string, V>(record: Record<K, V>): [K, V][] {
  return Object.entries(record) as [K, V][];
}

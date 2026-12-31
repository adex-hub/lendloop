import { ConvexError } from "convex/values";

export type ErrorCode =
  | "UNAUTHENTICATED"
  | "PROFILE_MISSING"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "INVALID_INPUT"
  | "INVALID_STATE"
  | "OWN_TOOL"
  | "DUPLICATE_REQUEST"
  | "DATES_UNAVAILABLE"
  | "REQUEST_EXPIRED"
  | "TOOL_ON_LOAN"
  | "TOO_MANY";

// ConvexError payloads reach the browser even in production, where other
// errors are hidden. Keep messages safe to show to the person who called.
export function fail(code: ErrorCode, message: string): never {
  throw new ConvexError({ code, message });
}

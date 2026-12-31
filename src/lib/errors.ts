import { ConvexError } from "convex/values";
import type { ErrorCode } from "../../convex/lib/errors";

export type ErrorCopy = { title: string; body: string };
export type Action = "request" | "approve" | "admin" | "other";

function readError(error: unknown): { code?: ErrorCode; message: string } {
  if (error instanceof ConvexError) {
    const data = error.data as { code?: ErrorCode; message?: string };
    return { code: data.code, message: data.message ?? "" };
  }
  return { message: "" };
}

export function errorCode(error: unknown): ErrorCode | undefined {
  return readError(error).code;
}

// The one place that turns a backend code into words, always with a next step.
export function describeError(error: unknown, action: Action): ErrorCopy {
  const { code, message } = readError(error);
  switch (code) {
    case "UNAUTHENTICATED":
      return {
        title: "You are signed out",
        body: "Sign in again, then retry. Nothing was changed.",
      };
    case "PROFILE_MISSING":
      return {
        title: "Your profile is still being set up",
        body: "Wait a few seconds, then try again.",
      };
    case "FORBIDDEN":
      return {
        title: "Your account can’t do this",
        body:
          action === "admin"
            ? "Only an admin can do this. Ask a current admin for access."
            : "Only the tool’s owner can do this.",
      };
    case "NOT_FOUND":
      return {
        title: "This is no longer here",
        body: "It was removed while you had it open. Choose something else.",
      };
    case "INVALID_INPUT":
      return { title: "Check what you entered", body: message };
    case "INVALID_STATE":
      return {
        title: "That can’t be done now",
        body: message,
      };
    case "OWN_TOOL":
      return {
        title: "This is your own tool",
        body: "You can’t borrow it from yourself. Manage it in My listings.",
      };
    case "DUPLICATE_REQUEST":
      return {
        title: "You already asked for some of these dates",
        body: "Choose other dates, or cancel the earlier request in My requests.",
      };
    case "DATES_UNAVAILABLE":
      return action === "approve"
        ? {
            title: "Not approved: these dates are taken",
            body: "The tool is already booked for some of these days. Decline this request, or cancel the other loan first if it hasn’t started.",
          }
        : {
            title: "Those dates were just taken",
            body: "Another booking covers some of them. Choose days that aren’t crossed out.",
          };
    case "REQUEST_EXPIRED":
      return {
        title: "The start date has passed",
        body: "This can’t be approved any more. Decline it so your neighbor can ask for new dates.",
      };
    case "TOOL_ON_LOAN":
      return {
        title: "This tool is on loan or booked",
        body: "Mark the loan returned, or cancel it if it hasn’t started. Then remove the listing.",
      };
    case "TOO_MANY":
      return {
        title: "That’s a lot in one hour",
        body: `${message} Wait a few minutes, then try again.`,
      };
    default:
      return {
        title: "That didn’t go through",
        body: "Something went wrong on our side. Try again in a moment.",
      };
  }
}

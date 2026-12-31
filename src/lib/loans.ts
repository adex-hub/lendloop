import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { daysBetween, toDay } from "./dates";

export type LoanStage =
  | "pending"
  | "expired"
  | "upcoming"
  | "out"
  | "overdue"
  | "declined"
  | "cancelled"
  | "returned";

export type LoanActivity = NonNullable<
  FunctionReturnType<typeof api.loans.listIncoming>[number]["activity"]
>;

type LoanDates = Pick<Doc<"loans">, "status" | "startDate" | "endDate">;

// The database stores what people decided; what that means today also depends
// on the date. Overdue is worked out here, never stored, so it cannot be wrong.
export function stageOf(loan: LoanDates, today: string): LoanStage {
  if (loan.status === "pending") {
    return loan.startDate < today ? "expired" : "pending";
  }
  if (loan.status === "approved") {
    if (loan.startDate > today) return "upcoming";
    return loan.endDate < today ? "overdue" : "out";
  }
  return loan.status;
}

// "Reminder sent 2 days ago". Failures show too, so that nobody assumes their
// neighbor was told.
export function describeActivity(
  { kind, outcome, at }: LoanActivity,
  today: string,
): string {
  const what = kind === "overdue_reminder" ? "Reminder" : "Notification";
  const days = daysBetween(toDay(new Date(at)), today);
  const when =
    days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
  return outcome === "sent" ? `${what} sent ${when}` : `${what} failed ${when}`;
}

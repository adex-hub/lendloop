import type { Doc } from "../../convex/_generated/dataModel";

export type LoanStage =
  | "pending"
  | "expired"
  | "upcoming"
  | "out"
  | "overdue"
  | "declined"
  | "cancelled"
  | "returned";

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

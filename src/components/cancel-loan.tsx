"use client";

import { useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { focusRow } from "@/lib/focus";
import { formatRange } from "@/lib/dates";
import { api } from "../../convex/_generated/api";
import { button } from "./button";
import { ConfirmDialog } from "./dialog";
import type { Loan } from "./loan-list";

type CancelLoanProps = {
  loan: Loan;
  consequence: string;
};

// Used by borrowers for requests and loans, and by owners for loans that have
// not started.
export function CancelLoan({ loan, consequence }: CancelLoanProps) {
  const [open, setOpen] = useState(false);
  const cancel = useMutation(api.loans.cancel);
  const noun = loan.status === "pending" ? "request" : "loan";
  return (
    <>
      <button type="button" className={button()} onClick={() => setOpen(true)}>
        Cancel {noun}
        <span className="sr-only"> for {loan.toolName}</span>
      </button>
      {open && (
        <ConfirmDialog
          title={`Cancel this ${noun}?`}
          confirm={`Cancel ${noun}`}
          busy="Cancelling…"
          keep={`Keep ${noun}`}
          danger
          onConfirm={() => cancel({ loanId: loan._id })}
          onDone={() => {
            setOpen(false);
            toast.success(`Cancelled the ${noun} for ${loan.toolName}`);
            focusRow(loan._id);
          }}
          onClose={() => setOpen(false)}
        >
          <p>
            {loan.toolName}, {formatRange(loan)}. {consequence}
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

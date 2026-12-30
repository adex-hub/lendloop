"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { formatRange } from "@/lib/dates";
import { focusRow } from "@/lib/focus";
import { type LoanStage, stageOf } from "@/lib/loans";
import { useAction } from "@/lib/use-action";
import { useToday } from "@/lib/use-today";
import { api } from "../../convex/_generated/api";
import { rangesOverlap } from "../../convex/lib/dates";
import { button } from "./button";
import { CancelLoan } from "./cancel-loan";
import { ConfirmDialog } from "./dialog";
import { LoadBoundary } from "./load-boundary";
import { LoanRow, LoanSections, type Section } from "./loan-list";
import { RowHint } from "./row";
import { Blank, ErrorNote, PageHead, SkeletonRows } from "./ui";

type IncomingLoan = FunctionReturnType<typeof api.loans.listIncoming>[number];

const SECTIONS: Section[] = [
  { title: "Needs your answer", stages: ["pending", "expired"] },
  { title: "Overdue", stages: ["overdue"] },
  { title: "Out now", stages: ["out"] },
  { title: "Coming up", stages: ["upcoming"] },
];

export function Incoming() {
  return (
    <>
      <PageHead
        title="Incoming requests"
        intro="What neighbors have asked to borrow from you."
      />
      <LoadBoundary what="your incoming requests">
        <Requests />
      </LoadBoundary>
    </>
  );
}

function Requests() {
  const today = useToday();
  const loans = useQuery(api.loans.listIncoming);
  if (!loans) return <SkeletonRows />;
  if (loans.length === 0) {
    return (
      <Blank
        title="No requests yet"
        body="When a neighbor asks for one of your tools, you approve or decline it here."
      >
        <Link className={button({ tone: "primary" })} href="/listings">
          See my listings
        </Link>
      </Blank>
    );
  }
  return (
    <LoanSections loans={loans} sections={SECTIONS} today={today}>
      {(loan, stage) => (
        <IncomingRow
          key={loan._id}
          loan={loan}
          stage={stage}
          today={today}
          rival={loans.find(
            (other) =>
              other._id !== loan._id &&
              other.toolId === loan.toolId &&
              stageOf(other, today) === "pending" &&
              rangesOverlap(other, loan),
          )}
        />
      )}
    </LoanSections>
  );
}

function describePerson(loan: IncomingLoan, stage: LoanStage): string {
  if (stage === "upcoming") return `Booked by ${loan.borrowerName}`;
  if (["out", "overdue", "returned"].includes(stage)) {
    return `Lent to ${loan.borrowerName}`;
  }
  return `Asked by ${loan.borrowerName}`;
}

type IncomingRowProps = {
  loan: IncomingLoan;
  stage: LoanStage;
  today: string;
  rival?: IncomingLoan;
};

function IncomingRow({ loan, stage, today, rival }: IncomingRowProps) {
  const approve = useMutation(api.loans.approve);
  const { busy, error, run } = useAction("approve");

  async function onApprove() {
    if (await run(() => approve({ loanId: loan._id }))) {
      toast.success(
        `Approved. ${loan.toolName} is booked for ${loan.borrowerName}`,
      );
      focusRow(loan._id);
    }
  }

  const actions = {
    pending: (
      <>
        <button
          type="button"
          className={button({ tone: "primary" })}
          aria-disabled={busy}
          onClick={onApprove}
        >
          {busy ? "Approving…" : "Approve"}
          <span className="sr-only">
            {" "}
            {loan.toolName} for {loan.borrowerName}
          </span>
        </button>
        <Decline loan={loan} />
      </>
    ),
    expired: <Decline loan={loan} />,
    upcoming: (
      <CancelLoan
        loan={loan}
        consequence={`The dates open up for other neighbors, and ${loan.borrowerName} won’t be able to borrow it then.`}
      />
    ),
    out: <MarkReturned loan={loan} />,
    overdue: <MarkReturned loan={loan} primary />,
    declined: undefined,
    cancelled: undefined,
    returned: undefined,
  }[stage];

  let hint = "";
  if (stage === "expired") {
    hint =
      "The start date has passed, so this can’t be approved. Decline it so they can ask again.";
  } else if (stage === "pending" && rival) {
    hint = `Overlaps with ${rival.borrowerName}’s request. You can only approve one.`;
  }

  return (
    <LoanRow
      loan={loan}
      stage={stage}
      person={describePerson(loan, stage)}
      today={today}
      actions={actions}
      note={
        error && stage === "pending" ? (
          <ErrorNote error={error} />
        ) : (
          hint && <RowHint>{hint}</RowHint>
        )
      }
    />
  );
}

function Decline({ loan }: { loan: IncomingLoan }) {
  const [open, setOpen] = useState(false);
  const decline = useMutation(api.loans.decline);
  return (
    <>
      <button type="button" className={button()} onClick={() => setOpen(true)}>
        Decline
        <span className="sr-only">
          {" "}
          {loan.toolName} for {loan.borrowerName}
        </span>
      </button>
      {open && (
        <ConfirmDialog
          title={`Decline ${loan.borrowerName}’s request?`}
          confirm="Decline request"
          busy="Declining…"
          keep="Go back"
          onConfirm={() => decline({ loanId: loan._id })}
          onDone={() => {
            setOpen(false);
            toast.success(`Declined ${loan.borrowerName}’s request`);
            focusRow(loan._id);
          }}
          onClose={() => setOpen(false)}
        >
          <p>
            {loan.toolName}, {formatRange(loan)}. You can’t undo this, but they
            can ask again.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

type MarkReturnedProps = {
  loan: IncomingLoan;
  primary?: boolean;
};

function MarkReturned({ loan, primary = false }: MarkReturnedProps) {
  const [open, setOpen] = useState(false);
  const markReturned = useMutation(api.loans.markReturned);
  return (
    <>
      <button
        type="button"
        className={button({ tone: primary ? "primary" : "plain" })}
        onClick={() => setOpen(true)}
      >
        Mark returned
        <span className="sr-only"> {loan.toolName}</span>
      </button>
      {open && (
        <ConfirmDialog
          title={`Is ${loan.toolName} back?`}
          confirm="Mark returned"
          busy="Saving…"
          keep="Not yet"
          onConfirm={() => markReturned({ loanId: loan._id })}
          onDone={() => {
            setOpen(false);
            toast.success(`${loan.toolName} is marked returned`);
            focusRow(loan._id);
          }}
          onClose={() => setOpen(false)}
        >
          <p>
            This closes {loan.borrowerName}’s loan. You can’t undo it, so check
            you have the tool first.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

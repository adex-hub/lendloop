"use client";

import type { FunctionReturnType } from "convex/server";
import type { ReactNode } from "react";
import { countDays, daysBetween, formatRange, fullDay } from "@/lib/dates";
import { type LoanStage, stageOf } from "@/lib/loans";
import type { api } from "../../convex/_generated/api";
import { LoanStatus } from "./loan-status";
import { ToolPicture } from "./tool-picture";

// The fields both lists share; each adds the other person's name.
export type Loan = Omit<
  FunctionReturnType<typeof api.loans.listIncoming>[number],
  "borrowerName"
>;

export type Section = { title: string; stages: LoanStage[] };
const PAST: LoanStage[] = ["declined", "cancelled", "returned"];

type LoanSectionsProps<L extends Loan> = {
  loans: L[];
  sections: Section[];
  today: string;
  children: (loan: L, stage: LoanStage) => ReactNode;
};

// Groups loans by what has to happen next. Finished ones are tucked away.
export function LoanSections<L extends Loan>({
  loans,
  sections,
  today,
  children,
}: LoanSectionsProps<L>) {
  const inStages = (stages: LoanStage[]) =>
    loans.filter((loan) => stages.includes(stageOf(loan, today)));
  const rows = (items: L[]) => (
    <ul className="rows">
      {items.map((loan) => children(loan, stageOf(loan, today)))}
    </ul>
  );
  const past = inStages(PAST);
  return (
    <>
      {sections.map(({ title, stages }) => {
        const items = inStages(stages);
        if (items.length === 0) return null;
        return (
          <section key={title} className="group">
            <h2>
              {title}
              <span>{items.length}</span>
            </h2>
            {rows(items)}
          </section>
        );
      })}
      {past.length > 0 && (
        <details className="group">
          <summary>Past ({past.length})</summary>
          {rows(past)}
        </details>
      )}
    </>
  );
}

function timing(loan: Loan, stage: LoanStage, today: string): string {
  if (stage === "overdue") {
    return `${countDays(daysBetween(loan.endDate, today))} late`;
  }
  if (stage === "out") return `Due back ${fullDay(loan.endDate)}`;
  if (stage === "upcoming") {
    return `Starts in ${countDays(daysBetween(today, loan.startDate))}`;
  }
  return countDays(daysBetween(loan.startDate, loan.endDate) + 1);
}

type LoanRowProps = {
  loan: Loan;
  stage: LoanStage;
  person: string;
  today: string;
  actions?: ReactNode;
  note?: ReactNode;
};

export function LoanRow({
  loan,
  stage,
  person,
  today,
  actions,
  note,
}: LoanRowProps) {
  return (
    <li className="row" id={`row-${loan._id}`} tabIndex={-1} data-row>
      <ToolPicture of={loan.picture ?? "toolbox"} />
      <div>
        <h3>{loan.toolName}</h3>
        <p className="soft">{person}</p>
      </div>
      <div className="mid">
        <b>{formatRange(loan)}</b>
        <span className={stage === "overdue" ? "tag late" : "soft"}>
          {timing(loan, stage, today)}
        </span>
      </div>
      <div className="do">{actions ?? <LoanStatus stage={stage} />}</div>
      {note}
    </li>
  );
}

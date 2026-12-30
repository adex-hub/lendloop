"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { useToday } from "@/lib/use-today";
import { api } from "../../convex/_generated/api";
import { button } from "./button";
import { CancelLoan } from "./cancel-loan";
import { LoadBoundary } from "./load-boundary";
import { LoanRow, LoanSections, type Section } from "./loan-list";
import { RowHint } from "./row";
import { Blank, PageHead, SkeletonRows } from "./ui";

const SECTIONS: Section[] = [
  { title: "Overdue", stages: ["overdue"] },
  { title: "You have these now", stages: ["out"] },
  { title: "Coming up", stages: ["upcoming"] },
  { title: "Waiting for a reply", stages: ["pending", "expired"] },
];

export function MyRequests() {
  return (
    <>
      <PageHead title="My requests" intro="Tools you’ve asked to borrow." />
      <LoadBoundary what="your requests">
        <Requests />
      </LoadBoundary>
    </>
  );
}

function Requests() {
  const today = useToday();
  const loans = useQuery(api.loans.listMyRequests);
  if (!loans) return <SkeletonRows />;
  if (loans.length === 0) {
    return (
      <Blank
        title="You haven’t asked for anything"
        body="Find a tool and pick your dates. The answer will show here."
      >
        <Link className={button({ tone: "primary" })} href="/browse">
          Browse tools
        </Link>
      </Blank>
    );
  }
  return (
    <LoanSections loans={loans} sections={SECTIONS} today={today}>
      {(loan, stage) => (
        <LoanRow
          key={loan._id}
          loan={loan}
          stage={stage}
          person={`From ${loan.ownerName}`}
          today={today}
          actions={
            ["pending", "expired", "upcoming"].includes(stage) ? (
              <CancelLoan
                loan={loan}
                consequence={
                  stage === "upcoming"
                    ? "The dates open up for other neighbors."
                    : `${loan.ownerName} won’t be able to approve it.`
                }
              />
            ) : undefined
          }
          note={
            stage === "overdue" && (
              <RowHint>
                Take it back to {loan.ownerName.split(" ")[0]}, who will mark it
                returned.
              </RowHint>
            )
          }
        />
      )}
    </LoanSections>
  );
}

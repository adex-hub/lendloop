import clsx from "clsx";
import type { ReactNode } from "react";
import type { LoanStage } from "@/lib/loans";

const wait = (
  <>
    <circle cx="8" cy="8" r="6" />
    <path d="M8 4.5V8l2.5 1.5" />
  </>
);

// Every status has an icon and words, so it never depends on colour alone.
const STATUS: Record<
  LoanStage,
  { label: string; tone: string; icon: ReactNode }
> = {
  pending: { label: "Waiting for reply", tone: "", icon: wait },
  expired: { label: "No reply in time", tone: "", icon: wait },
  upcoming: {
    label: "Approved",
    tone: "text-good",
    icon: <path d="M2.5 8.5 6.5 12.5 13.5 4" />,
  },
  out: {
    label: "On loan",
    tone: "text-good",
    icon: <path d="M3 13 13 3M6 3h7v7" />,
  },
  overdue: {
    label: "Overdue",
    tone: "text-late",
    icon: <path d="M8 2v7.5M8 12.5v1.5" />,
  },
  declined: {
    label: "Declined",
    tone: "text-soft",
    icon: <path d="m3.5 3.5 9 9m0-9-9 9" />,
  },
  cancelled: {
    label: "Cancelled",
    tone: "text-soft",
    icon: (
      <>
        <circle cx="8" cy="8" r="6" />
        <path d="m4 12 8-8" />
      </>
    ),
  },
  returned: {
    label: "Returned",
    tone: "text-soft",
    icon: <path d="M13 3 3 13m0-7v7h7" />,
  },
};

export function LoanStatus({ stage }: { stage: LoanStage }) {
  const { label, tone, icon } = STATUS[stage];
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 self-center font-semibold whitespace-nowrap",
        tone,
      )}
    >
      <svg
        className="size-4 flex-none"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        {icon}
      </svg>
      {label}
    </span>
  );
}

import clsx from "clsx";
import type { ReactNode } from "react";
import type { ErrorCopy } from "@/lib/errors";
import { isBooked, occupied, shortDay } from "@/lib/dates";
import type { DateRange } from "../../convex/lib/dates";
import { rowGrid } from "./row";

type PageHeadProps = {
  title: string;
  intro?: string;
  action?: ReactNode;
};

export function PageHead({ title, intro, action }: PageHeadProps) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 tabIndex={-1}>{title}</h1>
        {intro && <p className="mt-1.5 text-soft">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

type BlankProps = {
  title: string;
  body: string;
  children?: ReactNode;
};

export function Blank({ title, body, children }: BlankProps) {
  return (
    <div className="grid justify-items-center gap-2.5 rounded-pic bg-wash px-6 py-10 text-center">
      <h2 className="text-[22px]">{title}</h2>
      <p className="mb-2 max-w-[44ch] text-soft">{body}</p>
      {children}
    </div>
  );
}

export function ErrorNote({ error }: { error: ErrorCopy | null }) {
  if (!error) return null;
  return (
    <div
      className="rounded-xl bg-late-wash px-3.5 py-3 text-late-deep"
      role="alert"
    >
      <b className="block">{error.title}</b>
      {error.body}
    </div>
  );
}

export const toolGrid =
  "grid grid-cols-2 gap-x-3 gap-y-5.5 md:grid-cols-3 md:gap-x-5 md:gap-y-7.5 lg:grid-cols-4";
const bone = "animate-loading bg-off";

export function SkeletonGrid() {
  return (
    <div className={toolGrid} role="status">
      <span className="sr-only">Loading</span>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} aria-hidden="true">
          <div className={clsx(bone, "aspect-4/3 rounded-pic")} />
          <div className={clsx(bone, "mt-3 h-4.5 w-7/10 rounded-lg")} />
          <div className={clsx(bone, "mt-2 h-3.5 w-9/20 rounded-lg")} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonRows() {
  return (
    <div role="status">
      <span className="sr-only">Loading</span>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className={rowGrid} aria-hidden="true">
          <div className={clsx(bone, "h-13 rounded-lg")} />
          <div className={clsx(bone, "h-5 w-7/10 rounded-lg")} />
          <div className={clsx(bone, "h-5 w-3/5 rounded-lg")} />
        </div>
      ))}
    </div>
  );
}

export function TrustedBadge() {
  return (
    <span className="inline-flex items-center gap-1 align-[-1px] text-sm/normal font-semibold whitespace-nowrap">
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 flex-none">
        <circle cx="8" cy="8" r="8" className="fill-act" />
        <path
          d="M4.5 8.2l2.4 2.4 4.6-5"
          fill="none"
          stroke="#fff"
          strokeWidth="1.8"
        />
      </svg>
      Trusted Lender
    </span>
  );
}

type AvailabilityProps = {
  booked: DateRange[];
  today: string;
  wanted?: DateRange | null;
  // Browse is a wall of cards, so there only a late tool gets a colour.
  inCard?: boolean;
};

// With dates chosen, answers "is it free then?"; without, "is it free now?".
export function Availability({
  booked,
  today,
  wanted,
  inCard = false,
}: AvailabilityProps) {
  const { text, isFree, isLate } = describe(booked, today, wanted);
  return (
    <p
      className={clsx(
        "font-semibold",
        inCard ? "text-[15px]" : "text-sm/normal",
        isLate && "text-late",
        !isLate && (isFree && !inCard ? "text-good" : "text-soft"),
      )}
    >
      {text}
    </p>
  );
}

function describe(
  booked: DateRange[],
  today: string,
  wanted?: DateRange | null,
): { text: string; isFree?: boolean; isLate?: boolean } {
  if (wanted) {
    return isBooked(booked, wanted, today)
      ? { text: "Booked on those days" }
      : { text: "Free for your dates", isFree: true };
  }
  const current = booked
    .filter((range) => range.startDate <= today)
    .sort((a, b) => a.endDate.localeCompare(b.endDate))[0];
  if (current) {
    const back = shortDay(current.endDate);
    return occupied(current, today).endDate === current.endDate
      ? { text: `Out until ${back}` }
      : { text: `Out. Was due back ${back}`, isLate: true };
  }
  const next = booked.map((range) => range.startDate).sort()[0];
  return {
    text: next ? `Free now, booked from ${shortDay(next)}` : "Free now",
    isFree: true,
  };
}

import type { ReactNode } from "react";
import type { ErrorCopy } from "@/lib/errors";
import { isBooked, occupied, shortDay } from "@/lib/dates";
import type { DateRange } from "../../convex/lib/dates";

type PageHeadProps = {
  title: string;
  intro?: string;
  action?: ReactNode;
};

export function PageHead({ title, intro, action }: PageHeadProps) {
  return (
    <div className="head">
      <div>
        <h1 tabIndex={-1}>{title}</h1>
        {intro && <p>{intro}</p>}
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
    <div className="blank">
      <h2>{title}</h2>
      <p>{body}</p>
      {children}
    </div>
  );
}

export function ErrorNote({ error }: { error: ErrorCopy | null }) {
  if (!error) return null;
  return (
    <div className="alert" role="alert">
      <b>{error.title}</b>
      {error.body}
    </div>
  );
}

export function SkeletonGrid() {
  return (
    <div className="grid" role="status">
      <span className="sr">Loading</span>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} aria-hidden="true">
          <div
            className="bone"
            style={{ aspectRatio: "4/3", borderRadius: 20 }}
          />
          <div
            className="bone"
            style={{ height: 18, width: "70%", marginTop: 12 }}
          />
          <div
            className="bone"
            style={{ height: 14, width: "45%", marginTop: 8 }}
          />
        </div>
      ))}
    </div>
  );
}

export function SkeletonRows() {
  return (
    <div role="status">
      <span className="sr">Loading</span>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="row" aria-hidden="true">
          <div className="bone" style={{ height: 52 }} />
          <div className="bone" style={{ height: 20, width: "70%" }} />
          <div className="bone" style={{ height: 20, width: "60%" }} />
        </div>
      ))}
    </div>
  );
}

export function TrustedBadge() {
  return (
    <span className="badge">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="8" fill="var(--act)" />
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
};

// With dates chosen, answers "is it free then?"; without, "is it free now?".
export function Availability({ booked, today, wanted }: AvailabilityProps) {
  if (wanted) {
    return isBooked(booked, wanted, today) ? (
      <p className="tag no">Booked on those days</p>
    ) : (
      <p className="tag">Free for your dates</p>
    );
  }
  const current = booked
    .filter((range) => range.startDate <= today)
    .sort((a, b) => a.endDate.localeCompare(b.endDate))[0];
  if (current) {
    return occupied(current, today).endDate === current.endDate ? (
      <p className="tag no">Out until {shortDay(current.endDate)}</p>
    ) : (
      <p className="tag late">Out. Was due back {shortDay(current.endDate)}</p>
    );
  }
  const next = booked.map((range) => range.startDate).sort()[0];
  return (
    <p className="tag">
      {next ? `Free now, booked from ${shortDay(next)}` : "Free now"}
    </p>
  );
}

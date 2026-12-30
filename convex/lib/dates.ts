import { fail } from "./errors";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const MAX_LOAN_DAYS = 30;
export const MAX_DAYS_AHEAD = 180;

// Dates are "YYYY-MM-DD" strings, so comparing them as text compares the days.
export type DateRange = { startDate: string; endDate: string };

export function toIsoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00Z`);
  // The round trip rejects days that do not exist, such as 2027-02-30.
  return !Number.isNaN(ms) && toIsoDate(ms) === value;
}

export function assertIsoDate(value: string): void {
  if (!isIsoDate(value)) {
    fail("INVALID_INPUT", "Dates must be real days written as YYYY-MM-DD.");
  }
}

// The server does not know the caller's time zone, and "today" can be two or
// three different dates around the world. Rules use whichever end is lenient:
// a day is over only once it is over everywhere (UTC-12), and has begun as soon
// as it has begun anywhere (UTC+14).
export function todayAroundTheWorld(now: number): {
  earliest: string;
  latest: string;
} {
  return {
    earliest: toIsoDate(now - 12 * HOUR_MS),
    latest: toIsoDate(now + 14 * HOUR_MS),
  };
}

export function rangesOverlap(a: DateRange, b: DateRange): boolean {
  return a.startDate <= b.endDate && b.startDate <= a.endDate;
}

// An overdue tool is still at the borrower's, so it is taken up to today.
export function occupied(range: DateRange, today: string): DateRange {
  return {
    startDate: range.startDate,
    endDate: range.endDate < today ? today : range.endDate,
  };
}

export function isBooked(
  booked: DateRange[],
  wanted: DateRange,
  today: string,
): boolean {
  return booked.some((range) => rangesOverlap(occupied(range, today), wanted));
}

export function assertBookableRange(range: DateRange, now: number): void {
  assertIsoDate(range.startDate);
  assertIsoDate(range.endDate);

  const start = Date.parse(range.startDate);
  const days = (Date.parse(range.endDate) - start) / DAY_MS + 1;
  if (days < 1) {
    fail("INVALID_INPUT", "The end date cannot be before the start date.");
  }
  if (days > MAX_LOAN_DAYS) {
    fail("INVALID_INPUT", `A loan can last at most ${MAX_LOAN_DAYS} days.`);
  }
  if (range.startDate < todayAroundTheWorld(now).earliest) {
    fail("INVALID_INPUT", "The start date is in the past.");
  }
  if (start > now + MAX_DAYS_AHEAD * DAY_MS) {
    fail(
      "INVALID_INPUT",
      `Loans can start at most ${MAX_DAYS_AHEAD} days ahead.`,
    );
  }
}

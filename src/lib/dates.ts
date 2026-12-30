import {
  addDays as addDaysToDate,
  differenceInCalendarDays,
  format,
  parseISO,
} from "date-fns";
import {
  type DateRange,
  isIsoDate,
  MAX_DAYS_AHEAD,
  MAX_LOAN_DAYS,
  rangesOverlap,
} from "../../convex/lib/dates";

// Days are stored as "YYYY-MM-DD" text, because a loan is for a day and not a
// moment in one time zone. < and > compare them. date-fns does the arithmetic,
// and the limits come from the backend's own file so the two cannot drift apart.

export const toDate = (day: string) => parseISO(day);
export const toDay = (date: Date) => format(date, "yyyy-MM-dd");

export function addDays(day: string, count: number): string {
  return toDay(addDaysToDate(toDate(day), count));
}

export function daysBetween(from: string, to: string): number {
  return differenceInCalendarDays(toDate(to), toDate(from));
}

export function lastStartDay(today: string): string {
  return addDays(today, MAX_DAYS_AHEAD);
}

export function countDays(count: number): string {
  return `${count} ${count === 1 ? "day" : "days"}`;
}

export const shortDay = (day: string) => format(toDate(day), "d MMM");
export const fullDay = (day: string) => format(toDate(day), "EEE d MMM");

export function formatRange({ startDate, endDate }: DateRange): string {
  if (startDate === endDate) return shortDay(startDate);
  const sameMonth = startDate.slice(0, 7) === endDate.slice(0, 7);
  const from = sameMonth ? Number(startDate.slice(8)) : shortDay(startDate);
  return `${from} to ${shortDay(endDate)}`;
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

// What is wrong with the chosen dates, or null if they can be requested. This
// is only for quick feedback; the backend checks everything again.
export function dateProblem(
  { startDate, endDate }: DateRange,
  today: string,
): string | null {
  if (!isIsoDate(startDate)) return "Pick the first day you need it.";
  if (startDate < today)
    return "The first day has passed. Pick today or later.";
  if (startDate > lastStartDay(today)) {
    return `Loans can start up to ${MAX_DAYS_AHEAD} days ahead, so by ${shortDay(lastStartDay(today))}.`;
  }
  if (!isIsoDate(endDate)) {
    return `From ${fullDay(startDate)}. Now pick the last day.`;
  }
  if (endDate < startDate) return "The last day is before the first day.";
  if (daysBetween(startDate, endDate) + 1 > MAX_LOAN_DAYS) {
    return `A loan can last up to ${MAX_LOAN_DAYS} days. Pick an earlier last day.`;
  }
  return null;
}

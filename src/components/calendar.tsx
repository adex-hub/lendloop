"use client";

import clsx from "clsx";
import { useState } from "react";
import { enGB } from "date-fns/locale";
import {
  DayButton,
  type DayButtonProps,
  DayPicker,
  labelDayButton,
} from "react-day-picker";
import {
  addDays,
  dateProblem,
  lastStartDay,
  occupied,
  toDate,
  toDay,
} from "@/lib/dates";
import { type DateRange, MAX_LOAN_DAYS } from "../../convex/lib/dates";

type CalendarProps = {
  dates: DateRange;
  onChange: (dates: DateRange) => void;
  booked: DateRange[];
  today: string;
  months?: number;
};

const navButton =
  "grid size-11 place-items-center rounded-full hover:bg-wash aria-disabled:cursor-default aria-disabled:opacity-35";

const classNames = {
  months: "flex items-start gap-8",
  month: "grid flex-1 grid-cols-[44px_1fr_44px] items-center",
  month_caption: "col-start-2 row-start-1 text-center font-bold",
  button_previous: clsx(navButton, "col-start-1 row-start-1"),
  button_next: clsx(navButton, "col-start-3 row-start-1"),
  chevron: "size-4.5",
  month_grid: "col-span-full w-full table-fixed border-collapse",
  weekday: "pt-0.5 pb-1.5 text-[13px] font-medium text-soft",
  day: "py-px",
};

// Only one of these applies to a day, so no two classes fight over a colour.
function dayColor(day: DayButtonProps["modifiers"]): string {
  if (day.booked) {
    const clash = day.selected ? "bg-late-wash text-late" : "bg-wash text-soft";
    return `${clash} cursor-not-allowed line-through`;
  }
  if (day.range_start || day.range_end)
    return "bg-act font-semibold text-white";
  if (day.range_middle || day.preview) return "bg-pick";
  if (day.disabled) return "text-mute";
  return "hover:bg-wash";
}

function dayShape(day: DayButtonProps["modifiers"]): string {
  if (day.booked || day.range_middle) return "";
  if (day.preview) {
    if (day.range_start) return "rounded-l-[10px]";
    return day.previewEnd ? "rounded-r-[10px]" : "";
  }
  if (day.range_start && !day.range_end) return "rounded-l-[10px]";
  if (day.range_end && !day.range_start) return "rounded-r-[10px]";
  return "rounded-[10px]";
}

function Day(props: DayButtonProps) {
  return (
    <DayButton
      {...props}
      className={clsx(
        "h-10.5 w-full tabular-nums",
        dayColor(props.modifiers),
        dayShape(props.modifiers),
        props.modifiers.today &&
          "relative after:absolute after:bottom-1.5 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-current",
      )}
    />
  );
}

// The first click sets the first day and the second sets the last. After that,
// or if the range was too long, the next click fixes or restarts it.
export function isPickingLastDay(dates: DateRange, today: string): boolean {
  const { startDate } = dates;
  const isStartFine =
    dateProblem({ startDate, endDate: startDate }, today) === null;
  return isStartFine && dateProblem(dates, today) !== null;
}

// React DayPicker works in Date objects and the app in "YYYY-MM-DD" text, so
// this is where the two meet.
export function Calendar({
  dates,
  onChange,
  booked,
  today,
  months = 1,
}: CalendarProps) {
  const [hovered, setHovered] = useState("");
  const firstDay = toDate(today);
  const lastDay = toDate(addDays(lastStartDay(today), MAX_LOAN_DAYS - 1));
  const start = dates.startDate ? toDate(dates.startDate) : undefined;
  const end = dates.endDate ? toDate(dates.endDate) : undefined;
  const taken = booked.map((range) => {
    const { startDate, endDate } = occupied(range, today);
    return { from: toDate(startDate), to: toDate(endDate) };
  });

  // While you pick the last day, show the range you would get.
  const isPickingLast = isPickingLastDay(dates, today);
  const preview =
    isPickingLast && !dates.endDate && hovered > dates.startDate
      ? { from: start, to: toDate(hovered) }
      : undefined;

  // A day before the first one starts again.
  function choose(day: string) {
    onChange(
      isPickingLast && day >= dates.startDate
        ? { startDate: dates.startDate, endDate: day }
        : { startDate: day, endDate: "" },
    );
  }

  return (
    <DayPicker
      mode="range"
      navLayout="around"
      locale={enGB}
      today={firstDay}
      defaultMonth={start}
      startMonth={firstDay}
      endMonth={lastDay}
      selected={{ from: start, to: end ?? start }}
      onSelect={(_range, clicked) => choose(toDay(clicked))}
      disabled={[{ before: firstDay }, { after: lastDay }, ...taken]}
      modifiers={{
        booked: taken,
        preview,
        previewEnd: preview?.to,
      }}
      numberOfMonths={months}
      onDayMouseEnter={(date) => setHovered(toDay(date))}
      onDayMouseLeave={() => setHovered("")}
      classNames={classNames}
      components={{ DayButton: Day }}
      labels={{
        labelDayButton: (date, modifiers, options, dateLib) =>
          labelDayButton(date, modifiers, options, dateLib) +
          (modifiers.booked ? ", booked" : ""),
      }}
    />
  );
}

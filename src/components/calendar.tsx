"use client";

import { enGB } from "date-fns/locale";
import { DayPicker, labelDayButton } from "react-day-picker";
import { addDays, lastStartDay, occupied, toDate, toDay } from "@/lib/dates";
import { type DateRange, MAX_LOAN_DAYS } from "../../convex/lib/dates";

type CalendarProps = {
  dates: DateRange;
  onChange: (dates: DateRange) => void;
  booked: DateRange[];
  today: string;
};

const classNames = {
  month: "calmonth",
  month_caption: "calcaption",
  button_previous: "calnav",
  button_next: "calnav",
  chevron: "calchevron",
  month_grid: "cal",
  disabled: "past",
  range_start: "a",
  range_middle: "in",
  range_end: "b",
};

// React DayPicker works in Date objects and the app in "YYYY-MM-DD" text, so
// this is where the two meet.
export function Calendar({ dates, onChange, booked, today }: CalendarProps) {
  const firstDay = toDate(today);
  const lastDay = toDate(addDays(lastStartDay(today), MAX_LOAN_DAYS - 1));
  const start = dates.startDate ? toDate(dates.startDate) : undefined;
  const end = dates.endDate ? toDate(dates.endDate) : undefined;
  const taken = booked.map((range) => {
    const { startDate, endDate } = occupied(range, today);
    return { from: toDate(startDate), to: toDate(endDate) };
  });

  // The first click sets the first day and the second sets the last. A third
  // click, or a day before the first, starts again.
  function choose(day: string) {
    const isLastDay =
      dates.startDate !== "" && !dates.endDate && day >= dates.startDate;
    onChange(
      isLastDay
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
      modifiers={{ booked: taken }}
      modifiersClassNames={{ booked: "bk" }}
      classNames={classNames}
      labels={{
        labelDayButton: (date, modifiers, options, dateLib) =>
          labelDayButton(date, modifiers, options, dateLib) +
          (modifiers.booked ? ", booked" : ""),
      }}
    />
  );
}

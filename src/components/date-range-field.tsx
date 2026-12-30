"use client";

import { Popover } from "@base-ui/react/popover";
import clsx from "clsx";
import { useId, useRef, useState } from "react";
import { dateProblem, fullDay } from "@/lib/dates";
import type { DateRange } from "../../convex/lib/dates";
import { NO_DATES } from "./browse-state";
import { Calendar, isPickingLastDay } from "./calendar";

type DateRangeFieldProps = {
  dates: DateRange;
  onChange: (dates: DateRange) => void;
  today: string;
};

// Two buttons that share one calendar. Picks are kept in `draft` and handed
// over once they make a full range, so closing halfway changes nothing.
export function DateRangeField({
  dates,
  onChange,
  today,
}: DateRangeFieldProps) {
  const id = useId();
  const field = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<DateRange | null>(null);
  const [triggerId, setTriggerId] = useState<string | null>(null);

  const shown = draft ?? dates;
  const isPickingLast = draft !== null && isPickingLastDay(draft, today);

  function open(trigger: string) {
    setTriggerId(trigger);
    if (trigger === `${id}-last` && dates.startDate) {
      setDraft({ ...dates, endDate: "" });
    } else {
      setDraft(dates.endDate ? dates : NO_DATES);
    }
  }

  return (
    <div
      ref={field}
      className="flex w-full rounded-[14px] border border-control md:w-auto"
      role="group"
      aria-label="When do you need it?"
    >
      <Popover.Root
        open={draft !== null}
        triggerId={triggerId}
        onOpenChange={(isOpen, { trigger }) => {
          if (isOpen) open(trigger?.id ?? `${id}-first`);
          else setDraft(null);
        }}
      >
        <DayTrigger
          id={`${id}-first`}
          label="First day"
          day={shown.startDate}
          isActive={draft !== null && !isPickingLast}
          className="rounded-l-[13px]"
        />
        <DayTrigger
          id={`${id}-last`}
          label="Last day"
          day={shown.endDate}
          isActive={isPickingLast}
          className={clsx(
            "border-l border-line",
            !dates.startDate && "rounded-r-[13px]",
          )}
        />
        <Popover.Portal>
          <Popover.Positioner
            anchor={field}
            className="z-20"
            align="start"
            sideOffset={8}
            collisionPadding={12}
          >
            <Popover.Popup
              aria-label="Pick your dates"
              className="max-h-(--available-height) w-[min(368px,calc(100vw-24px))] origin-(--transform-origin) overflow-auto rounded-pic border border-line bg-white p-4 shadow-[0_16px_48px_#1b1b1f26] transition-[scale,opacity] duration-150 ease-out data-ending-style:scale-98 data-ending-style:opacity-0 data-starting-style:scale-98 data-starting-style:opacity-0 md:w-172 md:p-5"
              // Start on a day, not on the "previous month" button.
              initialFocus={() =>
                document.querySelector<HTMLElement>(
                  "[data-range-calendar] [data-day] button[tabindex='0']",
                )
              }
            >
              {draft && (
                <div data-range-calendar>
                  <Calendar
                    // The other button may want to start in another month.
                    key={triggerId}
                    dates={draft}
                    booked={[]}
                    today={today}
                    // The popup only exists after a click, so there is always
                    // a window to measure.
                    months={matchMedia("(min-width: 48rem)").matches ? 2 : 1}
                    onChange={(range) => {
                      if (dateProblem(range, today) === null) {
                        onChange(range);
                        setDraft(null);
                      } else {
                        setDraft(range);
                      }
                    }}
                  />
                  <p
                    className={clsx(
                      "mt-3 min-h-6 text-[15px]",
                      draft.endDate && dateProblem(draft, today)
                        ? "font-semibold text-late"
                        : "text-soft",
                    )}
                    role="status"
                  >
                    {dateProblem(draft, today) ??
                      "Pick a new first day to change your dates."}
                  </p>
                </div>
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      {(dates.startDate || dates.endDate) && (
        <button
          type="button"
          className="rounded-r-[13px] border-l border-line px-3 font-semibold hover:bg-wash md:px-3.5"
          onClick={() => {
            onChange(NO_DATES);
            // This button is about to go away, so keep keyboard focus nearby.
            document.getElementById(`${id}-first`)?.focus();
          }}
        >
          Clear
        </button>
      )}
    </div>
  );
}

type DayTriggerProps = {
  id: string;
  label: string;
  day: string;
  isActive: boolean;
  className: string;
};

function DayTrigger({ id, label, day, isActive, className }: DayTriggerProps) {
  return (
    <Popover.Trigger
      id={id}
      className={clsx(
        "min-h-14 flex-1 px-3 py-1.5 text-left hover:bg-wash md:w-36 md:flex-none md:px-3.5",
        isActive && "shadow-[inset_0_-3px_0_var(--color-act)]",
        className,
      )}
    >
      <span className="block text-[13px] font-semibold">{label}</span>
      <span className={clsx("block", !day && "text-soft")}>
        {day ? fullDay(day) : "Add a day"}
      </span>
    </Popover.Trigger>
  );
}

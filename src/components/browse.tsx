"use client";

import clsx from "clsx";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { useEffect, useState } from "react";
import { dateProblem, formatRange, isBooked, lastStartDay } from "@/lib/dates";
import { CATEGORIES, entries } from "@/lib/tools";
import { useToday } from "@/lib/use-today";
import { api } from "../../convex/_generated/api";
import type { DateRange } from "../../convex/lib/dates";
import { button } from "./button";
import { NO_DATES, useBrowseState } from "./browse-state";
import { LoadBoundary } from "./load-boundary";
import { ToolPicture } from "./tool-picture";
import {
  Availability,
  Blank,
  SkeletonGrid,
  toolGrid,
  TrustedBadge,
} from "./ui";

type Tool = FunctionReturnType<typeof api.tools.browse>[number];

export function Browse() {
  return (
    <>
      <h1>What do you need to borrow?</h1>
      <Finder />
      <LoadBoundary what="the tools">
        <Results />
      </LoadBoundary>
    </>
  );
}

const dateLabel =
  "flex-1 px-2.5 pt-1.5 pb-1 text-[13px] font-semibold md:flex-none md:px-3.5";
const dateInput =
  "block min-h-7 w-full text-base font-normal outline-0 focus-visible:outline-0 md:w-34";

function Finder() {
  const today = useToday();
  const { dates, setDates, category, setCategory } = useBrowseState();
  const problem = dateProblem(dates, today);
  return (
    <>
      <div className="mt-4 mb-5.5 flex flex-wrap items-center gap-3 md:mt-5 md:mb-7 md:gap-x-5">
        <div
          className="flex w-full overflow-hidden rounded-[14px] border border-control focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-act md:w-auto"
          role="group"
          aria-label="When do you need it?"
        >
          <label className={dateLabel}>
            First day
            <input
              type="date"
              className={dateInput}
              min={today}
              max={lastStartDay(today)}
              value={dates.startDate}
              onChange={(event) =>
                setDates({ ...dates, startDate: event.target.value })
              }
            />
          </label>
          <label className={clsx(dateLabel, "border-l border-line")}>
            Last day
            <input
              type="date"
              className={dateInput}
              min={dates.startDate || today}
              value={dates.endDate}
              onChange={(event) =>
                setDates({ ...dates, endDate: event.target.value })
              }
            />
          </label>
          {(dates.startDate || dates.endDate) && (
            <button
              type="button"
              className="border-l border-line px-2.5 font-semibold hover:bg-wash md:px-3.5"
              onClick={() => setDates(NO_DATES)}
            >
              Clear
            </button>
          )}
        </div>
        <div
          className="-mx-4 flex max-w-screen gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:p-0"
          role="group"
          aria-label="Category"
        >
          {entries({ all: "All", ...CATEGORIES }).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="min-h-11 flex-none rounded-full border border-line bg-white px-3.5 whitespace-nowrap hover:bg-wash aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
              aria-pressed={category === key}
              onClick={() => setCategory(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {(dates.startDate === "") !== (dates.endDate === "") && (
        <p className="mb-6 text-soft" role="status">
          {problem}
        </p>
      )}
      {dates.startDate && dates.endDate && problem && (
        <div
          className="mb-6 rounded-xl bg-late-wash px-3.5 py-3 text-late-deep"
          role="alert"
        >
          <b className="block">Check your dates</b>
          {problem}
        </div>
      )}
    </>
  );
}

function Results() {
  const today = useToday();
  const { dates, setDates, category, setCategory } = useBrowseState();
  const fresh = useQuery(api.tools.browse, {
    today,
    category: category === "all" ? undefined : category,
  });

  // Keep showing the last list while the next category loads, so the page does
  // not flash empty on every click.
  const [tools, setTools] = useState(fresh);
  if (fresh !== undefined && fresh !== tools) setTools(fresh);

  if (tools === undefined) return <SkeletonGrid />;
  if (tools.length === 0) {
    return category === "all" ? (
      <Blank
        title="No tools listed yet"
        body="Be the first. A drill you use twice a year is a good start."
      >
        <Link className={button({ tone: "primary" })} href="/listings">
          Go to My listings
        </Link>
      </Blank>
    ) : (
      <Blank
        title={`Nothing in ${CATEGORIES[category].toLowerCase()} right now`}
        body="Try another category, or see everything."
      >
        <button
          type="button"
          className={button()}
          onClick={() => setCategory("all")}
        >
          Show all tools
        </button>
      </Blank>
    );
  }

  const wanted = dateProblem(dates, today) === null ? dates : null;
  const isAway = (tool: Tool) =>
    wanted ? isBooked(tool.bookedRanges, wanted, today) : !tool.isAvailable;
  const grid = (items: Tool[]) => (
    <ToolGrid items={items} isAway={isAway} wanted={wanted} today={today} />
  );

  const free = tools.filter((tool) => !isAway(tool));
  const away = tools.filter(isAway);
  return (
    <div
      className={
        fresh === undefined
          ? "opacity-60 transition-opacity duration-150"
          : undefined
      }
    >
      <ReturnToCard />
      {!wanted && grid(tools)}
      {wanted && free.length > 0 && (
        <>
          <h2 className="mb-4 text-xl/heading">Free {formatRange(wanted)}</h2>
          {grid(free)}
        </>
      )}
      {wanted && free.length === 0 && (
        <Blank
          title="Nothing is free on those days"
          body="Try other dates, or another category."
        >
          <button
            type="button"
            className={button()}
            onClick={() => setDates(NO_DATES)}
          >
            Clear dates
          </button>
        </Blank>
      )}
      {wanted && away.length > 0 && (
        <>
          <h2 className="mt-11 mb-4 text-xl/heading">Booked on those days</h2>
          {grid(away)}
        </>
      )}
    </div>
  );
}

type ToolGridProps = {
  items: Tool[];
  isAway: (tool: Tool) => boolean;
  wanted: DateRange | null;
  today: string;
};

function ToolGrid({ items, isAway, wanted, today }: ToolGridProps) {
  const { openedRef } = useBrowseState();
  return (
    <ul className={toolGrid}>
      {items.map((tool) => (
        <li key={tool._id}>
          <Link
            id={`card-${tool._id}`}
            className="group block rounded-pic"
            href={`/tools/${tool._id}`}
            onClick={() => {
              openedRef.current = { toolId: tool._id, scrollY: window.scrollY };
            }}
          >
            <ToolPicture
              of={tool.picture}
              className={clsx(
                "mb-[11px] aspect-4/3 rounded-2xl p-[8%] md:rounded-pic [&_svg]:transition-[scale] [&_svg]:duration-250 [&_svg]:ease-settle group-hover:[&_svg]:scale-105",
                isAway(tool) && "opacity-55",
              )}
            />
            <h3 className="line-clamp-2 text-base/[1.3] tracking-[-0.01em] md:text-[17px]/[1.3]">
              {tool.name}
            </h3>
            <p className="text-[15px] text-soft">
              {tool.isMine ? (
                "Your listing"
              ) : (
                <>
                  From {tool.owner.displayName}{" "}
                  {tool.owner.isTrustedLender && <TrustedBadge />}
                </>
              )}
            </p>
            <Availability
              booked={tool.bookedRanges}
              today={today}
              wanted={wanted}
              inCard
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Coming back from a tool, go to where you were instead of the top.
function ReturnToCard() {
  const { openedRef } = useBrowseState();
  useEffect(() => {
    const last = openedRef.current;
    if (!last) return;
    openedRef.current = null;
    window.scrollTo(0, last.scrollY);
    document
      .getElementById(`card-${last.toolId}`)
      ?.focus({ preventScroll: true });
  }, [openedRef]);
  return null;
}

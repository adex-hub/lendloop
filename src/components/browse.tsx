"use client";

import clsx from "clsx";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { useEffect, useState } from "react";
import { dateProblem, formatRange, lastStartDay } from "@/lib/dates";
import { CATEGORIES, entries } from "@/lib/tools";
import { useInfiniteList } from "@/lib/use-infinite-list";
import { useToday } from "@/lib/use-today";
import { api } from "../../convex/_generated/api";
import type { DateRange } from "../../convex/lib/dates";
import { button } from "./button";
import { NO_DATES, useBrowseState } from "./browse-state";
import { LoadBoundary } from "./load-boundary";
import { LoadMore } from "./load-more";
import { ToolPicture } from "./tool-picture";
import {
  Availability,
  Blank,
  SkeletonGrid,
  toolGrid,
  TrustedBadge,
} from "./ui";

type Tool = FunctionReturnType<typeof api.tools.browse>["page"][number];

// Fills whole rows at two, three or four cards across.
const PAGE_SIZE = 24;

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
  const { dates, category } = useBrowseState();
  const wanted = dateProblem(dates, today) === null ? dates : null;
  const list = useInfiniteList(
    api.tools.browse,
    {
      today,
      category: category === "all" ? undefined : category,
      freeDuring: wanted ?? undefined,
    },
    PAGE_SIZE,
  );

  // Keep showing the last list while a new filter loads, so the page does not
  // flash empty on every click.
  const current = { tools: list.items, wanted };
  const [last, setLast] = useState<typeof current | null>(null);
  if (!list.isLoading && list.items !== last?.tools) setLast(current);
  const shown = list.isLoading ? last : current;

  if (shown === null) return <SkeletonGrid />;
  if (shown.tools.length === 0 && !list.isLoading && !list.hasNextPage) {
    return <NothingFound />;
  }
  return (
    <div
      className={
        list.isLoading
          ? "opacity-60 transition-opacity duration-150"
          : undefined
      }
    >
      {!list.isLoading && <ReturnToCard {...list} />}
      {shown.wanted && shown.tools.length > 0 && (
        <h2 className="mb-4 text-xl/heading">
          Free {formatRange(shown.wanted)}
        </h2>
      )}
      {shown.tools.length > 0 ? (
        <ToolGrid items={shown.tools} wanted={shown.wanted} today={today} />
      ) : (
        <SkeletonGrid />
      )}
      <LoadMore {...list} />
    </div>
  );
}

function NothingFound() {
  const today = useToday();
  const { dates, setDates, category, setCategory } = useBrowseState();
  if (dateProblem(dates, today) === null) {
    return (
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
    );
  }
  if (category !== "all") {
    return (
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
  return (
    <Blank
      title="No tools listed yet"
      body="Be the first. A drill you use twice a year is a good start."
    >
      <Link className={button({ tone: "primary" })} href="/listings">
        Go to My listings
      </Link>
    </Blank>
  );
}

type ToolGridProps = {
  items: Tool[];
  wanted: DateRange | null;
  today: string;
};

function ToolGrid({ items, wanted, today }: ToolGridProps) {
  const { openedRef } = useBrowseState();
  return (
    <ul className={toolGrid}>
      {items.map((tool, index) => (
        <li key={tool._id}>
          <Link
            id={`card-${tool._id}`}
            className="group block rounded-pic"
            href={`/tools/${tool._id}`}
            onClick={() => {
              openedRef.current = {
                toolId: tool._id,
                index,
                scrollY: window.scrollY,
              };
            }}
          >
            <ToolPicture
              of={tool.picture}
              className={clsx(
                "mb-[11px] aspect-4/3 rounded-2xl p-[8%] md:rounded-pic [&_svg]:transition-[scale] [&_svg]:duration-250 [&_svg]:ease-settle group-hover:[&_svg]:scale-105",
                !wanted && !tool.isAvailable && "opacity-55",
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

type ReturnToCardProps = {
  items: Tool[];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
};

// Coming back from a tool, go to where you were instead of the top. The list
// starts again from its first page, so load pages until your card is there.
function ReturnToCard({
  items,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: ReturnToCardProps) {
  const { openedRef } = useBrowseState();
  useEffect(() => {
    const last = openedRef.current;
    if (!last || isFetchingNextPage) return;
    const card = document.getElementById(`card-${last.toolId}`);
    // The tool may be gone by now, so stop once its place in the list is loaded.
    if (!card && items.length <= last.index && hasNextPage) {
      fetchNextPage();
      return;
    }
    openedRef.current = null;
    window.scrollTo(0, last.scrollY);
    card?.focus({ preventScroll: true });
  }, [openedRef, items, hasNextPage, isFetchingNextPage, fetchNextPage]);
  return null;
}

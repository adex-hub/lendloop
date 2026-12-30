"use client";

import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { useEffect, useState } from "react";
import { dateProblem, formatRange, isBooked, lastStartDay } from "@/lib/dates";
import { CATEGORIES, entries } from "@/lib/tools";
import { useToday } from "@/lib/use-today";
import { api } from "../../convex/_generated/api";
import type { DateRange } from "../../convex/lib/dates";
import { NO_DATES, useBrowseState } from "./browse-state";
import { LoadBoundary } from "./load-boundary";
import { ToolPicture } from "./tool-picture";
import { Availability, Blank, SkeletonGrid, TrustedBadge } from "./ui";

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

function Finder() {
  const today = useToday();
  const { dates, setDates, category, setCategory } = useBrowseState();
  const problem = dateProblem(dates, today);
  return (
    <>
      <div className="find">
        <div className="when" role="group" aria-label="When do you need it?">
          <label>
            First day
            <input
              type="date"
              min={today}
              max={lastStartDay(today)}
              value={dates.startDate}
              onChange={(event) =>
                setDates({ ...dates, startDate: event.target.value })
              }
            />
          </label>
          <label>
            Last day
            <input
              type="date"
              min={dates.startDate || today}
              value={dates.endDate}
              onChange={(event) =>
                setDates({ ...dates, endDate: event.target.value })
              }
            />
          </label>
          {(dates.startDate || dates.endDate) && (
            <button type="button" onClick={() => setDates(NO_DATES)}>
              Clear
            </button>
          )}
        </div>
        <div className="chips" role="group" aria-label="Category">
          {entries({ all: "All", ...CATEGORIES }).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={category === key}
              onClick={() => setCategory(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {(dates.startDate === "") !== (dates.endDate === "") && (
        <p className="soft" role="status" style={{ marginBottom: 24 }}>
          {problem}
        </p>
      )}
      {dates.startDate && dates.endDate && problem && (
        <div className="alert" role="alert" style={{ marginBottom: 24 }}>
          <b>Check your dates</b>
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
        <Link className="btn btn-primary" href="/listings">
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
          className="btn"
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
    <div className={fresh === undefined ? "dim" : undefined}>
      <ReturnToCard />
      {!wanted && grid(tools)}
      {wanted && free.length > 0 && (
        <>
          <h2 className="sect">Free {formatRange(wanted)}</h2>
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
            className="btn"
            onClick={() => setDates(NO_DATES)}
          >
            Clear dates
          </button>
        </Blank>
      )}
      {wanted && away.length > 0 && (
        <>
          <h2 className="sect" style={{ marginTop: 44 }}>
            Booked on those days
          </h2>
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
    <ul className="grid">
      {items.map((tool) => (
        <li key={tool._id}>
          <Link
            id={`card-${tool._id}`}
            className={isAway(tool) ? "card away" : "card"}
            href={`/tools/${tool._id}`}
            onClick={() => {
              openedRef.current = { toolId: tool._id, scrollY: window.scrollY };
            }}
          >
            <ToolPicture of={tool.picture} />
            <h3>{tool.name}</h3>
            <p>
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

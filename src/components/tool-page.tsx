"use client";

import clsx from "clsx";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import {
  countDays,
  dateProblem,
  daysBetween,
  formatRange,
  describeRange,
  isBooked,
  shortDay,
} from "@/lib/dates";
import { CATEGORIES, CONDITIONS } from "@/lib/tools";
import { useAction } from "@/lib/use-action";
import { useToday } from "@/lib/use-today";
import { api } from "../../convex/_generated/api";
import type { DateRange } from "../../convex/lib/dates";
import { button } from "./button";
import { useBrowseState } from "./browse-state";
import { Calendar } from "./calendar";
import { LoadBoundary } from "./load-boundary";
import { ToolPicture } from "./tool-picture";
import { Blank, ErrorNote, SkeletonRows, TrustedBadge } from "./ui";

type Tool = NonNullable<FunctionReturnType<typeof api.tools.get>>;

export function ToolPage({ params }: { params: Promise<{ toolId: string }> }) {
  const { toolId } = use(params);
  return (
    <>
      <Link
        className={button({ tone: "text", size: "inline" })}
        href="/browse"
        scroll={false}
      >
        ← All tools
      </Link>
      <LoadBoundary what="this tool">
        <ToolDetails key={toolId} toolId={toolId} />
      </LoadBoundary>
    </>
  );
}

const fact = "flex justify-between gap-4 border-t border-line py-[11px]";
const panelTitle =
  "text-[21px]/[1.35] font-semibold tracking-[-0.015em] wrap-anywhere";
const chosenDay =
  "rounded-md bg-pick px-1.5 py-px whitespace-nowrap text-inherit";

function ToolDetails({ toolId }: { toolId: string }) {
  const today = useToday();
  const tool = useQuery(api.tools.get, { toolId, today });
  if (tool === undefined) return <SkeletonRows />;
  if (tool === null) {
    return (
      <Blank
        title="This tool isn’t listed any more"
        body="Its owner or an admin removed it."
      >
        <Link className={button({ tone: "primary" })} href="/browse">
          Browse tools
        </Link>
      </Blank>
    );
  }
  return (
    <div className="mt-2 grid items-start gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(340px,1fr)]">
      <ToolPicture
        of={tool.picture}
        className="aspect-16/10 rounded-[18px] p-[4%] md:rounded-3xl"
      />
      <div className="grid gap-4.5 wrap-anywhere lg:col-start-1">
        <h1>{tool.name}</h1>
        <p className="max-w-[64ch]">{tool.description}</p>
        <dl>
          <div className={fact}>
            <dt className="text-soft">Lent by</dt>
            <dd className="text-right font-semibold">
              {tool.isMine ? "You" : tool.owner.displayName}{" "}
              {tool.owner.isTrustedLender && <TrustedBadge />}
            </dd>
          </div>
          <div className={fact}>
            <dt className="text-soft">Condition</dt>
            <dd className="text-right font-semibold">
              {CONDITIONS[tool.condition]}
            </dd>
          </div>
          <div className={fact}>
            <dt className="text-soft">Category</dt>
            <dd className="text-right font-semibold">
              {CATEGORIES[tool.category]}
            </dd>
          </div>
        </dl>
      </div>
      <section
        className="-mx-1 grid gap-3.5 rounded-[18px] border border-line p-4 shadow-[0_10px_36px_#1b1b1f12] md:mx-0 md:rounded-pic md:p-5.5 lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        aria-label="Ask to borrow"
      >
        {tool.isMine ? (
          <>
            <h2 className={panelTitle}>This is your listing</h2>
            <p className="text-soft">
              Neighbors pick their dates here. You can’t borrow your own tool.
            </p>
            <Link className={button()} href="/listings">
              Go to My listings
            </Link>
          </>
        ) : (
          <RequestPanel tool={tool} today={today} />
        )}
      </section>
    </div>
  );
}

// "Cordless drill" reads as "your cordless drill"; "LED lamp" stays as typed.
function midSentence(name: string): string {
  return /^[A-Z][a-z]/.test(name)
    ? name.charAt(0).toLowerCase() + name.slice(1)
    : name;
}

type RequestPanelProps = {
  tool: Tool;
  today: string;
};

function RequestPanel({ tool, today }: RequestPanelProps) {
  const { dates, setDates } = useBrowseState();
  const request = useMutation(api.loans.request);
  const { busy, error, run } = useAction("request");
  const [sent, setSent] = useState<DateRange | null>(null);
  const sentHeading = useRef<HTMLHeadingElement>(null);
  const owner = tool.owner.displayName.split(" ")[0];

  useEffect(() => {
    if (sent) sentHeading.current?.focus();
  }, [sent]);
  // Next.js keeps recent pages alive in the background, so without this a
  // second visit would still say "You've asked".
  useEffect(() => () => setSent(null), []);

  if (sent) {
    const length = daysBetween(sent.startDate, sent.endDate) + 1;
    return (
      <>
        <h2 ref={sentHeading} tabIndex={-1} className={panelTitle}>
          You’ve asked {owner}
        </h2>
        <p>
          <b>{formatRange(sent)}</b>, {countDays(length)}. Nothing is booked
          until {owner} says yes.
        </p>
        <p className="text-soft">
          The answer will show in My requests, and you can cancel there too.
        </p>
        <Link className={button({ tone: "primary" })} href="/requests">
          See my requests
        </Link>
        <Link
          className={button({ tone: "text", size: "inline" })}
          href="/browse"
          scroll={false}
        >
          Keep browsing
        </Link>
      </>
    );
  }

  const invalid = dateProblem(dates, today);
  const problem =
    invalid ??
    (isBooked(tool.bookedRanges, dates, today)
      ? "It’s booked on some of those days. Pick days that aren’t crossed out."
      : null);
  const isOneDay = dates.startDate === dates.endDate;
  const hasBoth = dates.startDate !== "" && dates.endDate !== "";

  return (
    <>
      <h2 className={panelTitle}>
        Hi {owner}, could I borrow your {midSentence(tool.name)}{" "}
        {dates.startDate ? (
          <>
            {isOneDay ? "on" : "from"}{" "}
            <mark className={chosenDay}>{shortDay(dates.startDate)}</mark>
            {dates.endDate && !isOneDay && (
              <>
                {" "}
                to <mark className={chosenDay}>{shortDay(dates.endDate)}</mark>
              </>
            )}
          </>
        ) : (
          "for a few days"
        )}
        ?
      </h2>
      <Calendar
        dates={dates}
        onChange={setDates}
        booked={tool.bookedRanges}
        today={today}
      />
      <p
        className={clsx(
          "min-h-6 font-semibold",
          problem && hasBoth && "text-late",
        )}
        role="status"
      >
        {problem ?? describeRange(dates)}
      </p>
      <ErrorNote error={error} />
      <button
        type="button"
        className={button({ tone: "primary", size: "big" })}
        aria-disabled={problem !== null || busy}
        onClick={async () => {
          if (problem) return;
          if (await run(() => request({ toolId: tool._id, ...dates }))) {
            setSent(dates);
          }
        }}
      >
        {busy ? "Asking…" : `Ask ${owner}`}
      </button>
      <p className="text-[15px] text-soft">
        Asking doesn’t book it. {owner} says yes or no first.
      </p>
    </>
  );
}

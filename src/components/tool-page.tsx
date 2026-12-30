"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import {
  countDays,
  dateProblem,
  daysBetween,
  formatRange,
  fullDay,
  isBooked,
  shortDay,
} from "@/lib/dates";
import { CATEGORIES, CONDITIONS } from "@/lib/tools";
import { useAction } from "@/lib/use-action";
import { useToday } from "@/lib/use-today";
import { api } from "../../convex/_generated/api";
import type { DateRange } from "../../convex/lib/dates";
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
        className="btn btn-text"
        style={{ paddingLeft: 0 }}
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
        <Link className="btn btn-primary" href="/browse">
          Browse tools
        </Link>
      </Blank>
    );
  }
  return (
    <div className="tool">
      <ToolPicture of={tool.picture} />
      <div className="about">
        <h1>{tool.name}</h1>
        <p>{tool.description}</p>
        <dl className="facts">
          <div>
            <dt>Lent by</dt>
            <dd>
              {tool.isMine ? "You" : tool.owner.displayName}{" "}
              {tool.owner.isTrustedLender && <TrustedBadge />}
            </dd>
          </div>
          <div>
            <dt>Condition</dt>
            <dd>{CONDITIONS[tool.condition]}</dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>{CATEGORIES[tool.category]}</dd>
          </div>
        </dl>
      </div>
      <section className="panel" aria-label="Ask to borrow">
        {tool.isMine ? (
          <>
            <h2>This is your listing</h2>
            <p className="soft">
              Neighbors pick their dates here. You can’t borrow your own tool.
            </p>
            <Link className="btn" href="/listings">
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
        <h2 ref={sentHeading} tabIndex={-1}>
          You’ve asked {owner}
        </h2>
        <p>
          <b>{formatRange(sent)}</b>, {countDays(length)}. Nothing is booked
          until {owner} says yes.
        </p>
        <p className="soft">
          The answer will show in My requests, and you can cancel there too.
        </p>
        <Link className="btn btn-primary" href="/requests">
          See my requests
        </Link>
        <Link className="btn btn-text" href="/browse" scroll={false}>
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
  const hasBoth = dates.startDate !== "" && dates.endDate !== "";

  return (
    <>
      <h2>
        Hi {owner}, could I borrow your {midSentence(tool.name)}{" "}
        {dates.startDate ? (
          <>
            from <mark>{shortDay(dates.startDate)}</mark>
            {dates.endDate && (
              <>
                {" "}
                to <mark>{shortDay(dates.endDate)}</mark>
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
      <p className={problem && hasBoth ? "sum err" : "sum"} role="status">
        {problem ??
          `${fullDay(dates.startDate)} to ${fullDay(dates.endDate)}, ${countDays(daysBetween(dates.startDate, dates.endDate) + 1)}`}
      </p>
      <ErrorNote error={error} />
      <button
        type="button"
        className="btn btn-primary big"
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
      <p className="soft" style={{ fontSize: 15 }}>
        Asking doesn’t book it. {owner} says yes or no first.
      </p>
    </>
  );
}

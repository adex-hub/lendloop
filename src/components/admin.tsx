"use client";

import { Switch } from "@base-ui/react/switch";
import clsx from "clsx";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { formatRange } from "@/lib/dates";
import { focusRow } from "@/lib/focus";
import { describeActivity, stageOf } from "@/lib/loans";
import { CATEGORIES } from "@/lib/tools";
import { useAction } from "@/lib/use-action";
import { useInfiniteList } from "@/lib/use-infinite-list";
import { useToday } from "@/lib/use-today";
import { api } from "../../convex/_generated/api";
import { button } from "./button";
import { ConfirmDialog } from "./dialog";
import { LoadBoundary } from "./load-boundary";
import { LoadMore } from "./load-more";
import { LoanStatus } from "./loan-status";
import { ToolRow } from "./tool-row";
import { Blank, ErrorNote, PageHead, SkeletonRows } from "./ui";

const TABS = [
  { href: "/admin", label: "Listings" },
  { href: "/admin/members", label: "Members" },
  { href: "/admin/loans", label: "Loans" },
];

export function AdminTabs({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const me = useQuery(api.users.me);
  if (!me) return <SkeletonRows />;
  // Saves non-admins a confusing page. The real check is `requireAdmin` in
  // every admin function, which this cannot switch off.
  if (me.role !== "admin") {
    return (
      <>
        <PageHead title="Admins only" />
        <Blank
          title="Your account can’t open this page"
          body="Only an admin can see it. Ask a current admin for access."
        >
          <Link className={button({ tone: "primary" })} href="/browse">
            Browse tools
          </Link>
        </Blank>
      </>
    );
  }
  return (
    <>
      {/* Stays in view while the list scrolls. The negative margins let it
          cover the page's padding, so rows don't show around it. */}
      <div className="sticky top-0 z-5 -mx-4 mb-6 bg-white px-4 pt-3 md:-mx-5 md:px-5">
        <h1 tabIndex={-1} className="mb-2">
          Admin
        </h1>
        <nav
          className="flex gap-1.5 border-b border-line"
          aria-label="Admin sections"
        >
          {TABS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="-mb-px min-h-11 border-b-3 border-transparent px-3 py-2.5 font-medium text-soft aria-[current=page]:border-act aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
      {/* Stops focused rows and buttons from ending up behind it. */}
      <div className="**:scroll-mt-36">{children}</div>
    </>
  );
}

// ---- Listings

type ListedTool = FunctionReturnType<typeof api.tools.browse>["page"][number];

export function AdminListings() {
  return (
    <LoadBoundary what="the listings">
      <Listings />
    </LoadBoundary>
  );
}

function Listings() {
  const today = useToday();
  const list = useInfiniteList(api.tools.browse, { today });
  if (list.isLoading) return <SkeletonRows />;
  if (list.items.length === 0) {
    return (
      <Blank
        title="No tools listed"
        body="Listings show here as soon as a member adds one."
      />
    );
  }
  return (
    <>
      <ul className="border-t border-line">
        {list.items.map((tool) => (
          <ToolRow
            key={tool._id}
            tool={tool}
            today={today}
            details={`From ${tool.owner.displayName}, ${CATEGORIES[tool.category].toLowerCase()}`}
          >
            <RemoveListing tool={tool} />
          </ToolRow>
        ))}
      </ul>
      <LoadMore {...list} />
    </>
  );
}

function RemoveListing({ tool }: { tool: ListedTool }) {
  const [open, setOpen] = useState(false);
  const removeTool = useMutation(api.admin.removeTool);
  return (
    <>
      <button type="button" className={button()} onClick={() => setOpen(true)}>
        Remove<span className="sr-only"> {tool.name}</span>
      </button>
      {open && (
        <ConfirmDialog
          title={`Remove ${tool.name}?`}
          confirm="Remove listing"
          busy="Removing…"
          danger
          action="admin"
          onConfirm={() => removeTool({ toolId: tool._id })}
          onDone={() => {
            setOpen(false);
            toast.success(`Removed ${tool.name}`);
            focusRow(tool._id);
          }}
          onClose={() => setOpen(false)}
        >
          <p>
            This hides {tool.owner.displayName}’s listing from everyone and
            declines its waiting requests. You can’t undo this.
          </p>
          {tool.bookedRanges.length > 0 && (
            <p>
              Loans that are already approved carry on, and the tool still has
              to go back to its owner.
            </p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}

// ---- Members

type Member = FunctionReturnType<typeof api.admin.listUsers>["page"][number];

export function AdminMembers() {
  return (
    <LoadBoundary what="the members">
      <Members />
    </LoadBoundary>
  );
}

function Members() {
  const { items, isLoading, ...paging } = useInfiniteList(
    api.admin.listUsers,
    {},
  );
  if (isLoading) return <SkeletonRows />;
  return (
    <>
      <ul className="border-t border-line">
        {items.map((member) => (
          <MemberRow key={member._id} member={member} />
        ))}
      </ul>
      <LoadMore {...paging} />
    </>
  );
}

function MemberRow({ member }: { member: Member }) {
  const setTrustedLender = useMutation(api.admin.setTrustedLender);
  const { busy, error, run } = useAction("admin");
  const { displayName, isTrustedLender } = member;

  async function onToggle(checked: boolean) {
    const saved = await run(() =>
      setTrustedLender({ userId: member._id, isTrustedLender: checked }),
    );
    if (!saved) return;
    toast.success(
      checked
        ? `${displayName} is now a Trusted Lender`
        : `${displayName} is no longer a Trusted Lender`,
    );
  }

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4.5 gap-y-1.5 border-b border-line py-3">
      <h3 className="text-base/[1.3] tracking-[-0.005em] wrap-anywhere">
        {displayName}{" "}
        {member.role === "admin" && (
          <span className="text-[15px] text-soft">(admin)</span>
        )}
      </h3>
      <div>
        <label className="inline-flex min-h-11 items-center gap-3 font-medium">
          <span>
            Trusted Lender<span className="sr-only">: {displayName}</span>
          </span>
          <Switch.Root
            className="h-7 w-11.5 flex-none rounded-full bg-control p-[3px] transition-colors duration-150 data-checked:bg-act"
            checked={isTrustedLender}
            readOnly={busy}
            onCheckedChange={onToggle}
          >
            <Switch.Thumb className="block size-5.5 rounded-full bg-white transition-[translate] duration-150 ease-out data-checked:translate-x-4.5" />
          </Switch.Root>
        </label>
      </div>
      {error && (
        <div className="col-span-full">
          <ErrorNote error={error} />
        </div>
      )}
    </li>
  );
}

// ---- Loans

export function AdminLoans() {
  return (
    <LoadBoundary what="the loans">
      <Loans />
    </LoadBoundary>
  );
}

// On a phone each table row becomes a small card, so the column names go away
// and "From" and "To" take their place.
const cell = "wrap-anywhere md:py-[13px] md:pr-4 md:align-top";
const person = "max-md:col-start-1 max-md:text-soft";

function Loans() {
  const today = useToday();
  const { items, isLoading, ...paging } = useInfiniteList(
    api.admin.listLoans,
    {},
  );
  if (isLoading) return <SkeletonRows />;
  if (items.length === 0) {
    return (
      <Blank title="No loans yet" body="Every request and loan shows here." />
    );
  }
  return (
    <>
      <p className="mb-3.5 text-soft">
        Newest first. Only the owner and borrower can change a loan.
      </p>
      <table className="w-full">
        <thead className="max-md:hidden">
          <tr>
            {["Tool", "Owner", "Borrower", "Dates", "Status"].map((heading) => (
              <th
                key={heading}
                className="border-b border-line py-2 pr-4 text-left text-sm/normal font-medium text-soft"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((loan) => (
            <tr
              key={loan._id}
              className="border-b border-line max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-3 max-md:gap-y-0.5 max-md:py-3"
            >
              <td
                className={clsx(
                  cell,
                  "font-semibold max-md:col-span-full md:w-[34%]",
                )}
              >
                {loan.toolName}
              </td>
              <td
                className={clsx(
                  cell,
                  person,
                  "max-md:before:content-['From_']",
                )}
              >
                {loan.ownerName}
              </td>
              <td
                className={clsx(cell, person, "max-md:before:content-['To_']")}
              >
                {loan.borrowerName}
              </td>
              <td
                className={clsx(
                  cell,
                  "whitespace-nowrap tabular-nums max-md:col-start-2 max-md:row-start-2 max-md:text-right",
                )}
              >
                {formatRange(loan)}
              </td>
              <td
                className={clsx(
                  cell,
                  "max-md:col-start-2 max-md:row-start-3 max-md:text-right",
                )}
              >
                <LoanStatus stage={stageOf(loan, today)} />
                {loan.activity && (
                  <span className="block text-sm/normal text-soft">
                    {describeActivity(loan.activity, today)}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <LoadMore {...paging} />
    </>
  );
}

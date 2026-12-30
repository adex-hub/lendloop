"use client";

import { Switch } from "@base-ui/react/switch";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { formatRange } from "@/lib/dates";
import { focusRow } from "@/lib/focus";
import { stageOf } from "@/lib/loans";
import { CATEGORIES } from "@/lib/tools";
import { useAction } from "@/lib/use-action";
import { useInfiniteList } from "@/lib/use-infinite-list";
import { useToday } from "@/lib/use-today";
import { api } from "../../convex/_generated/api";
import { ConfirmDialog } from "./dialog";
import { LoadBoundary } from "./load-boundary";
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
          <Link className="btn btn-primary" href="/browse">
            Browse tools
          </Link>
        </Blank>
      </>
    );
  }
  return (
    <>
      <PageHead title="Admin" />
      <nav className="tabs" aria-label="Admin sections">
        {TABS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}

type LoadMoreProps = {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
};

function LoadMore({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: LoadMoreProps) {
  if (!hasNextPage) return null;
  return (
    <button
      type="button"
      className="btn more"
      aria-disabled={isFetchingNextPage}
      onClick={() => {
        if (!isFetchingNextPage) fetchNextPage();
      }}
    >
      {isFetchingNextPage ? "Loading…" : "Show more"}
    </button>
  );
}

// ---- Listings

type ListedTool = FunctionReturnType<typeof api.tools.browse>[number];

export function AdminListings() {
  return (
    <LoadBoundary what="the listings">
      <Listings />
    </LoadBoundary>
  );
}

function Listings() {
  const today = useToday();
  const tools = useQuery(api.tools.browse, { today });
  if (!tools) return <SkeletonRows />;
  if (tools.length === 0) {
    return (
      <Blank
        title="No tools listed"
        body="Listings show here as soon as a member adds one."
      />
    );
  }
  return (
    <ul className="rows">
      {tools.map((tool) => (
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
  );
}

function RemoveListing({ tool }: { tool: ListedTool }) {
  const [open, setOpen] = useState(false);
  const removeTool = useMutation(api.admin.removeTool);
  return (
    <>
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        Remove<span className="sr"> {tool.name}</span>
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
      <ul className="rows">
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
    <li className="row person">
      <h3>
        {displayName}{" "}
        {member.role === "admin" && <span className="soft">(admin)</span>}
      </h3>
      <div className="do">
        <label className="switch">
          <span>
            Trusted Lender<span className="sr">: {displayName}</span>
          </span>
          <Switch.Root
            className="track"
            checked={isTrustedLender}
            readOnly={busy}
            onCheckedChange={onToggle}
          >
            <Switch.Thumb className="thumb" />
          </Switch.Root>
        </label>
      </div>
      {error && (
        <div style={{ gridColumn: "1 / -1" }}>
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
      <p className="soft" style={{ marginBottom: 14 }}>
        Newest first. Only the owner and borrower can change a loan.
      </p>
      <table className="ledger">
        <thead>
          <tr>
            <th>Tool</th>
            <th>Owner</th>
            <th>Borrower</th>
            <th>Dates</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((loan) => (
            <tr key={loan._id}>
              <td>{loan.toolName}</td>
              <td className="o">{loan.ownerName}</td>
              <td className="p">{loan.borrowerName}</td>
              <td className="n">{formatRange(loan)}</td>
              <td className="st">
                <LoanStatus stage={stageOf(loan, today)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <LoadMore {...paging} />
    </>
  );
}

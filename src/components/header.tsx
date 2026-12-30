"use client";

import { UserButton } from "@clerk/nextjs";
import {
  Authenticated,
  useConvexConnectionState,
  useQuery,
} from "convex/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { stageOf } from "@/lib/loans";
import { useToday } from "@/lib/use-today";
import { api } from "../../convex/_generated/api";
import { LoadBoundary } from "./load-boundary";

type NavLink = { href: string; label: string; short: string; also?: string };

const LINKS: NavLink[] = [
  { href: "/browse", label: "Browse", short: "Browse", also: "/tools" },
  { href: "/listings", label: "My listings", short: "Listings" },
  { href: "/requests", label: "My requests", short: "Requests" },
  { href: "/incoming", label: "Incoming", short: "Incoming" },
];
const ADMIN_LINK: NavLink = { href: "/admin", label: "Admin", short: "Admin" };

export function Header() {
  return (
    <>
      <header className="top">
        <div className="wrap">
          <Link className="logo" href="/">
            LendLoop
          </Link>
          <Authenticated>
            <MemberNav />
            <div className="who">
              <UserButton />
            </div>
          </Authenticated>
        </div>
      </header>
      <OfflineNotice />
    </>
  );
}

function MemberNav() {
  const pathname = usePathname();
  const me = useQuery(api.users.me);
  // Hiding the link is only tidiness. The backend refuses non-admins itself.
  const links = me?.role === "admin" ? [...LINKS, ADMIN_LINK] : LINKS;
  return (
    <nav className="nav" aria-label="Main">
      <ul>
        {links.map(({ href, label, short, also }) => {
          const isCurrent =
            pathname.startsWith(href) ||
            (also !== undefined && pathname.startsWith(also));
          return (
            <li key={href}>
              <Link href={href} aria-current={isCurrent ? "page" : undefined}>
                <span className="l">{label}</span>
                <span className="s">{short}</span>
                {href === "/incoming" && me && (
                  <LoadBoundary what="your requests" fallback={null}>
                    <WaitingCount />
                  </LoadBoundary>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function WaitingCount() {
  const today = useToday();
  const loans = useQuery(api.loans.listIncoming);
  const waiting = loans?.filter((loan) =>
    ["pending", "expired"].includes(stageOf(loan, today)),
  ).length;
  if (!waiting) return null;
  return (
    <span className="count">
      {waiting}
      <span className="sr"> waiting</span>
    </span>
  );
}

// Convex holds changes made offline and sends them on reconnecting, so a button
// can stay busy for a while. This says why.
function OfflineNotice() {
  const { isWebSocketConnected, hasEverConnected } = useConvexConnectionState();
  const isOffline = hasEverConnected && !isWebSocketConnected;
  return (
    <div role="status">
      {isOffline && (
        <p className="notice">
          You’re offline. Changes will be sent when you reconnect.
        </p>
      )}
    </div>
  );
}

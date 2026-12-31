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
import { Logo } from "./logo";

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
      <header className="border-b border-line">
        <div className="mx-auto max-w-300 px-4 md:px-5 flex min-h-14.5 items-center gap-7 md:min-h-17">
          <Link className="flex min-h-11 flex-none items-center" href="/">
            <Logo />
          </Link>
          <Authenticated>
            <MemberNav />
            <div className="ml-auto flex items-center">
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
    <nav
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white p-1 pb-[calc(4px+env(safe-area-inset-bottom))] md:static md:border-0 md:p-0"
      aria-label="Main"
    >
      <ul className="flex md:gap-1">
        {links.map(({ href, label, short, also }) => {
          const isCurrent =
            pathname.startsWith(href) ||
            (also !== undefined && pathname.startsWith(also));
          return (
            <li key={href} className="flex-1 md:flex-none">
              <Link
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                className="flex min-h-12.5 items-center justify-center gap-1 rounded-xl px-0.5 text-sm/normal font-medium text-soft hover:bg-wash aria-[current=page]:bg-wash aria-[current=page]:font-semibold aria-[current=page]:text-ink md:min-h-11 md:gap-[7px] md:px-3 md:text-base"
              >
                <span className="max-md:hidden">{label}</span>
                <span className="md:hidden">{short}</span>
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
    <span className="inline-grid h-5 min-w-5 place-items-center rounded-full bg-act px-[5px] text-xs/normal font-semibold text-white md:h-5.5 md:min-w-5.5 md:px-1.5 md:text-[13px]">
      {waiting}
      <span className="sr-only"> waiting</span>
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
        <p className="bg-note-wash px-4 py-2 text-center font-medium text-note">
          You’re offline. Changes will be sent when you reconnect.
        </p>
      )}
    </div>
  );
}

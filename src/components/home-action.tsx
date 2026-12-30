"use client";

import { useConvexAuth } from "convex/react";
import clsx from "clsx";
import Link from "next/link";
import { button } from "./button";
import { SignIn } from "./sign-in";

export function HomeAction() {
  const { isAuthenticated } = useConvexAuth();
  return isAuthenticated ? (
    <Link
      className={clsx(
        button({ tone: "primary", size: "big" }),
        "w-full md:w-auto",
      )}
      href="/browse"
    >
      Browse tools
    </Link>
  ) : (
    <SignIn
      label="Sign in to lend or borrow"
      goTo="/browse"
      className="w-full md:w-auto"
    />
  );
}

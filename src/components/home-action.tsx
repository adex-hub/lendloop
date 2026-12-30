"use client";

import { useConvexAuth } from "convex/react";
import Link from "next/link";
import { SignIn } from "./sign-in";

export function HomeAction() {
  const { isAuthenticated } = useConvexAuth();
  return isAuthenticated ? (
    <Link className="btn btn-primary big" href="/browse">
      Browse tools
    </Link>
  ) : (
    <SignIn label="Sign in to lend or borrow" goTo="/browse" />
  );
}

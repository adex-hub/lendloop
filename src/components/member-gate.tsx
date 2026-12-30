"use client";

import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import type { ReactNode } from "react";
import { ProfileGate } from "./profile-gate";
import { SignIn } from "./sign-in";
import { Blank, SkeletonRows } from "./ui";

// Decides what to draw, not what is allowed: every Convex function checks the
// caller again. It follows Convex's view of the session rather than Clerk's, so
// no list asks for data before the backend has accepted the token.
export function MemberGate({ children }: { children: ReactNode }) {
  return (
    <>
      <AuthLoading>
        <SkeletonRows />
      </AuthLoading>
      <Unauthenticated>
        <Blank
          title="Sign in to see this page"
          body="Listings, requests and dates are only for neighbors with an account."
        >
          <SignIn label="Sign in" />
        </Blank>
      </Unauthenticated>
      <Authenticated>
        <ProfileGate>{children}</ProfileGate>
      </Authenticated>
    </>
  );
}

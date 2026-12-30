"use client";

import { SignInButton, UserButton } from "@clerk/nextjs";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useQuery,
} from "convex/react";
import { api } from "../../convex/_generated/api";
import { ProfileGate } from "./profile-gate";

// These follow Convex's view of the session, not Clerk's, so nothing asks the
// backend for data before it has accepted the token.
export function Account() {
  return (
    <>
      <AuthLoading>
        <p role="status">Checking your sign-in…</p>
      </AuthLoading>
      <Unauthenticated>
        <SignInButton mode="modal">
          <button type="button">Sign in to lend or borrow</button>
        </SignInButton>
      </Unauthenticated>
      <Authenticated>
        <UserButton />
        <ProfileGate>
          <Profile />
        </ProfileGate>
      </Authenticated>
    </>
  );
}

function Profile() {
  const me = useQuery(api.users.me);
  return me ? <p>Signed in as {me.displayName}</p> : null;
}

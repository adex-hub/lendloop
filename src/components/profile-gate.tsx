"use client";

import { useMutation, useQuery } from "convex/react";
import { type ReactNode, useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";

// Signing in to Clerk does not create a LendLoop profile, so this does it, and
// picks up name changes on later visits. Render it inside <Authenticated>: the
// mutation needs a token Convex has already accepted.
export function ProfileGate({ children }: { children: ReactNode }) {
  const me = useQuery(api.users.me);
  const syncProfile = useMutation(api.users.syncProfile);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    syncProfile().catch(() => {
      if (current) setFailed(true);
    });
    return () => {
      current = false;
    };
  }, [syncProfile, attempt]);

  if (me) return children;
  if (failed) {
    return (
      <div role="alert">
        <p>We couldn’t set up your profile.</p>
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  }
  return <p role="status">Setting up your profile…</p>;
}

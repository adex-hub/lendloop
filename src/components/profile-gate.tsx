"use client";

import { useMutation, useQuery } from "convex/react";
import { type ReactNode, useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";
import { button } from "./button";
import { Blank, SkeletonRows } from "./ui";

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
      <Blank
        title="We couldn’t set up your profile"
        body="You are signed in, but LendLoop couldn’t save your name."
      >
        <button
          type="button"
          className={button({ tone: "primary" })}
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      </Blank>
    );
  }
  return <SkeletonRows />;
}

"use client";

import { SignInButton } from "@clerk/nextjs";
import clsx from "clsx";
import { button } from "./button";

type SignInProps = {
  label: string;
  goTo?: string;
  className?: string;
};

export function SignIn({ label, goTo, className }: SignInProps) {
  return (
    <SignInButton
      mode="modal"
      // A popup keeps this page in place. Coming back by redirect fails on
      // Amplify, see "Limits" in docs/deploy.md.
      oauthFlow="popup"
      fallbackRedirectUrl={goTo}
      signUpFallbackRedirectUrl={goTo}
    >
      <button
        type="button"
        className={clsx(button({ tone: "primary", size: "big" }), className)}
      >
        {label}
      </button>
    </SignInButton>
  );
}

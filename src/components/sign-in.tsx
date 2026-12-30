"use client";

import { SignInButton } from "@clerk/nextjs";

type SignInProps = {
  label: string;
  goTo?: string;
};

export function SignIn({ label, goTo }: SignInProps) {
  return (
    <SignInButton
      mode="modal"
      fallbackRedirectUrl={goTo}
      signUpFallbackRedirectUrl={goTo}
    >
      <button type="button" className="btn btn-primary big">
        {label}
      </button>
    </SignInButton>
  );
}

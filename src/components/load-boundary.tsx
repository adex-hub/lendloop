"use client";

import { Component, type ReactNode } from "react";
import { errorCode } from "@/lib/errors";
import { button } from "./button";
import { Blank } from "./ui";

// Convex's useQuery throws when a query fails. This catches it, so one list
// that cannot load does not take the rest of the page with it.
export class LoadBoundary extends Component<
  { what: string; fallback?: ReactNode; children: ReactNode },
  { error: unknown }
> {
  state = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  render() {
    if (this.state.error === null) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    if (errorCode(this.state.error) === "FORBIDDEN") {
      return (
        <Blank
          title="Your account can’t open this page"
          body="Only an admin can see it. Ask a current admin for access."
        />
      );
    }
    return (
      <Blank
        title={`We couldn’t load ${this.props.what}`}
        body="Something went wrong on our side. Try again in a moment."
      >
        <button
          type="button"
          className={button({ tone: "primary" })}
          onClick={() => this.setState({ error: null })}
        >
          Try again
        </button>
      </Blank>
    );
  }
}

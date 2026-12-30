"use client";

import clsx from "clsx";
import { useEffect, useRef } from "react";
import { button } from "./button";

type LoadMoreProps = {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
};

// Loads the next page when you scroll near it. It is a real button, so it can
// also be reached and pressed with a keyboard.
export function LoadMore({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: LoadMoreProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const fetchRef = useRef(fetchNextPage);
  useEffect(() => {
    fetchRef.current = fetchNextPage;
  }, [fetchNextPage]);

  // Watching starts again after every page. A short page can leave the button
  // on screen, and an observer only reports when something changes.
  useEffect(() => {
    if (!ref.current || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) fetchRef.current();
      },
      { rootMargin: "600px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage]);

  if (!hasNextPage) return null;
  return (
    <button
      ref={ref}
      type="button"
      className={clsx(button(), "mt-5")}
      aria-disabled={isFetchingNextPage}
      onClick={() => {
        if (!isFetchingNextPage) fetchNextPage();
      }}
    >
      {isFetchingNextPage ? "Loading…" : "Show more"}
    </button>
  );
}

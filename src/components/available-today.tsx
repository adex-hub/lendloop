"use client";

import { useQuery } from "convex/react";
import { CATEGORIES, entries } from "@/lib/tools";
import { api } from "../../convex/_generated/api";
import { LoadBoundary } from "./load-boundary";
import { CATEGORY_PICTURE, Drawing, PICTURES } from "./tool-picture";
import { Blank, SkeletonGrid } from "./ui";

export function AvailableToday() {
  return (
    <LoadBoundary what="the tools">
      <Shelves />
    </LoadBoundary>
  );
}

// Signed-out visitors get names and categories only: that is all this query
// returns, so there is nothing else here to hide.
function Shelves() {
  const tools = useQuery(api.tools.listPublic);
  if (!tools) return <SkeletonGrid />;
  if (tools.length === 0) {
    return (
      <Blank
        title="Nothing is free right now"
        body="Sign in to list the first tool, or to see when others are due back."
      />
    );
  }
  return (
    <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {entries(CATEGORIES).map(([category, label]) => {
        const names = tools.filter((tool) => tool.category === category);
        const picture = CATEGORY_PICTURE[category];
        if (names.length === 0) return null;
        return (
          <section
            key={category}
            className="grid grid-cols-[104px_minmax(0,1fr)] content-start gap-4 rounded-pic p-4.5 sm:grid-cols-1 sm:gap-3 sm:p-5.5"
            style={{ background: PICTURES[picture].background }}
          >
            <Drawing of={picture} className="h-20 sm:h-30" />
            <div>
              <h3 className="text-xl/heading">{label}</h3>
              <ul>
                {names.map((tool, index) => (
                  <li key={index} className="py-[5px] wrap-anywhere">
                    {tool.name}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        );
      })}
    </div>
  );
}

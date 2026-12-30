"use client";

import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useRef,
  useState,
} from "react";
import type { Category } from "@/lib/tools";
import type { DateRange } from "../../convex/lib/dates";

export const NO_DATES: DateRange = { startDate: "", endDate: "" };

type BrowseState = {
  dates: DateRange;
  setDates: (dates: DateRange) => void;
  category: Category | "all";
  setCategory: (category: Category | "all") => void;
  // Which card was opened and how far down the page it was.
  openedRef: RefObject<{ toolId: string; scrollY: number } | null>;
};

const BrowseContext = createContext<BrowseState | null>(null);

export function useBrowseState(): BrowseState {
  const state = useContext(BrowseContext);
  if (!state) throw new Error("useBrowseState needs a BrowseStateProvider.");
  return state;
}

// Lives in the layout, above both Browse and the tool page, so the dates you
// pick follow you to a tool and are still there when you come back.
export function BrowseStateProvider({ children }: { children: ReactNode }) {
  const [dates, setDates] = useState(NO_DATES);
  const [category, setCategory] = useState<Category | "all">("all");
  const openedRef = useRef<{ toolId: string; scrollY: number } | null>(null);
  return (
    <BrowseContext
      value={{ dates, setDates, category, setCategory, openedRef }}
    >
      {children}
    </BrowseContext>
  );
}

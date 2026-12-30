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

// Where you were when you opened a tool: which card, its place in the list and
// how far down the page.
type OpenedCard = { toolId: string; index: number; scrollY: number };

type BrowseState = {
  dates: DateRange;
  setDates: (dates: DateRange) => void;
  category: Category | "all";
  setCategory: (category: Category | "all") => void;
  openedRef: RefObject<OpenedCard | null>;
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
  const openedRef = useRef<OpenedCard | null>(null);
  return (
    <BrowseContext
      value={{ dates, setDates, category, setCategory, openedRef }}
    >
      {children}
    </BrowseContext>
  );
}

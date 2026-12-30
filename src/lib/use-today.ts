import { useSyncExternalStore } from "react";
import { toDay } from "./dates";

// The viewer's calendar day. Kept live, so a tab left open overnight does not
// keep showing yesterday's loans as due today.
const localToday = () => toDay(new Date());

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

export function useToday(): string {
  return useSyncExternalStore(subscribe, localToday, localToday);
}

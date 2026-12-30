import { useState } from "react";
import { type Action, describeError, type ErrorCopy } from "./errors";

// Runs one mutation at a time and keeps its error next to the button that
// caused it. Resolves to true only if the change was saved.
export function useAction(action: Action = "other") {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCopy | null>(null);

  async function run(work: () => Promise<unknown>): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try {
      await work();
      return true;
    } catch (cause) {
      setError(describeError(cause, action));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, run };
}

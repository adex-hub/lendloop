import type { ReactNode } from "react";
import { BrowseStateProvider } from "@/components/browse-state";
import { MemberGate } from "@/components/member-gate";

// Everything below here is private, so MemberGate draws it only in the browser,
// after sign-in is confirmed. The pages set `instant = false` to tell Next.js
// that leaving them out of the prerendered HTML is deliberate.
export default function MemberLayout({ children }: { children: ReactNode }) {
  return (
    <MemberGate>
      <BrowseStateProvider>{children}</BrowseStateProvider>
    </MemberGate>
  );
}

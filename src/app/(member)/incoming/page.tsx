import type { Metadata } from "next";
import { Incoming } from "@/components/incoming";

export const metadata: Metadata = { title: "Incoming requests" };
// Not prerendered: see the note in (member)/layout.tsx.
export const instant = false;

export default function Page() {
  return <Incoming />;
}

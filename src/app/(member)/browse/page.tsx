import type { Metadata } from "next";
import { Browse } from "@/components/browse";

export const metadata: Metadata = { title: "Browse tools" };
// Not prerendered: see the note in (member)/layout.tsx.
export const instant = false;

export default function Page() {
  return <Browse />;
}

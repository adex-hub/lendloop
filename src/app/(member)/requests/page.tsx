import type { Metadata } from "next";
import { MyRequests } from "@/components/my-requests";

export const metadata: Metadata = { title: "My requests" };
// Not prerendered: see the note in (member)/layout.tsx.
export const instant = false;

export default function Page() {
  return <MyRequests />;
}

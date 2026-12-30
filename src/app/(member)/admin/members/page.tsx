import type { Metadata } from "next";
import { AdminMembers } from "@/components/admin";

export const metadata: Metadata = { title: "Admin: members" };
// Not prerendered: see the note in (member)/layout.tsx.
export const instant = false;

export default function Page() {
  return <AdminMembers />;
}

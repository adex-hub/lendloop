import type { Metadata } from "next";
import { AdminListings } from "@/components/admin";

export const metadata: Metadata = { title: "Admin: listings" };
// Not prerendered: see the note in (member)/layout.tsx.
export const instant = false;

export default function Page() {
  return <AdminListings />;
}

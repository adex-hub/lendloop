import type { Metadata } from "next";
import { AdminLoans } from "@/components/admin";

export const metadata: Metadata = { title: "Admin: loans" };
// Not prerendered: see the note in (member)/layout.tsx.
export const instant = false;

export default function Page() {
  return <AdminLoans />;
}

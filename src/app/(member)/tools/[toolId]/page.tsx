import type { Metadata } from "next";
import { Suspense } from "react";
import { ToolPage } from "@/components/tool-page";
import { SkeletonRows } from "@/components/ui";

export const metadata: Metadata = { title: "Borrow a tool" };
// Not prerendered: see the note in (member)/layout.tsx.
export const instant = false;

export default function Page({
  params,
}: {
  params: Promise<{ toolId: string }>;
}) {
  return (
    <Suspense fallback={<SkeletonRows />}>
      <ToolPage params={params} />
    </Suspense>
  );
}

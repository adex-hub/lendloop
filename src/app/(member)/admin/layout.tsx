import type { ReactNode } from "react";
import { AdminTabs } from "@/components/admin";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminTabs>{children}</AdminTabs>;
}

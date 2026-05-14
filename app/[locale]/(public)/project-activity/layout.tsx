import { requireModule } from "@/modules/guard";
import type { ReactNode } from "react";

export default function Layout({ children }: { children: ReactNode }) {
  requireModule("project-activities");
  return <>{children}</>;
}
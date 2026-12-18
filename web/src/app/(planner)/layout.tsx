import type { ReactNode } from "react";
import { PlannerShell } from "../planner-shell";

export default function Layout({ children }: { children: ReactNode }) {
  return <PlannerShell>{children}</PlannerShell>;
}
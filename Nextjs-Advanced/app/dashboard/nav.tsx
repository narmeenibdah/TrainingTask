"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Building2,
  Columns3,
  ListChecks,
  Activity,
} from "lucide-react";
export default function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Workspace">
      {[
        "Overview",
        "Customers",
        "Companies",
        "Pipeline",
        "Tasks",
        "Activity",
      ].map((label, i) => {
        const href =
            "/dashboard" +
            [
              "",
              "/customers",
              "/companies",
              "/pipeline",
              "/tasks",
              "/activity",
            ][i],
          Icon = [
            LayoutDashboard,
            Users,
            Building2,
            Columns3,
            ListChecks,
            Activity,
          ][i];
        return (
          <Link
            key={label}
            href={href}
            aria-current={
              (i ? path.startsWith(href) : path === href) ? "page" : undefined
            }
          >
            <Icon />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

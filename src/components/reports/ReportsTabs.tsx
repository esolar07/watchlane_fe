"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWorkspace } from "@/hooks/useWorkspace";
import { cn } from "@/lib/utils";

export function useCanManageReports(): boolean {
  const { activeWorkspace } = useWorkspace();
  return activeWorkspace?.role === "OWNER" || activeWorkspace?.role === "ADMIN";
}

/** Mailboxes, plus Weekly reports and Settings for owners and admins. */
export function ReportsTabs() {
  const pathname = usePathname();
  const canManage = useCanManageReports();
  const tabs = [
    { label: "Mailboxes", href: "/reports", active: pathname === "/reports" || pathname.startsWith("/reports/mailboxes") },
    // The weekly report is workspace-wide, so only owners and admins get it.
    ...(canManage ? [
      { label: "Weekly reports", href: "/reports/weekly", active: pathname.startsWith("/reports/weekly") },
      { label: "Settings", href: "/reports/settings", active: pathname.startsWith("/reports/settings") },
    ] : []),
  ];
  return (
    <nav aria-label="Reports" className="flex gap-1 overflow-x-auto border-b">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "-mb-px shrink-0 border-b-[1.5px] px-3 py-2 text-[13px] font-medium transition-colors",
            tab.active ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

export function ReportsPageHeader({ title = "Reports", description, action }: {
  title?: string;
  description: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-[21px] font-semibold tracking-[-0.02em]">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

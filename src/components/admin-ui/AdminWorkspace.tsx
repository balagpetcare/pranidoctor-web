"use client";

import { cn } from "@/lib/cn";

import { AdminBreadcrumb } from "./AdminBreadcrumb";

export type AdminWorkspaceProps = Readonly<{
  children: React.ReactNode;
  pathname: string;
  className?: string;
  /** When false, skips max-width container (full-bleed tables). Default true. */
  contained?: boolean;
  portalMode?: boolean;
}>;

/** Larkon content area: `.pd-content` (container-fluid) with a `.page-title-box` breadcrumb row. */
export function AdminWorkspace({
  children,
  pathname,
  className,
  contained = true,
  portalMode = false,
}: AdminWorkspaceProps) {
  return (
    <main id="pd-admin-workspace" className={cn("pd-content", className)}>
      <div className={cn("mx-auto w-full", contained && "max-w-[1600px]")}>
        <div className="page-title-box">
          <AdminBreadcrumb pathname={pathname} portalMode={portalMode} />
        </div>
        {children}
      </div>
    </main>
  );
}

"use client";

import { cn } from "@/lib/cn";
import { useCallback, useState } from "react";

import { AdminBreadcrumb } from "./AdminBreadcrumb";
import { AdminPageFrameContext } from "./AdminPageFrameContext";
import { AdminPageTabs } from "./AdminPageTabs";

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
  const [headers, setHeaders] = useState(0);
  const registerHeader = useCallback(() => {
    setHeaders(n => n + 1);
    return () => setHeaders(n => n - 1);
  }, []);
  return (
    <main id="pd-admin-workspace" className={cn("pd-content", className)}>
      <AdminPageFrameContext.Provider value={{ pathname, portalMode, registerHeader }}>
      <div className={cn("mx-auto w-full", contained && "max-w-[1600px]")}>
        {(portalMode || headers === 0) && <div className="page-title-box">
          <AdminBreadcrumb pathname={pathname} portalMode={portalMode} />
        </div>}
        {portalMode ? null : <AdminPageTabs pathname={pathname} />}
        {children}
      </div>
      </AdminPageFrameContext.Provider>
    </main>
  );
}

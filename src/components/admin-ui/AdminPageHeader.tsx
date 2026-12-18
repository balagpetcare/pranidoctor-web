"use client";

import { useContext, useLayoutEffect } from "react";
import { cn } from "@/lib/cn";
import { AdminBreadcrumb } from "./AdminBreadcrumb";
import { AdminPageFrameContext } from "./AdminPageFrameContext";

export type AdminPageHeaderProps = Readonly<{
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Primary actions (buttons, links) aligned end on desktop */
  actions?: React.ReactNode;
  className?: string;
}>;

export function AdminPageHeader({
  title,
  description,
  actions,
  className,
}: AdminPageHeaderProps) {
  const frame = useContext(AdminPageFrameContext);
  const registerHeader = frame?.portalMode ? undefined : frame?.registerHeader;
  useLayoutEffect(() => registerHeader?.(), [registerHeader]);
  return (
    <header
      className={cn(
        "pd-larkon-page-head mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        <h1 className="pd-admin-page-title min-w-0 flex-1 truncate text-zinc-900 dark:text-zinc-50">
          {title}
        </h1>
        {frame && !frame.portalMode && <AdminBreadcrumb pathname={frame.pathname} />}
        {description ? (
          <div className="pd-admin-page-description max-w-2xl">{description}</div>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}

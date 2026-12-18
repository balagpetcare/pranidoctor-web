"use client";

import { cn } from "@/lib/cn";

import { AdminActionButton } from "./AdminActionButton";
import { AdminToastNotice } from "./AdminToastNotice";

export type AdminErrorStateProps = Readonly<{
  title?: React.ReactNode;
  message: React.ReactNode;
  onRetry?: () => void;
  retryLabel?: React.ReactNode;
  className?: string;
}>;

export function AdminErrorState({
  title,
  message,
  onRetry,
  retryLabel = "আবার চেষ্টা করুন",
  className,
}: AdminErrorStateProps) {
  return (
    <>
      <AdminToastNotice kind="error" message={message || title} />
      {onRetry ? <div className={cn("flex justify-start", className)}>
        <AdminActionButton type="button" variant="secondary" onClick={onRetry}>
          {retryLabel}
        </AdminActionButton>
      </div> : null}
    </>
  );
}

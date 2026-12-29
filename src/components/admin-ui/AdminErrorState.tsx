"use client";

import { useAdminI18nOptional } from "@/lib/admin-i18n/AdminLanguageProvider";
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
  retryLabel,
  className,
}: AdminErrorStateProps) {
  const en = useAdminI18nOptional()?.lang === "en";
  return (
    <>
      <AdminToastNotice kind="error" message={message || title} />
      {onRetry ? <div className={cn("flex justify-start", className)}>
        <AdminActionButton type="button" variant="secondary" onClick={onRetry}>
          {retryLabel ?? (en ? "Try again" : "আবার চেষ্টা করুন")}
        </AdminActionButton>
      </div> : null}
    </>
  );
}

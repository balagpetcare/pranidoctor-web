"use client";

import { type ReactNode } from "react";

import { useAdminI18nOptional } from "@/lib/admin-i18n/AdminLanguageProvider";

import { AdminModal } from "./AdminModal";

/** Confirmation dialog built on AdminModal (no duplicate dialog implementation). */
export function AdminConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: Readonly<{
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}>) {
  const en = useAdminI18nOptional()?.lang === "en";
  return (
    <AdminModal
      title={title}
      closeLabel={en ? "Close" : "বন্ধ করুন"}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="pd-area-page-btn" onClick={onCancel} disabled={busy}>
            {cancelLabel ?? (en ? "Cancel" : "বাতিল")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`rounded-md px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
              danger ? "bg-[#ef5f5f] hover:bg-[#dc4a4a]" : "bg-[#ff6c2f] hover:bg-[#e85f27]"
            }`}
          >
            {busy ? (en ? "Please wait…" : "অপেক্ষা করুন…") : (confirmLabel ?? (en ? "Confirm" : "নিশ্চিত করুন"))}
          </button>
        </>
      }
    >
      <div className="text-sm text-[var(--pd-admin-app-fg)]">{message}</div>
    </AdminModal>
  );
}

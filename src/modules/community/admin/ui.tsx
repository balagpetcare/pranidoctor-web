"use client";

import { useState, type ReactNode } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminToast } from "@/lib/admin/toast";

import type { Loaded } from "./client";

export const inputClass =
  "rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm text-[var(--pd-admin-app-fg)] focus-visible:outline-2 focus-visible:outline-[#ff6c2f]";
export const cardClass = "rounded-[var(--pd-admin-radius,0.75rem)] bg-[var(--pd-admin-surface)] p-5 shadow-[var(--pd-admin-card-shadow)]";

const LABELS: Record<string, [string, string, AdminBadgeVariant]> = {
  DRAFT: ["খসড়া", "Draft", "neutral"], SCHEDULED: ["নির্ধারিত", "Scheduled", "info"], PUBLISHED: ["প্রকাশিত", "Published", "success"], REMOVED: ["সরানো", "Removed", "danger"],
  REVIEW: ["পর্যালোচনায়", "In review", "warning"], ARCHIVED: ["বন্ধ", "Archived", "neutral"], PENDING: ["অপেক্ষমাণ", "Pending", "warning"], APPROVED: ["অনুমোদিত", "Approved", "success"],
  OPEN: ["নতুন", "Open", "warning"], REVIEWED: ["দেখা হয়েছে", "Reviewed", "info"], ACTIONED: ["ব্যবস্থা নেওয়া হয়েছে", "Actioned", "success"], DISMISSED: ["বাতিল", "Dismissed", "neutral"],
  PAID: ["পরিশোধিত", "Paid", "success"], FAILED: ["ব্যর্থ", "Failed", "danger"], REFUNDING: ["ফেরত চলছে", "Refunding", "warning"], REFUNDED: ["ফেরত দেওয়া", "Refunded", "neutral"],
  REQUESTED: ["অনুমোদন দরকার", "Needs approval", "warning"], REJECTED: ["প্রত্যাখ্যাত", "Rejected", "neutral"], EXECUTED: ["মোছা হয়েছে", "Deleted", "success"],
  TEXT: ["লেখা", "Text", "neutral"], IMAGE: ["ছবি", "Photo", "neutral"], VIDEO: ["ভিডিও", "Video", "neutral"], PROCESSING: ["প্রস্তুত হচ্ছে", "Processing", "info"], READY: ["প্রস্তুত", "Ready", "success"],
  POST: ["পোস্ট", "Post", "neutral"], COMMENT: ["মন্তব্য", "Comment", "neutral"], PROFILE: ["প্রোফাইল", "Profile", "neutral"], COURSE: ["কোর্স", "Course", "neutral"], MESSAGE: ["বার্তা", "Message", "neutral"],
  AUTHOR: ["লেখক মুছেছেন", "Deleted by author", "neutral"], ADMIN: ["অ্যাডমিন সরিয়েছেন", "Removed by staff", "danger"], AUTO_REPORTS: ["অভিযোগে আপনা থেকে লুকানো", "Auto-hidden by reports", "warning"],
  ACTIVE: ["সক্রিয়", "Active", "success"], SUSPENDED: ["স্থগিত", "Suspended", "danger"], PENDING_VERIFICATION: ["যাচাই বাকি", "Pending verification", "warning"], INVITED: ["আমন্ত্রিত", "Invited", "neutral"],
  DUPLICATE_PAYMENT: ["দুইবার পরিশোধ", "Paid twice", "danger"], AMOUNT_MISMATCH: ["টাকার পরিমাণ মেলেনি", "Amount mismatch", "danger"],
};
export function Status({ value }: Readonly<{ value: string }>) {
  const { pick } = useAdminI18n();
  const label = LABELS[value];
  return <AdminBadge variant={label?.[2] ?? "neutral"}>{label ? pick(label[0], label[1]) : value}</AdminBadge>;
}
export function useFormat() {
  const { lang, n, pick } = useAdminI18n();
  return {
    pick, n,
    money: (value: number) => `৳${n(value)}`,
    when: (value: string | null) =>
      value ? new Date(value).toLocaleString(lang === "en" ? "en-GB" : "bn-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }) : "—",
    label: (value: string) => (LABELS[value] ? pick(LABELS[value][0], LABELS[value][1]) : value),
  };
}

export function LoadState<T>({ state, children, empty, isEmpty }: Readonly<{ state: Loaded<T>; children: (data: T) => ReactNode; empty?: string; isEmpty?: (data: T) => boolean }>) {
  if (state.error) return <AdminErrorState message={state.error} onRetry={() => void state.reload()} />;
  if (!state.data) return <AdminLoadingState />;
  if (empty && isEmpty?.(state.data)) return <AdminEmptyState title={empty} />;
  return <div aria-busy={state.loading} className={state.loading ? "opacity-60" : undefined}>{children(state.data)}</div>;
}

export function Choice({ label, value, options, onChange }: Readonly<{ label: string; value: string; options: readonly (readonly [string, string])[]; onChange: (value: string) => void }>) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-[var(--pd-admin-muted)]">
      {label}
      <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </label>
  );
}
export function Switch({ checked, label, disabled, onChange }: Readonly<{ checked: boolean; label: string; disabled?: boolean; onChange: (checked: boolean) => void }>) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6c2f] disabled:opacity-50 ${checked ? "bg-emerald-700" : "bg-zinc-400"}`}
    >
      <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`} />
    </button>
  );
}

/** The shell's top bar sits at z-index 1005, above the shared drawer and modal; this lifts ours over it. */
export function Overlay({ children }: Readonly<{ children: ReactNode }>) {
  return <div className="relative z-[1100]">{children}</div>;
}

export type Decision = {
  title: string;
  message: ReactNode;
  confirm: string;
  danger?: boolean;
  /** "required" asks for a reason of at least 3 letters; it is stored in the audit log. */
  reason?: "required" | "optional";
  /** Asks for a transfer reference (refunds made by hand). */
  reference?: boolean;
  run: (input: { reason: string; reference: string }) => Promise<unknown>;
  done?: string;
};
/** One dialog for every decision: the action runs inside it, and a refusal from the server stays on screen. */
export function DecisionDialog({ decision, onClose, onDone }: Readonly<{ decision: Decision; onClose: () => void; onDone: () => void }>) {
  const { pick } = useAdminI18n();
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const blocked = busy || (decision.reason === "required" && reason.trim().length < 3);
  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await decision.run({ reason: reason.trim(), reference: reference.trim() });
      if (decision.done) adminToast.success(decision.done);
      onDone();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setBusy(false);
    }
  };
  return (
    <Overlay><AdminModal
      title={decision.title} closeLabel={pick("বন্ধ করুন", "Close")} onClose={onClose}
      footer={
        <>
          <AdminActionButton type="button" variant="secondary" onClick={onClose} disabled={busy}>{pick("বাতিল", "Cancel")}</AdminActionButton>
          <AdminActionButton type="button" variant={decision.danger ? "danger" : "primary"} onClick={() => void submit()} disabled={blocked}>
            {busy ? pick("অপেক্ষা করুন…", "Please wait…") : decision.confirm}
          </AdminActionButton>
        </>
      }
    >
      <div className="space-y-4 text-sm text-[var(--pd-admin-app-fg)]">
        <div>{decision.message}</div>
        {decision.reference ? (
          <label className="flex flex-col gap-1 font-medium">
            {pick("হাতে ফেরত দিলে লেনদেনের নম্বর", "Transfer reference, if refunded by hand")}
            <input className={inputClass} value={reference} maxLength={80} onChange={(e) => setReference(e.target.value)} />
          </label>
        ) : null}
        {decision.reason ? (
          <label className="flex flex-col gap-1 font-medium">
            {decision.reason === "required" ? pick("কারণ (বাধ্যতামূলক)", "Reason (required)") : pick("মন্তব্য", "Note")}
            <textarea className={`${inputClass} min-h-24`} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
          </label>
        ) : null}
        {error ? <p role="alert" className="font-medium text-red-700 dark:text-red-300">{error}</p> : null}
      </div>
    </AdminModal></Overlay>
  );
}

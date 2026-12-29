"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

type ProviderName = { name: string; nameBn: string | null };

const MIN_REASON = 10;
const fieldClass = adminInputClass();
const labelClass = adminLabelClass("mb-1");

/**
 * Confirms moving a bull to another provider: the reason and the admin's own password, in one dialog.
 *
 * `onConfirm` resolves to an error message, or null once the move is saved. A failure keeps the dialog and the typed
 * reason in place. Rendered into the admin root so the dossier's embedded portal styles do not reach it.
 */
export function ReassignProviderModal({
  bullCode,
  from,
  to,
  onCancel,
  onConfirm,
}: Readonly<{
  bullCode: string;
  from: ProviderName;
  to: ProviderName;
  onCancel: () => void;
  onConfirm: (reason: string, password: string) => Promise<string | null>;
}>) {
  const { lang, pick, n } = useAdminI18n();
  const id = useId();
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    reasonRef.current?.focus();
  }, []);

  const nameOf = (provider: ProviderName) =>
    lang === "bn" && provider.nameBn?.trim() ? provider.nameBn : provider.name;
  const ready = reason.trim().length >= MIN_REASON && password.length > 0;
  const close = () => {
    if (!busy) onCancel();
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    const failure = await onConfirm(reason.trim(), password);
    if (failure === null) return; // The parent has closed the dialog.
    setBusy(false);
    setPassword("");
    setError(adminErrorText(failure, lang, pick("পরিবর্তন করা যায়নি।", "Could not change the provider.")));
  }

  return createPortal(
    <AdminModal
      title={pick("প্রদানকারী পরিবর্তন", "Change provider")}
      description={pick(`ষাঁড়: ${bullCode}`, `Bull: ${bullCode}`)}
      closeLabel={pick("বন্ধ করুন", "Close")}
      onClose={close}
      footer={
        <>
          <AdminActionButton variant="secondary" disabled={busy} onClick={close}>
            {pick("বাতিল", "Cancel")}
          </AdminActionButton>
          <AdminActionButton type="submit" form={id} disabled={!ready || busy}>
            {busy ? pick("পরিবর্তন হচ্ছে…", "Changing…") : pick("পরিবর্তন নিশ্চিত করুন", "Confirm change")}
          </AdminActionButton>
        </>
      }
    >
      <form id={id} onSubmit={submit} className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] px-3 py-2 text-sm">
          <span className="text-[var(--pd-admin-muted)]">{nameOf(from)}</span>
          <ArrowRight className="size-4 text-[var(--pd-admin-muted)]" aria-hidden />
          <span className="font-semibold">{nameOf(to)}</span>
        </div>

        <div>
          <label htmlFor={`${id}-reason`} className={labelClass}>
            {pick("কেন পরিবর্তন করা হচ্ছে?", "Why is it being changed?")}
          </label>
          <textarea
            ref={reasonRef}
            id={`${id}-reason`}
            className={fieldClass}
            rows={3}
            maxLength={300}
            required
            disabled={busy}
            aria-describedby={`${id}-reason-hint`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <p id={`${id}-reason-hint`} className="mt-1 text-xs text-[var(--pd-admin-muted)]">
            {pick(
              `অন্তত ${n(MIN_REASON)} অক্ষর। কারণটি অডিট লগে থাকবে।`,
              `At least ${n(MIN_REASON)} characters. Kept in the audit log.`,
            )}
          </p>
        </div>

        <div>
          <label htmlFor={`${id}-password`} className={labelClass}>
            {pick("আপনার অ্যাডমিন পাসওয়ার্ড", "Your admin password")}
          </label>
          <input
            id={`${id}-password`}
            type="password"
            autoComplete="current-password"
            className={fieldClass}
            required
            disabled={busy}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>

        {error ? (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
            {error}
          </p>
        ) : null}
      </form>
    </AdminModal>,
    document.getElementById("pd-admin-root") ?? document.body,
  );
}

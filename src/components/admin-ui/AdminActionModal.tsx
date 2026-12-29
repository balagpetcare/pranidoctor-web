"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";

import { cn } from "@/lib/cn";

import { AdminActionButton } from "./AdminActionButton";
import { AdminModal, type AdminModalProps } from "./AdminModal";

/** One input style for every modal form in the panel. */
export const adminFieldInput =
  "w-full rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm text-[var(--pd-admin-app-fg)] focus-visible:border-[#ff6c2f] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#ff6c2f]";

export type AdminFieldProps = Readonly<{
  label: ReactNode;
  /** One line under the control: a limit, a consequence, a format. */
  hint?: ReactNode;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}>;

/** Label + control + hint, so every field in every dialog lines up the same way. */
export function AdminField({ label, hint, htmlFor, className, children }: AdminFieldProps) {
  const labelNode = <span className="text-sm font-medium text-[var(--pd-admin-app-fg)]">{label}</span>;
  return (
    <div className={cn("space-y-1.5", className)}>
      {htmlFor ? (
        <label htmlFor={htmlFor} className="block">
          {labelNode}
        </label>
      ) : (
        labelNode
      )}
      {children}
      {hint ? <p className="text-xs leading-relaxed text-[var(--pd-admin-muted)]">{hint}</p> : null}
    </div>
  );
}

export type AdminActionModalProps = Readonly<{
  title: string;
  description?: string;
  size?: AdminModalProps["size"];
  closeLabel?: string;
  submitLabel: string;
  /** Shown on the submit button while the request is in flight. */
  submitBusyLabel?: string;
  cancelLabel: string;
  danger?: boolean;
  submitDisabled?: boolean;
  /** Keep the dialog open after a successful submit (e.g. to show the result inside it). */
  keepOpen?: boolean;
  onClose: () => void;
  onSubmit: () => Promise<void>;
  /** Extra footer content on the left — a count, a warning, a link. */
  footerNote?: ReactNode;
  children: ReactNode;
}>;

/**
 * A dialog that submits once.
 *
 * The error sits inside the dialog rather than in a page toast, because the modal is still open: a toast that fires
 * while a form covers the page is a message the operator reads after they have lost their place. The submit button
 * carries the busy state, so a slow request cannot be double-fired by an impatient second click.
 */
export function AdminActionModal({
  title,
  description,
  size,
  closeLabel,
  submitLabel,
  submitBusyLabel,
  cancelLabel,
  danger,
  submitDisabled,
  keepOpen,
  onClose,
  onSubmit,
  footerNote,
  children,
}: AdminActionModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formId = useId();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || submitDisabled) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit();
      if (!keepOpen) return;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminModal
      title={title}
      description={description}
      size={size}
      closeLabel={closeLabel}
      onClose={busy ? () => undefined : onClose}
      footer={
        <>
          {footerNote ? <div className="me-auto text-xs text-[var(--pd-admin-muted)]">{footerNote}</div> : null}
          <AdminActionButton variant="secondary" type="button" disabled={busy} onClick={onClose}>
            {cancelLabel}
          </AdminActionButton>
          <AdminActionButton
            type="submit"
            form={formId}
            variant={danger ? "danger" : "primary"}
            disabled={busy || submitDisabled}
          >
            {busy ? (submitBusyLabel ?? submitLabel) : submitLabel}
          </AdminActionButton>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4">
        {error ? (
          <p
            role="alert"
            className="rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[#ef5f5f]/40 bg-[#ef5f5f]/10 px-3 py-2 text-sm text-[#dc2626]"
          >
            {error}
          </p>
        ) : null}
        {children}
      </form>
    </AdminModal>
  );
}

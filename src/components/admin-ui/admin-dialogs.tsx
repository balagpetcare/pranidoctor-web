"use client";

import { AlertTriangle, HelpCircle } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { useAdminI18nOptional } from "@/lib/admin-i18n/AdminLanguageProvider";

import { AdminModal } from "./AdminModal";

/**
 * Promise-based replacements for window.confirm / window.prompt, rendered as Larkon-style modals.
 * Usage anywhere in the admin area:  if (!(await adminConfirm("মুছবেন?"))) return;
 * <AdminDialogHost /> is mounted once in AdminLayoutShell; without it these fall back to the native dialogs.
 */

export type ConfirmOptions = {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button + warning icon. Defaults to true when the text talks about deleting/closing. */
  danger?: boolean;
};
export type PromptOptions = {
  title?: string;
  message: string;
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  confirmLabel?: string;
  required?: boolean;
  multiline?: boolean;
  inputMode?: "text" | "numeric" | "decimal";
};

type Request =
  | { kind: "confirm"; opts: ConfirmOptions; resolve: (v: boolean) => void }
  | { kind: "prompt"; opts: PromptOptions; resolve: (v: string | null) => void };

let enqueue: ((r: Request) => void) | null = null;

const DANGER = /মুছ|ডিলিট|delete|নিষ্ক্রিয়|বন্ধ|ফেরানো যাবে না|স্থায়ীভাবে|প্রত্যাহার|বাতিল/i;
const asConfirm = (o: string | ConfirmOptions): ConfirmOptions => (typeof o === "string" ? { message: o } : o);
const asPrompt = (o: string | PromptOptions): PromptOptions => (typeof o === "string" ? { message: o } : o);

export function adminConfirm(options: string | ConfirmOptions): Promise<boolean> {
  const opts = asConfirm(options);
  if (!enqueue) return Promise.resolve(typeof window !== "undefined" ? window.confirm(opts.message) : false);
  const push = enqueue;
  return new Promise<boolean>((resolve) => push({ kind: "confirm", opts, resolve }));
}

/** Resolves to the entered text, or null when cancelled (same contract as window.prompt). */
export function adminPrompt(options: string | PromptOptions, defaultValue?: string): Promise<string | null> {
  const opts = { ...asPrompt(options), ...(defaultValue !== undefined ? { defaultValue } : {}) };
  if (!enqueue) return Promise.resolve(typeof window !== "undefined" ? window.prompt(opts.message, opts.defaultValue ?? "") : null);
  const push = enqueue;
  return new Promise<string | null>((resolve) => push({ kind: "prompt", opts, resolve }));
}

export function AdminDialogHost() {
  const [queue, setQueue] = useState<Request[]>([]);
  useEffect(() => {
    enqueue = (r) => setQueue((q) => [...q, r]);
    return () => {
      enqueue = null;
    };
  }, []);
  const current = queue[0];
  if (!current) return null;
  const done = () => setQueue((q) => q.slice(1));

  if (current.kind === "confirm") {
    const { opts, resolve } = current;
    return <ConfirmView opts={opts} onDone={(v) => { resolve(v); done(); }} />;
  }
  const { opts, resolve } = current;
  return <PromptView opts={opts} onDone={(v) => { resolve(v); done(); }} />;
}

function ConfirmView({ opts, onDone }: Readonly<{ opts: ConfirmOptions; onDone: (v: boolean) => void }>) {
  const i18n = useAdminI18nOptional();
  const pick = (bn: string, en: string) => (i18n ? i18n.pick(bn, en) : bn);
  const danger = opts.danger ?? DANGER.test(opts.message);
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => confirmRef.current?.focus(), []);
  return (
    <AdminModal
      title={opts.title ?? (danger ? pick("সতর্কতা", "Warning") : pick("নিশ্চিত করুন", "Please confirm"))}
      closeLabel={pick("বন্ধ করুন", "Close")}
      onClose={() => onDone(false)}
      footer={
        <>
          <button type="button" className="pd-area-page-btn" onClick={() => onDone(false)}>
            {opts.cancelLabel ?? pick("বাতিল", "Cancel")}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={() => onDone(true)}
            className={`rounded-md px-4 py-2 text-sm font-semibold text-white ${danger ? "bg-[#ef5f5f] hover:bg-[#dc4a4a]" : "bg-[#ff6c2f] hover:bg-[#e85f27]"}`}
          >
            {opts.confirmLabel ?? (danger ? pick("হ্যাঁ, এগিয়ে যান", "Yes, continue") : pick("নিশ্চিত করুন", "Confirm"))}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full ${danger ? "bg-[#fdeaea] text-[#dc2626]" : "bg-[#fff1ea] text-[#ff6c2f]"}`}>
          {danger ? <AlertTriangle className="size-5" aria-hidden /> : <HelpCircle className="size-5" aria-hidden />}
        </span>
        <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--pd-admin-app-fg)]">{opts.message}</p>
      </div>
    </AdminModal>
  );
}

function PromptView({ opts, onDone }: Readonly<{ opts: PromptOptions; onDone: (v: string | null) => void }>) {
  const i18n = useAdminI18nOptional();
  const pick = (bn: string, en: string) => (i18n ? i18n.pick(bn, en) : bn);
  const [value, setValue] = useState(opts.defaultValue ?? "");
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (opts.required && value.trim() === "") return;
    onDone(value);
  };
  const field = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm";
  return (
    <AdminModal
      title={opts.title ?? pick("তথ্য দিন", "Enter a value")}
      closeLabel={pick("বন্ধ করুন", "Close")}
      onClose={() => onDone(null)}
    >
      <form onSubmit={submit} className="space-y-3">
        <p className="whitespace-pre-line text-sm text-[var(--pd-admin-app-fg)]">{opts.message}</p>
        <label className="block text-xs font-medium text-[var(--pd-admin-muted)]">
          {opts.label ?? ""}
          {opts.multiline ? (
            <textarea ref={ref} className={`${field} h-24`} value={value} placeholder={opts.placeholder} onChange={(e) => setValue(e.target.value)} />
          ) : (
            <input ref={ref} className={field} value={value} inputMode={opts.inputMode} placeholder={opts.placeholder} onChange={(e) => setValue(e.target.value)} />
          )}
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className="pd-area-page-btn" onClick={() => onDone(null)}>
            {pick("বাতিল", "Cancel")}
          </button>
          <button
            type="submit"
            className="rounded-md bg-[#ff6c2f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e85f27] disabled:opacity-60"
            disabled={!!opts.required && value.trim() === ""}
          >
            {opts.confirmLabel ?? pick("ঠিক আছে", "OK")}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

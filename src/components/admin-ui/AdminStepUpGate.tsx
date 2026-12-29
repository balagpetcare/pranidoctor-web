"use client";

import { useCallback, useId, useState } from "react";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { isStepUpRequired, setStepUpToken } from "@/lib/admin/admin-stepup";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { useAdminI18nOptional } from "@/lib/admin-i18n/AdminLanguageProvider";

import { AdminModal } from "./AdminModal";

type Pending = { action: () => Promise<void>; message: string };

/**
 * Password re-confirmation for the admin actions that can lock a customer out.
 *
 * `run(action)` executes the action; if the backend answers `STEP_UP_REQUIRED` (HTTP 428), it shows the password
 * dialog, exchanges the password for a short-lived confirmation token and re-runs the very same action. The caller
 * never has to know about the token, and no other call is retried on its behalf.
 *
 * The dialog is a render value rather than a global host so a page keeps its own confirmation: two pages open in two
 * tabs cannot share a pending action.
 */
export function useAdminStepUp() {
  const i18n = useAdminI18nOptional();
  const pick = useCallback((bn: string, en: string) => (i18n ? i18n.pick(bn, en) : en), [i18n]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fieldId = useId();

  const run = useCallback(async (action: () => Promise<void>, message: string) => {
    try {
      await action();
    } catch (e) {
      if (!isStepUpRequired(e)) throw e;
      setPassword("");
      setError(null);
      setPending({ action, message });
    }
  }, []);

  const close = useCallback(() => {
    setPending(null);
    setPassword("");
    setError(null);
    setBusy(false);
  }, []);

  const submit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!pending || password.length === 0) return;
      setBusy(true);
      setError(null);
      let token: string;
      let expiresIn: number;
      try {
        const r = await readAdminJson<{ token: string; expiresIn: number }>(
          await adminFetch("/api/admin/auth/step-up", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ password }),
          }),
        );
        token = r.token;
        expiresIn = r.expiresIn;
      } catch (err) {
        setBusy(false);
        setError(
          err instanceof Error ? err.message : pick("নিশ্চিতকরণ ব্যর্থ হয়েছে। আবার চেষ্টা করুন।", "Confirmation failed. Try again."),
        );
        return;
      }
      setStepUpToken(token, expiresIn);
      const action = pending.action;
      // The dialog stays open across the action it confirmed: if the request still fails after the password — a 409 on
      // the last active admin, a dead batch — the message belongs in the box the operator is already looking at, not in
      // a toast behind a dialog that has already closed itself.
      try {
        await action();
        setPending(null);
        setPassword("");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : pick("কাজটি সম্পন্ন হয়নি। আবার চেষ্টা করুন।", "The action did not complete. Try again."),
        );
      } finally {
        setBusy(false);
      }
    },
    [pending, password, pick],
  );

  const dialog = pending ? (
    <AdminModal
      title={pick("আপনার পাসওয়ার্ড নিশ্চিত করুন", "Confirm your password")}
      description={pick(
        "এই কাজটি প্রতিষ্ঠান স্থগিত করতে পারে অথবা কারও প্রবেশাধিকার কেড়ে নিতে পারে। চালিয়ে যেতে নিজের অ্যাডমিন পাসওয়ার্ড দিন।",
        "This action can suspend an organisation or remove somebody's access. Enter your own admin password to continue.",
      )}
      closeLabel={pick("বন্ধ করুন", "Close")}
      onClose={close}
      footer={
        <>
          <button type="button" className="pd-area-page-btn" onClick={close} disabled={busy}>
            {pick("বাতিল", "Cancel")}
          </button>
          <button
            type="submit"
            form={fieldId}
            className="rounded-md bg-[#ff6c2f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            disabled={busy || password.length === 0}
          >
            {busy ? pick("নিশ্চিত হচ্ছে…", "Confirming…") : pick("নিশ্চিত করুন", "Confirm")}
          </button>
        </>
      }
    >
      <p className="text-sm text-[var(--pd-admin-muted)]">{pending.message}</p>
      <form id={fieldId} onSubmit={submit} className="space-y-2">
        <label htmlFor={`${fieldId}-password`} className="block text-sm font-medium">
          {pick("পাসওয়ার্ড", "Password")}
          <input
            id={`${fieldId}-password`}
            type="password"
            autoComplete="current-password"
            autoFocus
            className="mt-1 w-full rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm text-[#dc2626]">
            {error}
          </p>
        ) : null}
        <p className="text-xs text-[var(--pd-admin-muted)]">
          {pick(
            "নিশ্চিতকরণ দশ মিনিট কার্যকর থাকে এবং কেবল আপনার ক্ষেত্রে প্রযোজ্য।",
            "The confirmation lasts ten minutes and applies only to you.",
          )}
        </p>
      </form>
    </AdminModal>
  ) : null;

  return { run, dialog };
}

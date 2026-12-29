"use client";

import { useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { post } from "@/lib/portal/api";

export function PortalStepUpDialog({
  open,
  onClose,
  onVerified,
}: {
  open: boolean;
  onClose: () => void;
  onVerified: () => void;
}) {
  const { t } = useAdminI18n();
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!open) return null;
  async function request() {
    setBusy(true);
    setError(null);
    const r = await post("auth/step-up/request");
    setBusy(false);
    if (r.ok) setSent(true);
    else setError(r.message);
  }
  async function verify() {
    setBusy(true);
    setError(null);
    const r = await post("auth/step-up/verify", { code });
    setBusy(false);
    if (r.ok) {
      onClose();
      onVerified();
    } else setError(r.message);
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="step-up-title" className="portal-card w-full max-w-sm p-6">
        <h2 id="step-up-title" className="text-lg font-semibold">
          {t("portal.stepup.title")}
        </h2>
        <p className="mt-2 text-sm text-slate-600">{t("portal.stepup.body")}</p>
        {!sent ? (
          <button type="button" onClick={request} disabled={busy} className="portal-button mt-5 w-full">
            {busy ? t("portal.stepup.sending") : t("portal.stepup.send")}
          </button>
        ) : (
          <>
            <label className="sr-only" htmlFor="step-up-code">
              {t("portal.stepup.codeLabel")}
            </label>
            <input
              id="step-up-code"
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              className="portal-input mt-4"
              placeholder={t("portal.stepup.codePlaceholder")}
            />
            <button
              type="button"
              onClick={verify}
              disabled={busy || code.length !== 6}
              className="portal-button mt-3 w-full"
            >
              {busy ? t("portal.stepup.verifying") : t("portal.stepup.verify")}
            </button>
          </>
        )}
        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        ) : null}
        <button type="button" onClick={onClose} className="mt-4 w-full text-sm text-slate-600 underline">
          {t("portal.common.cancel")}
        </button>
      </div>
    </div>
  );
}

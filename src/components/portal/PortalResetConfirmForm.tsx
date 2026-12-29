"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { AdminLanguageProvider, useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminLang } from "@/lib/admin-i18n/messages";
import { post } from "@/lib/portal/api";

import { PortalAuthError, PortalAuthField, PortalAuthScreen, PortalAuthSubmit } from "./PortalAuthScreen";

/**
 * Step 2 of portal password recovery.
 *
 * The token arrives in the query string because that is how it arrives in the email; it is single-use, expires in
 * 30 minutes, and spending it signs the account out everywhere. The minimum length matches the backend
 * (`RESET_MIN_PASSWORD_LENGTH = 10`) — the browser check is a courtesy, the server check is the rule.
 */
function ResetConfirmBody() {
  const { t } = useAdminI18n();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mismatch = repeat.length > 0 && repeat !== password;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (mismatch) return;
    setBusy(true);
    setError(null);
    const r = await post<{ message: string }>("auth/reset-password", { token, password });
    setBusy(false);
    if (r.ok) setDone(true);
    else setError(r.message);
  }

  return (
    <PortalAuthScreen
      title={t("portal.resetConfirm.title")}
      body={
        done ? (
          t("portal.resetConfirm.done")
        ) : token ? (
          t("portal.resetConfirm.body")
        ) : (
          t("portal.resetConfirm.needsLink")
        )
      }
    >
      {done ? (
        <a className="pd-lk-submit" href="/portal/login">
          {t("portal.invite.signIn")}
        </a>
      ) : !token ? (
        <a className="pd-lk-submit" href="/portal/reset-password">
          {t("portal.resetConfirm.requestNew")}
        </a>
      ) : (
        <form onSubmit={submit}>
          <PortalAuthField
            label={t("portal.resetConfirm.newPassword")}
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PortalAuthField
            label={t("portal.resetConfirm.repeat")}
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            aria-invalid={mismatch}
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
          />
          <PortalAuthError>{mismatch ? t("portal.resetConfirm.mismatch") : error}</PortalAuthError>
          <PortalAuthSubmit busy={busy} disabled={mismatch}>
            {busy ? t("portal.invite.saving") : t("portal.resetConfirm.submit")}
          </PortalAuthSubmit>
        </form>
      )}
      {done ? null : (
        <div className="pd-lk-links">
          <a href="/portal/login" className="pd-lk-link">
            {t("portal.reset.back")}
          </a>
        </div>
      )}
    </PortalAuthScreen>
  );
}

export function PortalResetConfirmForm({ initialLang }: Readonly<{ initialLang: AdminLang }>) {
  return (
    <AdminLanguageProvider initialLang={initialLang}>
      <ResetConfirmBody />
    </AdminLanguageProvider>
  );
}

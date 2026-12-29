"use client";

import { useState } from "react";

import { AdminLanguageProvider, useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminLang } from "@/lib/admin-i18n/messages";
import { post } from "@/lib/portal/api";

import { PortalAuthError, PortalAuthField, PortalAuthScreen, PortalAuthSubmit } from "./PortalAuthScreen";

/**
 * Step 1 of portal password recovery.
 *
 * The screen never confirms whether the address belongs to an account: the backend answers every request with the
 * same sentence, and this form prints exactly what it is given. That is deliberate — an account-enumeration oracle
 * on a public form is worth more to an attacker than the reset flow is worth to the user.
 */
function ResetRequestBody() {
  const { t } = useAdminI18n();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await post<{ message: string }>("auth/request-password-reset", { email });
    setBusy(false);
    if (r.ok) setMessage(r.data.message);
    else setError(r.message);
  }

  return (
    <PortalAuthScreen title={t("portal.reset.title")} body={message ? null : t("portal.reset.body")}>
      {message ? (
        <p role="status">{message}</p>
      ) : (
        <form onSubmit={submit}>
          <PortalAuthField
            label={t("portal.reset.email")}
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <PortalAuthError>{error}</PortalAuthError>
          <PortalAuthSubmit busy={busy}>{busy ? t("portal.reset.sending") : t("portal.reset.submit")}</PortalAuthSubmit>
        </form>
      )}
      <div className="pd-lk-links">
        <a href="/portal/login" className="pd-lk-link">
          {t("portal.reset.back")}
        </a>
      </div>
    </PortalAuthScreen>
  );
}

export function PortalResetRequestForm({ initialLang }: Readonly<{ initialLang: AdminLang }>) {
  return (
    <AdminLanguageProvider initialLang={initialLang}>
      <ResetRequestBody />
    </AdminLanguageProvider>
  );
}

"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { AdminLanguageProvider, useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminLang } from "@/lib/admin-i18n/messages";
import { post } from "@/lib/portal/api";

import { PortalAuthError, PortalAuthField, PortalAuthScreen, PortalAuthSubmit } from "./PortalAuthScreen";

function AcceptInviteBody() {
  const { t } = useAdminI18n();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await post("auth/accept-invite", { token, password });
    setBusy(false);
    if (r.ok) setDone(true);
    else setMsg(r.message);
  }

  return (
    <PortalAuthScreen title={t("portal.invite.title")} body={done ? t("portal.invite.done") : t("portal.invite.body")}>
      {done ? (
        <a className="pd-lk-submit" href="/portal/login">
          {t("portal.invite.signIn")}
        </a>
      ) : (
        <form onSubmit={submit}>
          <PortalAuthField
            label={t("portal.invite.newPassword")}
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PortalAuthError>{msg}</PortalAuthError>
          <PortalAuthSubmit busy={busy} disabled={!token}>
            {busy ? t("portal.invite.saving") : t("portal.invite.submit")}
          </PortalAuthSubmit>
        </form>
      )}
    </PortalAuthScreen>
  );
}

export function PortalAcceptInviteForm({ initialLang }: Readonly<{ initialLang: AdminLang }>) {
  return (
    <AdminLanguageProvider initialLang={initialLang}>
      <AcceptInviteBody />
    </AdminLanguageProvider>
  );
}

"use client";

import { useEffect, useState } from "react";

import { AdminLanguageProvider, useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminLang } from "@/lib/admin-i18n/messages";
import { post } from "@/lib/portal/api";

/**
 * Exchanges an administrator's one-time handoff code for a real portal session.
 *
 * The code is in the URL because that is what the admin console hands over; the exchange happens immediately on mount,
 * and the page says what is going on rather than showing a blank screen. A second visit to the same URL fails here —
 * the backend clears the handoff hash on first use — so a copied link is not a copied session.
 */
function AssistingBody({ code }: Readonly<{ code: string }>) {
  const { t } = useAdminI18n();
  // A handoff link with no code in it has already failed; deciding that during render keeps the effect free of a
  // synchronous setState, which React (and the lint rule) is right to warn about.
  const [failed, setFailed] = useState(!code);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!code) return;
    let alive = true;
    void post<{ grantId: string }>("auth/takeover/redeem", { code }).then((result) => {
      if (!alive) return;
      if (result.ok) {
        window.location.replace("/portal");
        return;
      }
      setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, [code, attempt]);

  return (
    <div className="portal-content">
      <div className="portal-card portal-card-body space-y-3">
        <h1 className="text-lg font-semibold">{t("portal.assist.title")}</h1>
        {failed ? (
          <>
            <p className="text-sm text-[#dc2626]" role="alert">
              {t("portal.assist.failed")}
            </p>
            <button
              type="button"
              className="rounded-md bg-[#ff6c2f] px-4 py-2 text-sm font-medium text-white"
              onClick={() => {
                setFailed(false);
                setAttempt((a) => a + 1);
              }}
            >
              {t("portal.assist.retry")}
            </button>
          </>
        ) : (
          <>
            <p className="text-sm">{t("portal.assist.body")}</p>
            <p className="text-sm text-[var(--pd-admin-muted)]" role="status">
              {t("portal.assist.redirecting")}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export function PortalAssistForm({ code, initialLang }: Readonly<{ code: string; initialLang: AdminLang }>) {
  return (
    <AdminLanguageProvider initialLang={initialLang}>
      <AssistingBody code={code} />
    </AdminLanguageProvider>
  );
}

"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AdminLanguageProvider, useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminLang, AdminMessageKey } from "@/lib/admin-i18n/messages";
import { AdminThemeProvider } from "@/components/admin-ui/AdminThemeProvider";
import { PORTAL_UI_STORAGE_KEY } from "@/components/admin-ui/admin-theme-types";
import { AdminLayoutShell } from "@/components/admin-ui/AdminLayoutShell";
import { getPortalNavGroups } from "@/components/admin-ui/portal-nav";
import { portalFetch, post } from "@/lib/portal/api";

/** The live admin-assisted session, as `/auth/me` reports it. Non-null only while an administrator is looking on. */
export type PortalTakeover = {
  grantId: string;
  adminUserId: string;
  adminEmail: string | null;
  reason: string;
  startedAt: string;
  expiresAt: string;
};

export type PortalMe = {
  user: { id: string; email: string };
  organization: { id: string; type: "MEDICINE_COMPANY" | "SEMEN_COMPANY" | "REGULATOR" | "GOVT_AUTHORITY"; nameEn: string };
  orgRole: string;
  permissions: string[];
  takeover: PortalTakeover | null;
};

const TYPE_LABEL_KEY: Record<PortalMe["organization"]["type"], AdminMessageKey> = {
  MEDICINE_COMPANY: "portal.org.medicine",
  SEMEN_COMPANY: "portal.org.semen",
  REGULATOR: "portal.org.regulator",
  GOVT_AUTHORITY: "portal.org.authority",
};

const MeContext = createContext<PortalMe | null>(null);
export const usePortalMe = () => useContext(MeContext);

export function PortalFooter() {
  const { t } = useAdminI18n();
  return (
    <footer className="portal-footer">
      © {new Date().getFullYear()} Prani Doctor · {t("portal.footer.product")} ·{" "}
      <a href="mailto:support@pranidoctor.com" className="underline">
        {t("portal.footer.support")}
      </a>
    </footer>
  );
}

/**
 * The banner a member sees while an administrator is assisting their session.
 *
 * Visible on every portal page, not dismissible, and it carries the reason the administrator typed plus the hard end
 * time. The member can end the session themselves: an assisted session is theirs to close, and closing it revokes the
 * cookie immediately rather than waiting for the grant to lapse.
 */
function TakeoverBanner({ takeover }: Readonly<{ takeover: PortalTakeover }>) {
  const { t, lang } = useAdminI18n();
  const [ending, setEnding] = useState(false);
  const [failed, setFailed] = useState(false);
  const endsAt = new Date(takeover.expiresAt).toLocaleString(lang === "en" ? "en-GB" : "bn-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const end = useCallback(async () => {
    setEnding(true);
    setFailed(false);
    const result = await post<{ ended: boolean }>("auth/takeover/end", {});
    if (result.ok) {
      window.location.assign("/portal/login");
      return;
    }
    setEnding(false);
    setFailed(true);
  }, []);

  return (
    <div role="status" className="mb-4 rounded-md border border-[#b45309] bg-[#fef3c7] p-3 text-sm text-[#7c2d12]">
      <p className="font-semibold">{t("portal.takeover.title")}</p>
      <p className="mt-1">
        {t("portal.takeover.body", { time: endsAt })}
        {takeover.adminEmail ? ` · ${takeover.adminEmail}` : ""}
      </p>
      <p className="mt-1 text-xs">{t("portal.takeover.reason", { reason: takeover.reason })}</p>
      <button
        type="button"
        onClick={() => void end()}
        disabled={ending}
        className="mt-2 rounded-md border border-[#b45309] px-3 py-1 text-xs font-medium disabled:opacity-60"
      >
        {ending ? t("portal.takeover.ending") : t("portal.takeover.end")}
      </button>
      {failed ? <p className="mt-1 text-xs text-[#dc2626]">{t("portal.takeover.endFailed")}</p> : null}
    </div>
  );
}

function PortalFrame({ children }: Readonly<{ children: React.ReactNode }>) {
  const { t, lang } = useAdminI18n();
  const [me, setMe] = useState<PortalMe | null>(null);
  useEffect(() => {
    let alive = true;
    void portalFetch<PortalMe>("auth/me").then((response) => {
      if (!alive) return;
      if (response.ok) setMe(response.data);
      else window.location.href = "/portal/login";
    });
    return () => { alive = false; };
  }, []);

  if (!me) {
    return (
      <div className="portal-content">
        <div className="portal-card portal-card-body" role="status">
          {t("portal.loading")}
        </div>
      </div>
    );
  }

  const groups = getPortalNavGroups(me.organization.type, t, me.permissions);
  return (
    <MeContext.Provider value={me}>
      <AdminThemeProvider storageKey={PORTAL_UI_STORAGE_KEY}>
        <AdminLayoutShell
          navGroups={groups}
          portalMode
          initialLang={lang}
          organizationName={me.organization.nameEn}
          organizationType={`${t(TYPE_LABEL_KEY[me.organization.type])} · ${me.orgRole}`}
          portalEmail={me.user.email}
          brandHref="/portal"
          brandName="Prani Doctor"
          onPortalSignOut={async () => {
            await post("auth/logout");
            window.location.href = "/portal/login";
          }}
        >
          {me.takeover ? <TakeoverBanner takeover={me.takeover} /> : null}
          {children}
        </AdminLayoutShell>
      </AdminThemeProvider>
    </MeContext.Provider>
  );
}

export function PortalShell({
  children,
  initialLang,
}: Readonly<{ children: React.ReactNode; initialLang: AdminLang }>) {
  return (
    <AdminLanguageProvider initialLang={initialLang}>
      <PortalFrame>{children}</PortalFrame>
    </AdminLanguageProvider>
  );
}

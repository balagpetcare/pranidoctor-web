"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { AdminLanguageProvider } from "@/lib/admin-i18n/AdminLanguageProvider";
import { AdminThemeProvider } from "@/components/admin-ui/AdminThemeProvider";
import { PORTAL_UI_STORAGE_KEY } from "@/components/admin-ui/admin-theme-types";
import { AdminLayoutShell } from "@/components/admin-ui/AdminLayoutShell";
import { getPortalNavGroups } from "@/components/admin-ui/portal-nav";
import { portalFetch, post } from "@/lib/portal/api";

export type PortalMe = {
  user: { id: string; email: string };
  organization: { id: string; type: "MEDICINE_COMPANY" | "SEMEN_COMPANY" | "REGULATOR" | "GOVT_AUTHORITY"; nameEn: string };
  orgRole: string;
  permissions: string[];
};

const typeLabel: Record<PortalMe["organization"]["type"], string> = {
  MEDICINE_COMPANY: "Medicine organization", SEMEN_COMPANY: "Semen organization",
  REGULATOR: "Council organization", GOVT_AUTHORITY: "Authority organization",
};
const MeContext = createContext<PortalMe | null>(null);
export const usePortalMe = () => useContext(MeContext);

export function PortalFooter() {
  return <footer className="portal-footer">© {new Date().getFullYear()} Prani Doctor · External Portal · Local environment · <a href="mailto:support@pranidoctor.com" className="underline">Support</a></footer>;
}

export function PortalShell({ children }: Readonly<{ children: React.ReactNode }>) {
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

  if (!me) return <div className="portal-content"><div className="portal-card portal-card-body" role="status">Loading portal...</div></div>;
  const groups = getPortalNavGroups(me.organization.type);
  return <MeContext.Provider value={me}>
    <AdminLanguageProvider initialLang="en"><AdminThemeProvider storageKey={PORTAL_UI_STORAGE_KEY}>
      <AdminLayoutShell navGroups={groups} portalMode initialLang="en" organizationName={me.organization.nameEn} organizationType={`${typeLabel[me.organization.type]} · ${me.orgRole}`} portalEmail={me.user.email} brandHref="/portal" brandName="Prani Doctor" onPortalSignOut={async () => { await post("auth/logout"); window.location.href = "/portal/login"; }}>
        {children}
      </AdminLayoutShell>
    </AdminThemeProvider></AdminLanguageProvider>
  </MeContext.Provider>;
}

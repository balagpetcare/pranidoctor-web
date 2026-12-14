"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState } from "react";

import { portalFetch, post } from "@/lib/portal/api";

import { usePortalLang } from "./usePortalLang";

export type PortalMe = {
  user: { id: string; email: string };
  organization: { id: string; type: "MEDICINE_COMPANY" | "SEMEN_COMPANY" | "REGULATOR" | "GOVT_AUTHORITY"; nameBn: string; nameEn: string };
  orgRole: string;
  permissions: string[];
};

const MeContext = createContext<PortalMe | null>(null);
export const usePortalMe = () => useContext(MeContext);

export function PortalShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const { t, lang, toggle } = usePortalLang();
  const [me, setMe] = useState<PortalMe | null>(null);

  useEffect(() => {
    let alive = true;
    void portalFetch<PortalMe>("auth/me").then((r) => {
      if (!alive) return;
      if (r.ok) setMe(r.data);
      else window.location.href = "/portal/login";
    });
    return () => {
      alive = false;
    };
  }, []);

  async function signOut() {
    await post("auth/logout");
    window.location.href = "/portal/login";
  }

  if (!me) return <p className="p-8 text-sm text-zinc-500">…</p>;
  const orgName = lang === "bn" ? me.organization.nameBn : me.organization.nameEn;
  const type = me.organization.type;
  return (
    <MeContext.Provider value={me}>
      <div className="min-h-screen bg-zinc-50 text-zinc-900" lang={lang}>
        <header className="flex flex-wrap items-center gap-4 border-b border-zinc-200 bg-white px-6 py-3">
          <span className="font-semibold">{t.brand}</span>
          <nav className="flex gap-4 text-sm">
            <Link href="/portal" className="text-emerald-800 hover:underline">{t.dashboard}</Link>
            {type === "MEDICINE_COMPANY" ? <>
              <Link href="/portal/medicine" className="text-emerald-800 hover:underline">{t.medicineUsage}</Link>
              <Link href="/portal/medicine/products" className="text-emerald-800 hover:underline">{t.medicineProducts}</Link>
              <Link href="/portal/medicine/reports" className="text-emerald-800 hover:underline">{t.medicineReports}</Link>
            </> : null}
            {type === "SEMEN_COMPANY" ? <>
              <Link href="/portal/semen" className="text-emerald-800 hover:underline">{t.semenUsage}</Link>
              <Link href="/portal/semen/catalog" className="text-emerald-800 hover:underline">{t.semenCatalog}</Link>
            </> : null}
            {type === "REGULATOR" ? <>
              <Link href="/portal/council/registry" className="text-emerald-800 hover:underline">{t.councilRegistry}</Link>
              <Link href="/portal/council/cases" className="text-emerald-800 hover:underline">{t.councilCases}</Link>
            </> : null}
            {type === "GOVT_AUTHORITY" ? <Link href="/portal/authority/disease-surveillance" className="text-emerald-800 hover:underline">{t.diseaseSurveillance}</Link> : null}
          </nav>
          <span className="ml-auto text-sm text-zinc-600">{orgName}</span>
          <button type="button" onClick={toggle} className="text-xs text-emerald-700 underline">{t.lang}</button>
          <button type="button" onClick={signOut} className="text-sm text-zinc-700 underline">{t.signOut}</button>
        </header>
        <main className="mx-auto max-w-5xl p-6">{children}</main>
      </div>
    </MeContext.Provider>
  );
}

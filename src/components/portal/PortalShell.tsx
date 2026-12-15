"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Activity, Beaker, ClipboardList, FileCheck2, LayoutDashboard, LogOut, Menu, Package, ShieldCheck, Ticket, X } from "lucide-react";

import { portalFetch, post } from "@/lib/portal/api";

export type PortalMe = {
  user: { id: string; email: string };
  organization: { id: string; type: "MEDICINE_COMPANY" | "SEMEN_COMPANY" | "REGULATOR" | "GOVT_AUTHORITY"; nameEn: string };
  orgRole: string;
  permissions: string[];
};

const labels = {
  MEDICINE_COMPANY: [
    ["Medicine", "/portal/medicine", Activity], ["Medicine catalogue", "/portal/medicine/products", Package], ["Quality reports", "/portal/medicine/reports", FileCheck2],
  ],
  SEMEN_COMPANY: [["Semen usage", "/portal/semen", Activity], ["Semen catalogue", "/portal/semen/catalog", Beaker], ["Support tickets", "/portal/semen/tickets", Ticket]],
  REGULATOR: [["Doctor registry", "/portal/council/registry", ClipboardList], ["Council cases", "/portal/council/cases", FileCheck2]],
  GOVT_AUTHORITY: [["Disease surveillance", "/portal/authority/disease-surveillance", ShieldCheck]],
} as const;

const typeLabel: Record<PortalMe["organization"]["type"], string> = { MEDICINE_COMPANY: "Medicine organization", SEMEN_COMPANY: "Semen organization", REGULATOR: "Council organization", GOVT_AUTHORITY: "Authority organization" };
const MeContext = createContext<PortalMe | null>(null);
export const usePortalMe = () => useContext(MeContext);

export function PortalFooter() { return <footer className="portal-footer">© {new Date().getFullYear()} Prani Doctor · External Portal · Local environment · <a href="mailto:support@pranidoctor.com" className="underline">Support</a></footer>; }

export function PortalShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const [me, setMe] = useState<PortalMe | null>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => { let alive = true; void portalFetch<PortalMe>("auth/me").then((r) => { if (!alive) return; if (r.ok) setMe(r.data); else window.location.href = "/portal/login"; }); return () => { alive = false; }; }, []);
  async function signOut() { await post("auth/logout"); window.location.href = "/portal/login"; }
  const items = useMemo(() => me ? labels[me.organization.type] : [], [me]);
  if (!me) return <div className="portal-content"><div className="portal-card portal-card-body" role="status">Loading portal...</div></div>;
  return <MeContext.Provider value={me}>
    <div className="portal-layout">
      {open ? <button className="portal-backdrop" aria-label="Close navigation" onClick={() => setOpen(false)} /> : null}
      <aside className={`portal-sidebar ${open ? "open" : ""}`} aria-label="Portal navigation">
        <Link href="/portal" className="portal-logo" onClick={() => setOpen(false)}><span className="portal-logo-mark">PD</span><span>Prani Doctor<br /><small className="font-normal text-slate-500">External Portal</small></span></Link>
        <nav className="portal-nav"><div className="portal-nav-title">Workspace</div><Link href="/portal" className={`portal-nav-link ${pathname === "/portal" ? "active" : ""}`} onClick={() => setOpen(false)}><LayoutDashboard size={18} aria-hidden />Dashboard</Link>{items.map(([label, href, Icon]) => <Link key={href} href={href} className={`portal-nav-link ${pathname === href ? "active" : ""}`} onClick={() => setOpen(false)}><Icon size={18} aria-hidden />{label}</Link>)}</nav>
      </aside>
      <div className="portal-main">
        <header className="portal-topbar"><button className="portal-menu-button" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={24} /></button><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{me.organization.nameEn}</p><p className="truncate text-xs text-slate-500">{typeLabel[me.organization.type]}</p></div><div className="ml-auto flex items-center gap-3"><span className="hidden rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700 sm:inline-flex">{me.orgRole}</span><details className="relative"><summary className="cursor-pointer list-none rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600">{me.user.email}</summary><div className="absolute right-0 z-50 mt-2 w-52 rounded-lg border border-slate-200 bg-white p-2 shadow-lg"><p className="px-3 py-2 text-xs text-slate-500">Account</p><button className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50" onClick={() => void signOut()}><LogOut size={16} />Sign out</button></div></details></div></header>
        <main className="portal-content">{children}</main><PortalFooter />
      </div>
    </div>
  </MeContext.Provider>;
}

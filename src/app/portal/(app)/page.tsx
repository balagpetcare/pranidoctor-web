"use client";

import { usePortalMe } from "@/components/portal/PortalShell";

export default function PortalHomePage() {
  const me = usePortalMe();
  if (!me) return null;
  return <section><header className="portal-page-header"><div><h1 className="portal-page-title">Dashboard</h1><p className="portal-page-description">A secure overview of your organization workspace.</p></div></header><div className="grid gap-4 md:grid-cols-3"><div className="portal-card portal-card-body"><p className="text-sm text-slate-500">Organization</p><p className="mt-2 text-lg font-semibold">{me.organization.nameEn}</p></div><div className="portal-card portal-card-body"><p className="text-sm text-slate-500">Role</p><p className="mt-2 text-lg font-semibold">{me.orgRole}</p></div><div className="portal-card portal-card-body"><p className="text-sm text-slate-500">Account email</p><p className="mt-2 break-all text-lg font-semibold">{me.user.email}</p></div></div><div className="portal-card portal-card-body mt-6"><h2 className="text-base font-semibold">Workspace activity</h2><p className="mt-2 text-sm text-slate-500">Aggregate portal activity will appear here as data becomes available.</p></div></section>;
}

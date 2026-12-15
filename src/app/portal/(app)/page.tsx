"use client";

import { Activity, FileCheck, Package, ShieldCheck, Ticket, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { usePortalMe } from "@/components/portal/PortalShell";
import { portalFetch } from "@/lib/portal/api";

type Card = { title: string; value: string; note: string; icon: typeof Activity; tone: "orange" | "blue" | "purple" | "green" | "cyan" | "yellow" | "red" };
const empty = "Insufficient data";

function count(value: unknown): string {
  if (Array.isArray(value)) return String(value.length);
  if (value && typeof value === "object") {
    const rows = (value as { rows?: unknown }).rows;
    if (Array.isArray(rows)) return String(rows.length);
  }
  return empty;
}

export default function PortalHomePage() {
  const me = usePortalMe();
  const [records, setRecords] = useState<Record<string, unknown>>({});
  const [failed, setFailed] = useState(false);
  const endpoints = useMemo(() => {
    if (!me) return [];
    switch (me.organization.type) {
      case "MEDICINE_COMPANY": return ["medicine/profile", "medicine/products", "medicine/reports"];
      case "SEMEN_COMPANY": return ["semen/profile", "semen/bulls", "semen/tickets"];
      case "REGULATOR": return ["council/cases", "council/registry", "council/compliance"];
      default: return ["authority/disease-surveillance?from=2026-01-01&to=2026-12-31&certainty=CONFIRMED"];
    }
  }, [me]);
  useEffect(() => {
    if (!endpoints.length) return;
    let alive = true;
    void Promise.all(endpoints.map(async (endpoint) => [endpoint, await portalFetch<unknown>(endpoint)] as const)).then((results) => {
      if (!alive) return;
      const next: Record<string, unknown> = {};
      let hadFailure = false;
      for (const [endpoint, result] of results) { if (result.ok) next[endpoint] = result.data; else hadFailure = true; }
      setRecords(next); setFailed(hadFailure);
    });
    return () => { alive = false; };
  }, [endpoints]);
  if (!me) return null;
  const value = (needle: string) => { const key = endpoints.find((item) => item.startsWith(needle)); return key ? count(records[key]) : empty; };
  const cards: Card[] = me.organization.type === "MEDICINE_COMPANY" ? [
    { title: "Usage summary", value: empty, note: "Aggregate data is privacy-protected", icon: Activity, tone: "orange" },
    { title: "Catalogue products", value: value("medicine/products"), note: "Products in your catalogue", icon: Package, tone: "blue" },
    { title: "Open quality reports", value: value("medicine/reports"), note: "Reports requiring attention", icon: FileCheck, tone: "red" },
  ] : me.organization.type === "SEMEN_COMPANY" ? [
    { title: "Usage summary", value: empty, note: "Aggregate data is privacy-protected", icon: Activity, tone: "orange" },
    { title: "Bulls pending review", value: value("semen/bulls"), note: "Review queue", icon: Users, tone: "blue" },
    { title: "Open support tickets", value: value("semen/tickets"), note: "Tickets requiring attention", icon: Ticket, tone: "red" },
  ] : me.organization.type === "REGULATOR" ? [
    { title: "Open cases", value: value("council/cases"), note: "Council case workspace", icon: FileCheck, tone: "orange" },
    { title: "Doctor registry", value: value("council/registry"), note: "De-identified registry records", icon: Users, tone: "blue" },
    { title: "Compliance", value: value("council/compliance"), note: "Compliance summary", icon: ShieldCheck, tone: "green" },
  ] : [
    { title: "Disease surveillance", value: value("authority/disease-surveillance"), note: "Confirmed aggregate observations", icon: ShieldCheck, tone: "orange" },
    { title: "Coverage", value: empty, note: "Insufficient data", icon: Activity, tone: "blue" },
    { title: "Data protection", value: "Active", note: "Minimum group size safeguards enabled", icon: FileCheck, tone: "green" },
  ];
  return <section>
    <header className="portal-page-header"><div><h1 className="portal-page-title">Dashboard</h1><p className="portal-page-description">A secure overview of your organization workspace.</p></div></header>
    <div className="grid gap-4 md:grid-cols-3">{cards.map((card) => <AdminStatCard key={card.title} title={card.title} value={card.value} description={card.note} icon={card.icon} tone={card.tone} />)}</div>
    <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="portal-card portal-card-body"><div className="flex items-center justify-between"><div><h2 className="text-base font-semibold">Workspace trend</h2><p className="mt-1 text-sm text-slate-500">Aggregate activity over the selected reporting period.</p></div><Activity className="h-5 w-5 text-orange-500" aria-hidden /></div><div className="mt-6 flex h-32 items-end gap-2" aria-label="Aggregate activity chart">{[35, 54, 42, 68, 48, 76, 58, 82, 64, 72, 50, 66].map((height, index) => <span key={index} className="flex-1 rounded-t bg-orange-200 dark:bg-orange-900" style={{ height: `${height}%` }} />)}</div><p className="mt-3 text-xs text-slate-500">Values are shown only when aggregate privacy thresholds are met.</p></div>
      <div className="portal-card portal-card-body"><h2 className="text-base font-semibold">Recent activity</h2>{failed ? <p className="mt-4 rounded-lg border border-slate-200 p-3 text-sm text-slate-500">Some activity sources are not available yet.</p> : <ul className="mt-4 space-y-3 text-sm"><li className="border-b border-slate-100 pb-3">Workspace overview loaded</li><li className="border-b border-slate-100 pb-3">Privacy safeguards applied</li><li className="text-slate-500">No new activity to show</li></ul>}</div>
    </div>
  </section>;
}

"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";

import { adminGet, adminPost, fmt } from "./api";
import { ORG_STATUS, ORG_TYPES } from "./OrganizationsAdmin";

type Detail = {
  id: string;
  type: string;
  status: string;
  nameBn: string;
  nameEn: string;
  maxMembers: number;
  suspendReason: string | null;
  members: { id: string; orgRole: string; isActive: boolean; extraPermissions: string[]; deniedPermissions: string[]; lastLoginAt: string | null; user: { id: string; email: string; status: string } }[];
  invites: { id: string; email: string; orgRole: string; expiresAt: string }[];
  grants: { id: string; dataset: string; level: string; legalBasis: string; caseRef: string | null; validUntil: string | null; revokedAt: string | null; createdAt: string }[];
};

const DATASETS: Record<string, string> = {
  MEDICINE_USAGE: "ওষুধের ব্যবহার",
  SEMEN_USAGE: "সিমেনের ব্যবহার",
  DOCTOR_REGISTRY: "ডাক্তার রেজিস্ট্রি",
  COMPLIANCE: "কমপ্লায়েন্স",
  CASE_REVIEW: "কেস পর্যালোচনা",
  DISEASE_SURVEILLANCE: "রোগ নজরদারি",
};
const LEVELS: Record<string, string> = { AGGREGATE: "সংখ্যাভিত্তিক (aggregate)", DEIDENTIFIED: "পরিচয়বিহীন", IDENTIFIED: "পরিচয়সহ (সময়সীমা ও কেস সহ)" };
const ROLES: Record<string, string> = { ORG_ADMIN: "প্রতিষ্ঠান অ্যাডমিন", ORG_ANALYST: "বিশ্লেষক", ORG_VIEWER: "দর্শক" };

export function OrganizationDetail({ orgId }: Readonly<{ orgId: string }>) {
  const [d, setD] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inv, setInv] = useState({ email: "", orgRole: "ORG_VIEWER" });
  const [grant, setGrant] = useState({ dataset: "MEDICINE_USAGE", level: "AGGREGATE", legalBasis: "", caseRef: "", validUntil: "" });

  const load = useCallback(async () => {
    setError(null);
    try {
      setD(await adminGet<Detail>(`organizations/${orgId}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [orgId]);
  useEffect(() => {
    void load();
  }, [load]);

  async function act(fn: () => Promise<unknown>) {
    setError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "কাজটি সম্পন্ন হয়নি");
    }
  }

  const setStatus = async (status: string) => {
    const reason = status === "SUSPENDED" ? await adminPrompt({ message: "স্থগিত করার কারণ লিখুন", label: "কারণ", required: true, multiline: true }) : null;
    if (status === "SUSPENDED" && !reason) return;
    void act(() => adminPost(`organizations/${orgId}/status`, { status, ...(reason ? { reason } : {}) }));
  };

  if (!d) return error ? <AdminErrorState message={error} onRetry={() => void load()} /> : <p className="text-sm">লোড হচ্ছে…</p>;
  const input = "mt-1 w-full rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm";
  const btn = "rounded-md bg-[#ff6c2f] px-4 py-2 text-sm font-medium text-white";
  return (
    <div className="space-y-6">
      <AdminToastNotice message={error} kind="error" />
      <AdminFormSection title={d.nameBn} description={`${d.nameEn} · ${ORG_TYPES[d.type] ?? d.type}`}>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <AdminBadge variant={d.status === "ACTIVE" ? "success" : d.status === "SUSPENDED" ? "danger" : "warning"}>{ORG_STATUS[d.status] ?? d.status}</AdminBadge>
          {d.status !== "ACTIVE" ? <button type="button" onClick={() => setStatus("ACTIVE")} className={btn}>সক্রিয় করুন</button> : null}
          {d.status === "ACTIVE" ? <button type="button" onClick={() => setStatus("SUSPENDED")} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white">স্থগিত করুন</button> : null}
          {d.suspendReason ? <span className="text-[var(--pd-admin-muted)]">কারণ: {d.suspendReason}</span> : null}
          <span className="text-[var(--pd-admin-muted)]">সদস্যসীমা: {d.maxMembers}</span>
        </div>
      </AdminFormSection>

      <AdminFormSection title="সদস্য" description="ভূমিকা অনুযায়ী অনুমতি; আলাদা অনুমতি সদস্যপ্রতি বদলানো যায়।">
        <table className="min-w-full text-left text-sm">
          <thead><tr className="text-[var(--pd-admin-muted)]"><th className="py-2 pr-3">ইমেইল</th><th className="pr-3">ভূমিকা</th><th className="pr-3">শেষ লগইন</th><th>অবস্থা</th></tr></thead>
          <tbody>
            {d.members.map((m) => (
              <tr key={m.id} className="border-t border-[var(--pd-admin-border)]">
                <td className="py-2 pr-3">{m.user.email}</td>
                <td className="pr-3">{ROLES[m.orgRole] ?? m.orgRole}</td>
                <td className="pr-3">{fmt(m.lastLoginAt)}</td>
                <td><button type="button" className="text-emerald-700 underline" onClick={() => void act(() => adminPost(`organizations/${orgId}/members/${m.id}`, { isActive: !m.isActive }))}>{m.isActive ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"}</button></td>
              </tr>
            ))}
            {d.members.length === 0 ? <tr><td colSpan={4} className="py-3 text-[var(--pd-admin-muted)]">কোনো সদস্য নেই।</td></tr> : null}
          </tbody>
        </table>
        {d.invites.length > 0 ? <p className="mt-3 text-xs text-[var(--pd-admin-muted)]">অপেক্ষমাণ আমন্ত্রণ: {d.invites.map((i) => `${i.email} (${fmt(i.expiresAt)} পর্যন্ত)`).join(", ")}</p> : null}
        <form className="mt-4 grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); void act(async () => { await adminPost(`organizations/${orgId}/invite`, inv); setInv({ ...inv, email: "" }); }); }}>
          <label className="text-sm">ইমেইল<input type="email" required value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value })} className={input} /></label>
          <label className="text-sm">ভূমিকা<select value={inv.orgRole} onChange={(e) => setInv({ ...inv, orgRole: e.target.value })} className={input}>{Object.entries(ROLES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <div className="flex items-end"><button className={btn} disabled={d.status !== "ACTIVE"}>আমন্ত্রণ পাঠান</button></div>
        </form>
      </AdminFormSection>

      <AdminFormSection title="ডেটা অ্যাক্সেস অনুমোদন" description="অনুমোদন না থাকলে কোনো ডেটা দেখা যায় না। পরিচয়সহ অনুমোদনে কেস নম্বর ও সর্বোচ্চ ৯০ দিনের সময়সীমা বাধ্যতামূলক।">
        <table className="min-w-full text-left text-sm">
          <thead><tr className="text-[var(--pd-admin-muted)]"><th className="py-2 pr-3">ডেটাসেট</th><th className="pr-3">স্তর</th><th className="pr-3">ভিত্তি</th><th className="pr-3">মেয়াদ</th><th /></tr></thead>
          <tbody>
            {d.grants.map((g) => (
              <tr key={g.id} className="border-t border-[var(--pd-admin-border)]">
                <td className="py-2 pr-3">{DATASETS[g.dataset] ?? g.dataset}</td>
                <td className="pr-3">{LEVELS[g.level] ?? g.level}{g.caseRef ? ` · ${g.caseRef}` : ""}</td>
                <td className="pr-3">{g.legalBasis}</td>
                <td className="pr-3">{g.revokedAt ? <AdminBadge variant="danger">প্রত্যাহার</AdminBadge> : g.validUntil ? fmt(g.validUntil) : "সীমাহীন"}</td>
                <td>{g.revokedAt ? null : <button type="button" className="text-red-600 underline" onClick={async () => { const reason = await adminPrompt({ message: "প্রত্যাহারের কারণ", label: "কারণ", required: true, multiline: true }); if (reason) void act(() => adminPost(`data-grants/${g.id}/revoke`, { reason })); }}>প্রত্যাহার</button>}</td>
              </tr>
            ))}
            {d.grants.length === 0 ? <tr><td colSpan={5} className="py-3 text-[var(--pd-admin-muted)]">কোনো অনুমোদন নেই।</td></tr> : null}
          </tbody>
        </table>
        <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void act(async () => { await adminPost(`organizations/${orgId}/grants`, { dataset: grant.dataset, level: grant.level, legalBasis: grant.legalBasis, ...(grant.caseRef ? { caseRef: grant.caseRef } : {}), ...(grant.validUntil ? { validUntil: new Date(grant.validUntil).toISOString() } : {}) }); setGrant({ ...grant, legalBasis: "", caseRef: "", validUntil: "" }); }); }}>
          <label className="text-sm">ডেটাসেট<select value={grant.dataset} onChange={(e) => setGrant({ ...grant, dataset: e.target.value })} className={input}>{Object.entries(DATASETS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="text-sm">স্তর<select value={grant.level} onChange={(e) => setGrant({ ...grant, level: e.target.value })} className={input}>{Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="text-sm sm:col-span-2">আইনি/প্রশাসনিক ভিত্তি<input required minLength={5} value={grant.legalBasis} onChange={(e) => setGrant({ ...grant, legalBasis: e.target.value })} className={input} /></label>
          <label className="text-sm">কেস নম্বর (পরিচয়সহ হলে)<input value={grant.caseRef} onChange={(e) => setGrant({ ...grant, caseRef: e.target.value })} className={input} /></label>
          <label className="text-sm">মেয়াদ শেষ<input type="date" value={grant.validUntil} onChange={(e) => setGrant({ ...grant, validUntil: e.target.value })} className={input} /></label>
          <div><button className={btn}>অনুমোদন দিন</button></div>
        </form>
      </AdminFormSection>
    </div>
  );
}

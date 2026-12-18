"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";

import { adminGet, adminPost, fmt } from "./api";

type Org = {
  id: string;
  type: string;
  status: string;
  nameBn: string;
  nameEn: string;
  createdAt: string;
  _count: { members: number; grants: number };
};
type Lookups = {
  catalogCompanies: { id: string; name: string; linked: boolean }[];
  semenProviders: { id: string; name: string; linked: boolean }[];
};

export const ORG_TYPES: Record<string, string> = {
  MEDICINE_COMPANY: "ওষুধ কোম্পানি",
  SEMEN_COMPANY: "সিমেন/ব্রিডিং কোম্পানি",
  REGULATOR: "ভেটেরিনারি কাউন্সিল (নিয়ন্ত্রক)",
  GOVT_AUTHORITY: "সরকারি কর্তৃপক্ষ",
};
export const ORG_STATUS: Record<string, string> = { PENDING: "অপেক্ষমাণ", ACTIVE: "সক্রিয়", SUSPENDED: "স্থগিত" };
const statusVariant = (s: string) => (s === "ACTIVE" ? "success" : s === "SUSPENDED" ? "danger" : "warning");

export function OrganizationsAdmin() {
  const [items, setItems] = useState<Org[]>([]);
  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ type: "MEDICINE_COMPANY", nameBn: "", nameEn: "", contactEmail: "", linkId: "" });

  const load = useCallback(async () => {
    try {
      const [list, lk] = await Promise.all([adminGet<{ items: Org[] }>("organizations"), adminGet<Lookups>("org-lookups")]);
      setItems(list.items);
      setLookups(lk);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await adminPost("organizations", {
        type: form.type,
        nameBn: form.nameBn,
        nameEn: form.nameEn,
        ...(form.contactEmail ? { contactEmail: form.contactEmail } : {}),
        ...(form.type === "MEDICINE_COMPANY" && form.linkId ? { catalogCompanyId: form.linkId } : {}),
        ...(form.type === "SEMEN_COMPANY" && form.linkId ? { semenProviderId: form.linkId } : {}),
      });
      setForm({ type: form.type, nameBn: "", nameEn: "", contactEmail: "", linkId: "" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "তৈরি করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  const linkOptions = form.type === "MEDICINE_COMPANY" ? lookups?.catalogCompanies : form.type === "SEMEN_COMPANY" ? lookups?.semenProviders : undefined;
  const input = "mt-1 w-full rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm";

  return (
    <div className="space-y-6">
      <AdminToastNotice message={error} kind="error" />
      <AdminFormSection title="নতুন প্রতিষ্ঠান" description="কোম্পানি/কর্তৃপক্ষ তৈরি হলে অবস্থা ‘অপেক্ষমাণ’ থাকে; সক্রিয় করার পর সদস্যদের আমন্ত্রণ দেওয়া যাবে।">
        <form onSubmit={create} className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">ধরন
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, linkId: "" })} className={input}>
              {Object.entries(ORG_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          {linkOptions ? (
            <label className="text-sm">{form.type === "MEDICINE_COMPANY" ? "ক্যাটালগ কোম্পানি" : "সিমেন সরবরাহকারী"} (বাধ্যতামূলক)
              <select required value={form.linkId} onChange={(e) => setForm({ ...form, linkId: e.target.value })} className={input}>
                <option value="">— বেছে নিন —</option>
                {linkOptions.map((o) => <option key={o.id} value={o.id} disabled={o.linked}>{o.name}{o.linked ? " (যুক্ত আছে)" : ""}</option>)}
              </select>
            </label>
          ) : <span />}
          <label className="text-sm">নাম (বাংলা)<input required minLength={2} value={form.nameBn} onChange={(e) => setForm({ ...form, nameBn: e.target.value })} className={input} /></label>
          <label className="text-sm">Name (English)<input required minLength={2} value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className={input} /></label>
          <label className="text-sm">যোগাযোগের ইমেইল<input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className={input} /></label>
          <div className="flex items-end"><button disabled={busy} className="rounded-md bg-[#ff6c2f] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">তৈরি করুন</button></div>
        </form>
      </AdminFormSection>

      <AdminFormSection title="প্রতিষ্ঠানসমূহ" description="">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead><tr className="text-[var(--pd-admin-muted)]"><th className="py-2 pr-3">নাম</th><th className="pr-3">ধরন</th><th className="pr-3">অবস্থা</th><th className="pr-3">সদস্য</th><th className="pr-3">অনুমোদন</th><th>তৈরি</th></tr></thead>
            <tbody>
              {items.map((o) => (
                <tr key={o.id} className="border-t border-[var(--pd-admin-border)]">
                  <td className="py-2 pr-3"><Link className="text-emerald-700 underline" href={`/admin/organizations/${o.id}`}>{o.nameBn}</Link><div className="text-xs text-[var(--pd-admin-muted)]">{o.nameEn}</div></td>
                  <td className="pr-3">{ORG_TYPES[o.type] ?? o.type}</td>
                  <td className="pr-3"><AdminBadge variant={statusVariant(o.status)}>{ORG_STATUS[o.status] ?? o.status}</AdminBadge></td>
                  <td className="pr-3">{o._count.members}</td>
                  <td className="pr-3">{o._count.grants}</td>
                  <td>{fmt(o.createdAt)}</td>
                </tr>
              ))}
              {items.length === 0 ? <tr><td colSpan={6} className="py-4 text-[var(--pd-admin-muted)]">কোনো প্রতিষ্ঠান নেই।</td></tr> : null}
            </tbody>
          </table>
        </div>
      </AdminFormSection>
    </div>
  );
}

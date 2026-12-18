"use client";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { translateDoctorCopy } from "@/components/admin/doctors/doctor-copy";

import { useCallback, useEffect, useState } from "react";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { DoctorErrorState as AdminErrorState } from "@/components/admin/doctors/DoctorErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Event = { id: string; createdAt: string; actorUserId: string; targetType: string; targetId: string | null; afterJson: { action?: string } | null };
const subjects: Record<string, string> = { doctor_document: "নথি", doctor_service: "সেবা", doctor_location: "অবস্থান", doctor_qualification: "যোগ্যতা", doctor_application: "আবেদন", doctor_profile: "প্রোফাইল" };
const actions: Record<string, string> = { approve: "অনুমোদন", reject: "প্রত্যাখ্যান", request_changes: "সংশোধন চাওয়া", suspend: "স্থগিত", reactivate: "সক্রিয়" };

export function DoctorReviewActivity() {
  const { lang } = useAdminI18n();
  const tr = useCallback((text: string) => translateDoctorCopy(text, lang), [lang]);
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<{ items: Event[]; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      setData(await readAdminJson(await adminFetch(`/api/admin/doctor-review-activity?offset=${offset}`)));
    } catch (e) { setError(e instanceof Error ? e.message : tr("তথ্য আনা যায়নি।")); }
    finally { setLoading(false); }
  }, [offset, tr]);
  useEffect(() => { void load(); }, [load]);
  return <div className="space-y-4" lang={lang}>
    <AdminPageHeader title={tr("ডাক্তার যাচাইয়ের কার্যক্রম")} description={tr("প্রশাসকের সিদ্ধান্তের ইতিহাস দেখুন।")} />
    {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
    {loading ? <AdminLoadingState message={tr("লোড হচ্ছে…")} /> : null}
    {!loading && !error && data?.items.length === 0 ? <AdminEmptyState title={tr("কার্যক্রম নেই")} description={tr("নতুন সিদ্ধান্ত এখানে দেখা যাবে।")} /> : null}
    {!loading && !error && data && data.items.length > 0 ? <AdminTable>
      <thead><tr><th>{tr("সময়")}</th><th>{tr("বিষয়")}</th><th>{tr("সিদ্ধান্ত")}</th><th>{tr("রেকর্ড")}</th><th>{tr("পর্যালোচক")}</th></tr></thead>
      <tbody>{data.items.map((e) => <tr key={e.id}>
        <td>{new Date(e.createdAt).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")}</td><td>{tr(subjects[e.targetType] ?? e.targetType)}</td>
        <td>{tr(actions[e.afterJson?.action ?? ""] ?? e.afterJson?.action ?? "—")}</td><td>{e.targetId ?? "—"}</td><td>{e.actorUserId}</td>
      </tr>)}</tbody>
    </AdminTable> : null}
    {data && data.total > 50 ? <div className="d-flex gap-2">
      <button className="btn btn-light" disabled={loading || offset === 0} onClick={() => setOffset(Math.max(0, offset - 50))}>{tr("পূর্ববর্তী")}</button>
      <button className="btn btn-light" disabled={loading || offset + 50 >= data.total} onClick={() => setOffset(offset + 50)}>{tr("পরবর্তী")}</button>
    </div> : null}
  </div>;
}

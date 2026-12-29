"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { translateDoctorCopy } from "@/components/admin/doctors/doctor-copy";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { adminToast as toast } from "@/lib/admin/toast";
import { useAdminAuth } from "@/lib/admin-auth/AdminAuthProvider";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { DoctorErrorState as AdminErrorState } from "@/components/admin/doctors/DoctorErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";
import { richHtmlToPlain } from "@/lib/rich-text-plain";
import { SERVICE_KINDS, type ServiceKind } from "./service-approval-kinds";
import { LegacyServiceReviews } from "./LegacyServiceReviews";

type Row = {
  id: string;
  kind: string;
  providerName: string;
  title: string;
  description: string | null;
  mode: string;
  priceBdt: number;
  instantPriceBdt?: number | null;
  durationMinutes: number | null;
  species: string[];
  approval: "PENDING" | "APPROVED" | "REJECTED";
  approvalNote: string | null;
  scopeApproved: boolean;
  createdAt: string;
};

const SPECIES: Record<string, string> = { cattle_goat: "গরু-ছাগল", poultry_duck: "হাঁস-মুরগি", pet: "পোষা প্রাণী" };
const MODES: Record<string, string> = { ONLINE_CONSULTATION: "অনলাইন পরামর্শ", HOME_VISIT: "হোম ভিজিট", CLINIC_VISIT: "ক্লিনিক সার্ভিস", EMERGENCY_CALL: "জরুরি কল", EMERGENCY_HOME: "জরুরি হোম ভিজিট" };
const KINDS: Record<string, string> = { DOCTOR: "ডাক্তার", AI_TECHNICIAN: "এআই টেকনিশিয়ান", HEALTH_WORKER: "স্বাস্থ্যকর্মী" };
const KIND_EN: Record<ServiceKind, string> = { DOCTOR: "Doctors", AI_TECHNICIAN: "AI technicians", HEALTH_WORKER: "Health workers" };
const TABS: [Row["approval"], string][] = [
  ["PENDING", "অপেক্ষমান"],
  ["APPROVED", "অনুমোদিত"],
  ["REJECTED", "প্রত্যাখ্যাত"],
];

export function ServiceApprovals({ initialKind = "" }: { initialKind?: ServiceKind | "" }) {
  const { lang, n, pick } = useAdminI18n();
  const { can } = useAdminAuth();
  const tr = useCallback((text: string) => translateDoctorCopy(text, lang), [lang]);
  const [tab, setTab] = useState<Row["approval"]>("PENDING");
  const [kind, setKind] = useState<ServiceKind | "">(initialKind);
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<{ rows: Row[]; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setError(null);
    try {
      const params = new URLSearchParams({ approval: tab, limit: "50", offset: String(offset) });
      if (kind) params.set("kind", kind);
      const result = await readAdminJson<{ rows: Row[]; total: number }>(await adminFetch(`/api/admin/provider-offerings?${params}`));
      if (id === requestId.current) setData(result);
    } catch (e) {
      if (id === requestId.current) setError(e instanceof Error ? e.message : tr("লোড করা যায়নি"));
    }
  }, [tab, offset, kind, tr]);
  useEffect(() => {
    void load();
  }, [load]);

  async function decide(id: string, action: "approve" | "reject") {
    const note = notes[id]?.trim();
    if (action === "reject" && !note) {
      setMsg(tr("প্রত্যাখ্যানের কারণ লিখুন।"));
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/provider-offerings/${id}/decision`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, ...(note ? { note } : {}) }),
        }),
      );
      await load();
      toast.success(pick("সিদ্ধান্ত সংরক্ষিত হয়েছে।", "Decision saved."));
    } catch (e) {
      setMsg(e instanceof Error ? e.message : tr("কাজটি সম্পন্ন হয়নি"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6" lang={lang}>
      <AdminPageHeader
        title={pick("সেবা অনুমোদন", "Service approvals")}
        description={pick("সব ধরনের পার্টনারের সেবার আবেদন ও অনুমোদনের অবস্থা দেখুন।", "Review service submissions and approval status across partner types.")}
      />
      <nav aria-label={pick("সেবা ব্যবস্থাপনা", "Service management")} className="rounded-[var(--pd-admin-radius,0.75rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
        <p className="mb-3 text-sm font-semibold text-[var(--pd-admin-app-fg)]">{pick("সেবা ব্যবস্থাপনা", "Service management")}</p>
        <div className="flex flex-wrap gap-2">
        {[
          ["/admin/services", pick("সব সেবা", "All services")],
          ["/admin/service-media", pick("বিবরণ ও মিডিয়া", "Content & media")],
          ["/admin/service-reviews", pick("গ্রাহকের রিভিউ", "Customer reviews")],
          ["/admin/service-policy", pick("নীতি", "Policies")],
          ["/admin/service-disputes", pick("বিরোধ", "Disputes")],
          ...(can("serviceInstance.view") ? [["/enterprise/services/review", pick("বিশেষায়িত সেবা পর্যালোচনা", "Specialized service review")]] : []),
        ].map(([href, label]) => <AdminActionButton key={href} href={href!} variant="secondary" className="px-3 py-1.5 text-xs">{label}</AdminActionButton>)}
        </div>
      </nav>
      <AdminFormSection title={pick("পর্যালোচনার ফিল্টার", "Review filters")}>
      <div className="flex flex-wrap items-end gap-4">
        <label className="min-w-0 space-y-1.5 text-sm sm:min-w-56">
          <span className="block font-medium">{pick("সেবাদাতার ধরন", "Provider type")}</span>
          <select className="w-full rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-[var(--pd-admin-app-fg)] focus-visible:outline-2 focus-visible:outline-[#ff6c2f]" value={kind} onChange={e => { setKind(e.target.value as ServiceKind | ""); setOffset(0); setData(null); }}>
            <option value="">{pick("সব সেবাদাতা", "All providers")}</option>
            {SERVICE_KINDS.map(k => <option key={k} value={k}>{pick(KINDS[k]!, KIND_EN[k])}</option>)}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-2" aria-label={pick("অনুমোদনের অবস্থা", "Approval status")}>
        {TABS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            aria-pressed={tab === k}
            onClick={() => { setTab(k); setOffset(0); setData(null); }}
            className={cn(
              "rounded-[var(--pd-admin-radius-sm,0.5rem)] px-3 py-2 text-sm font-medium ring-1 focus-visible:outline-2 focus-visible:outline-[#ff6c2f]",
              tab === k ? "bg-[#ff6c2f] text-white ring-[#ff6c2f]" : "bg-[var(--pd-admin-surface)] text-[var(--pd-admin-app-fg)] ring-[var(--pd-admin-border)]",
            )}
          >
            {tr(label) }
          </button>
        ))}
      </div>
      </AdminFormSection>
      <AdminToastNotice message={msg} kind="error" />
      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {!data && !error ? <AdminLoadingState message={tr("লোড হচ্ছে…")} /> : null}
      {data ? (
        <AdminFormSection title={tr("সেবা তালিকা")} description={`${pick("মোট", "Total")} ${n(data.total)}`}>
          {data.rows.length === 0 ? (
            <AdminEmptyState title={tr("কোনো সেবা নেই")} description={tr("এই অবস্থায় কিছু মেলেনি।")} />
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {data.rows.map((r) => (
                <li key={r.id} className="space-y-2 py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-medium">{r.title}</span>
                      <span className="ml-2 text-xs text-zinc-500">
                        {r.providerName} · {tr(KINDS[r.kind] ?? r.kind)} · {tr(MODES[r.mode] ?? r.mode)}
                      </span>
                    </div>
                    <AdminBadge variant={r.scopeApproved ? "neutral" : "danger"}>{r.priceBdt} {tr("টাকা")}{r.instantPriceBdt != null && r.instantPriceBdt !== r.priceBdt ? ` · ${pick("এখনই কল", "Call now")} ${r.instantPriceBdt} ${tr("টাকা")}` : ""}</AdminBadge>
                  </div>
                  <Link href={`/admin/services/${encodeURIComponent(r.id)}`} className="text-sm text-[var(--pd-admin-primary)] hover:underline">
                    {pick("সেবার বিস্তারিত", "Service details")}
                  </Link>
                  {r.description ? <p className="whitespace-pre-line text-zinc-600 dark:text-zinc-300">{richHtmlToPlain(r.description)}</p> : null}
                  <p className="text-xs text-zinc-500">
                    {tr("প্রাণী:")} {r.species.map((s) => tr(SPECIES[s] ?? s)).join(", ")}
                    {r.durationMinutes ? ` · ${r.durationMinutes} ${tr("মিনিট")}` : ""}
                  </p>
                  {!r.scopeApproved ? <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-300">{pick("প্রাণীর অনুমোদিত scope-এর বাইরে", "Animal is outside approved scope")}</p> : null}
                  {r.approvalNote ? <p className="text-xs text-red-700 dark:text-red-300">{tr("কারণ:")} {r.approvalNote}</p> : null}
                  {tab !== "APPROVED" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        className="min-w-[200px] flex-1 rounded-md border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        placeholder={tr("প্রত্যাখ্যানের কারণ")}
                        value={notes[r.id] ?? ""}
                        onChange={(e) => setNotes((m) => ({ ...m, [r.id]: e.target.value }))}
                      />
                      <AdminActionButton variant="primary" disabled={busy} className="px-3 py-1.5 text-xs" onClick={() => void decide(r.id, "approve")}>
                        {tr("অনুমোদন")}
                      </AdminActionButton>
                      {tab === "PENDING" ? (
                        <AdminActionButton variant="danger" disabled={busy} className="px-3 py-1.5 text-xs" onClick={() => void decide(r.id, "reject")}>
                          {tr("প্রত্যাখ্যান")}
                        </AdminActionButton>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {data.total > 50 ? <div className="d-flex gap-2 mt-3">
            <AdminActionButton variant="secondary" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 50))}>{tr("পূর্ববর্তী")}</AdminActionButton>
            <AdminActionButton variant="secondary" disabled={offset + 50 >= data.total} onClick={() => setOffset(offset + 50)}>{tr("পরবর্তী")}</AdminActionButton>
          </div> : null}
        </AdminFormSection>
      ) : null}
      <div id="legacy-service-reviews"><LegacyServiceReviews status={tab} kind={kind} /></div>
    </div>
  );
}

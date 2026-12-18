"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { adminToast as toast } from "@/lib/admin/toast";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import type { ServiceKind } from "./service-approval-kinds";
import { AiServiceReviewEditor } from "./AiServiceReviewEditor";

type HealthService = { code: string; name: string; feeBdt: number | null; active: boolean; description?: string };
type Payload = { services?: HealthService[]; title?: string; description?: string | null; animalType?: string; basePrice?: string;
  visitFee?: string | null; emergencyFee?: string | null; breedOrSemenType?: string | null; offerPrice?: string | null; discountPercent?: string | null;
  semenPrice?: string | null; aiServiceCharge?: string | null; repeatServicePolicy?: string | null; followUpIncluded?: boolean; technicianServiceNote?: string | null; isAvailable?: boolean };
type Row = { id: string; source: "HEALTH_WORKER" | "AI_TECHNICIAN"; providerId: string; providerName: string; payload: Payload; current: Payload | null; origin: string; note: string | null; revision: number; templateLocked?: boolean };
type Status = "PENDING" | "APPROVED" | "REJECTED";
const ANIMALS: Record<string, string> = { CATTLE: "গবাদিপশু", GOAT: "ছাগল", POULTRY: "পোল্ট্রি", DOG: "কুকুর", CAT: "বিড়াল", OTHER: "অন্যান্য" };

function PayloadDetails({ payload }: { payload: Payload }) {
  const { lang, pick, n } = useAdminI18n();
  const amount = (value: string | number) => `৳ ${new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US", { maximumFractionDigits: 2 }).format(Number(value))}`;
  return <>
    {payload.services?.map((s, i) => <div key={`${s.code}-${i}`} className="rounded-lg border border-[var(--pd-admin-border)] p-3 text-sm">
      <p className="font-medium">{s.name} · {s.feeBdt === null ? "—" : amount(s.feeBdt)}</p>
      <p>{s.active ? pick("চালু", "Enabled") : pick("বন্ধ", "Disabled")}</p>{s.description && <p>{s.description}</p>}
    </div>)}
    {payload.title && <div className="space-y-1 text-sm"><p className="font-medium">{payload.title}</p>
      <p>{payload.animalType ? pick(ANIMALS[payload.animalType] ?? payload.animalType, payload.animalType) : "—"} · {payload.breedOrSemenType ?? "—"}</p>
      <p>{pick("মূল ফি", "Base price")}: {payload.basePrice ? amount(payload.basePrice) : "—"}</p>
      {([['ভিজিট ফি', 'Visit fee', payload.visitFee], ['জরুরি ফি', 'Emergency fee', payload.emergencyFee], ['সিমেন মূল্য', 'Semen price', payload.semenPrice], ['সেবা চার্জ', 'Service charge', payload.aiServiceCharge], ['অফার মূল্য', 'Offer price', payload.offerPrice], ['ছাড় (%)', 'Discount (%)', payload.discountPercent]] as const).map(([bn, en, value]) => value != null && <p key={en}>{pick(bn, en)}: {en === 'Discount (%)' ? n(Number(value)) : amount(value)}</p>)}
      <p>{payload.description}</p><p>{payload.repeatServicePolicy}</p><p>{payload.technicianServiceNote}</p>
      <p>{pick("সেবাটি দৃশ্যমান", "Listing available")}: {payload.isAvailable ? pick("হ্যাঁ", "Yes") : pick("না", "No")}</p>
      <p>{pick("ফলো-আপ", "Follow-up")}: {payload.followUpIncluded ? pick("হ্যাঁ", "Yes") : pick("না", "No")}</p>
    </div>}
  </>;
}

export function LegacyServiceReviews({ status, kind }: { status: Status; kind: ServiceKind | "" }) {
  const { pick, n } = useAdminI18n();
  const [page, setPage] = useState<{ rows: Row[]; total: number } | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const request = useRef(0);
  const enabled = kind !== "DOCTOR";
  const load = useCallback(async () => {
    if (!enabled) return;
    const id = ++request.current;
    setError(null);
    try {
      const params = new URLSearchParams({ status, limit: "50", offset: String(offset) });
      if (kind) params.set("source", kind);
      const result = await readAdminJson<{ rows: Row[]; total: number }>(await adminFetch(`/api/admin/legacy-service-reviews?${params}`));
      if (id === request.current) setPage(result);
    } catch (e) { if (id === request.current) setError(e instanceof Error ? e.message : "Unable to load reviews"); }
  }, [enabled, kind, status, offset]);
  useEffect(() => { setPage(null); void load(); }, [load]);
  useEffect(() => { setOffset(0); }, [kind, status]);

  async function decide(row: Row, action: "approve" | "reject") {
    const note = notes[row.id]?.trim();
    if (action === "reject" && !note) { toast.error(pick("প্রত্যাখ্যানের কারণ লিখুন।", "Enter a reason for rejection.")); return; }
    setBusy(true); setError(null);
    try {
      await readAdminJson(await adminFetch(`/api/admin/legacy-service-reviews/${encodeURIComponent(row.id)}/decision`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, revision: row.revision, ...(note ? { note } : {}) }),
      }));
      toast.success(pick("সিদ্ধান্ত সংরক্ষিত হয়েছে।", "Decision saved."));
      await load();
    } catch (e) { toast.error(e instanceof Error ? e.message : pick("সিদ্ধান্ত সংরক্ষণ করা যায়নি।", "Unable to save decision")); }
    finally { setBusy(false); }
  }
  if (!enabled) return null;
  return <AdminFormSection title={pick("পুরোনো ও বিশেষায়িত সেবার রিভিউ", "Legacy and specialized service reviews")}
    description={pick("অনুমোদনের আগে প্রকাশিত তথ্য অপরিবর্তিত থাকে। প্রত্যাখ্যান করলে আগের প্রকাশনা বহাল থাকে।", "Published information stays unchanged until approval. Rejecting a proposal keeps the previous publication.")}>
    {error ? <AdminErrorState title={pick("সমস্যা হয়েছে", "Something went wrong")} message={error} retryLabel={pick("আবার চেষ্টা করুন", "Try again")} onRetry={() => void load()} /> : null}
    {!page && !error ? <AdminLoadingState message={pick("লোড হচ্ছে…", "Loading…")} /> : null}
    {page && !page.rows.length ? <AdminEmptyState title={pick("কোনো রিভিউ নেই", "No reviews")} description={pick("এই ফিল্টারে কিছু মেলেনি।", "No reviews match this filter.")} /> : null}
    {page?.rows.map(row => <article key={row.id} className="space-y-3 border-b border-[var(--pd-admin-border)] py-4 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold">{row.providerName} · {row.source === "HEALTH_WORKER" ? pick("স্বাস্থ্যকর্মী", "Health worker") : pick("এআই টেকনিশিয়ান", "AI technician")}</div>
        <Link className="text-sm text-[var(--pd-admin-primary)] hover:underline" href={`/admin/partner-verifications/${row.source}/${encodeURIComponent(row.providerId)}`}>
          {pick("সেবাদাতার প্রোফাইল", "Provider profile")}
        </Link>
      </div>
      {row.origin === "LEGACY_INVENTORY" && <p className="text-sm text-[var(--pd-admin-muted)]">{pick("বিদ্যমান সেবার রেকর্ড", "Existing service record")}</p>}
      {row.current && <details className="rounded-lg border border-[var(--pd-admin-border)] p-3">
        <summary className="cursor-pointer text-sm font-medium">{pick("আগের প্রকাশিত তথ্য", "Previously published information")}</summary>
        <div className="mt-3 space-y-2"><PayloadDetails payload={row.current} /></div>
      </details>}
      {row.current && <p className="text-sm font-medium">{pick("প্রস্তাবিত তথ্য", "Proposed information")}</p>}
      <PayloadDetails payload={row.payload} />
      {row.source === "AI_TECHNICIAN" && <AiServiceReviewEditor key={`${row.id}:${row.revision}`} id={row.id}
        revision={row.revision} initial={row.payload} templateLocked={!!row.templateLocked} onSaved={load} />}
      {row.note && <p className="text-sm">{row.note}</p>}
      {status === "PENDING" && <div className="flex flex-wrap items-center gap-2">
        <input aria-label={pick("সিদ্ধান্তের মন্তব্য", "Decision note")} placeholder={pick("প্রত্যাখ্যানের কারণ", "Reason for rejection")}
          maxLength={500} value={notes[row.id] ?? ""} onChange={e => setNotes(m => ({ ...m, [row.id]: e.target.value }))}
          className="min-w-0 basis-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm sm:flex-1 sm:basis-auto" />
        <AdminActionButton disabled={busy} onClick={() => void decide(row, "approve")}>{pick("অনুমোদন", "Approve")}</AdminActionButton>
        <AdminActionButton variant="danger" disabled={busy} onClick={() => void decide(row, "reject")}>{pick("প্রত্যাখ্যান", "Reject")}</AdminActionButton>
      </div>}
    </article>)}
    {page && page.total > 50 && <div className="flex items-center gap-2"><span>{n(page.total)}</span>
      <AdminActionButton variant="secondary" disabled={!offset} onClick={() => setOffset(Math.max(0, offset - 50))}>{pick("পূর্ববর্তী", "Previous")}</AdminActionButton>
      <AdminActionButton variant="secondary" disabled={offset + 50 >= page.total} onClick={() => setOffset(offset + 50)}>{pick("পরবর্তী", "Next")}</AdminActionButton>
    </div>}
  </AdminFormSection>;
}

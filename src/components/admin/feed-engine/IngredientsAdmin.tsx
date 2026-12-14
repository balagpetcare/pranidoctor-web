"use client";

import { AlertTriangle, CircleDollarSign, Eye, Layers, Pencil, Plus, Search, Wheat } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { bnNumber } from "@/components/admin/areas/area-api";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination, PAGE_SIZES } from "@/components/admin-ui/AdminPagination";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { KLASS_BN, KLASS_ORDER, LIST_HREF, limitSummary, show, useIngredients } from "./ingredient-shared";

const input = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm";
const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-[#ff6c2f] bg-[#fff1ea] text-[#ff6c2f]" : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)] hover:border-[#ff6c2f]"}`;

type Quick = "" | "noprice" | "stale" | "unusable" | "limits" | "custom";

export function IngredientsAdmin() {
  const router = useRouter();
  const { rows, error, reload } = useIngredients();
  const [q, setQ] = useState("");
  const [klass, setKlass] = useState("");
  const [quick, setQuick] = useState<Quick>("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);

  const all = useMemo(() => rows ?? [], [rows]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return all.filter((r) => {
      if (t && !`${r.code} ${r.nameBn} ${r.nameEn ?? ""}`.toLowerCase().includes(t)) return false;
      if (klass && r.effectiveKlass !== klass) return false;
      if (quick === "noprice" && r.price) return false;
      if (quick === "stale" && !r.price?.stale) return false;
      if (quick === "unusable" && r.engineUsable) return false;
      if (quick === "limits" && !r.limits) return false;
      if (quick === "custom" && !r.custom) return false;
      return true;
    });
  }, [all, q, klass, quick]);

  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!rows) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const byKlass = new Map<string, number>();
  all.forEach((r) => byKlass.set(r.effectiveKlass, (byKlass.get(r.effectiveKlass) ?? 0) + 1));
  const counts = {
    total: all.length,
    usable: all.filter((r) => r.engineUsable).length,
    noPrice: all.filter((r) => !r.price).length,
    stale: all.filter((r) => r.price?.stale).length,
    limited: all.filter((r) => r.limits).length,
  };
  const lastPage = Math.max(1, Math.ceil(list.length / pageSize));
  const cur = Math.min(page, lastPage);
  const pageRows = list.slice((cur - 1) * pageSize, cur * pageSize);
  const filtersOn = !!(q || klass || quick);
  const reset = () => {
    setQ("");
    setKlass("");
    setQuick("");
    setPage(1);
  };
  const toggleQuick = (k: Quick) => {
    setQuick(quick === k ? "" : k);
    setPage(1);
  };
  const open = (code: string | null) => router.push(code ? `${LIST_HREF}/${encodeURIComponent(code)}` : `${LIST_HREF}/new`);

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="খাদ্য উপাদান ব্যবস্থাপনা"
        description="প্রতিটি উপাদানের পুষ্টিমান, সর্বোচ্চ/ন্যূনতম সীমা, শ্রেণি, চালু/বন্ধ ও দাম ঠিক করুন; নতুন উপাদান যোগ করুন। রেশন ইঞ্জিন এই সীমা কখনো ছাড়ায় না। সম্পাদনা আলাদা পেজে খোলে এবং প্রতিটি পরিবর্তন কারণসহ লগে থাকে।"
        actions={
          <AdminActionButton onClick={() => open(null)}>
            <Plus className="mr-1 inline size-4" aria-hidden />
            নতুন উপাদান
          </AdminActionButton>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard title="মোট উপাদান" titleEn="Ingredients" value={bnNumber(counts.total)} description={`${bnNumber(byKlass.size)}টি শ্রেণিতে`} icon={Wheat} tone="orange" />
        <AdminStatCard title="ইঞ্জিনে ব্যবহারযোগ্য" titleEn="Engine-ready" value={bnNumber(counts.usable)} description={`${bnNumber(counts.total - counts.usable)}টি বাদ (অযাচাইকৃত/বন্ধ)`} icon={Layers} tone="green" />
        <AdminStatCard title="দাম নেই" titleEn="No price" value={bnNumber(counts.noPrice)} description={`${bnNumber(counts.stale)}টির দাম পুরোনো`} icon={CircleDollarSign} tone="yellow" />
        <AdminStatCard title="সীমা নির্ধারিত" titleEn="With limits" value={bnNumber(counts.limited)} description="ইঞ্জিন এর বেশি/কম দেবে না" icon={AlertTriangle} tone="purple" />
      </div>

      <AdminFormSection title="উপাদান তালিকা" description="শ্রেণি অনুযায়ী ভাগ করে দেখুন। সম্পাদনার জন্য নামে বা পেন্সিল আইকনে ক্লিক করুন।">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={chip(klass === "")} onClick={() => { setKlass(""); setPage(1); }}>
              সব ({bnNumber(all.length)})
            </button>
            {KLASS_ORDER.filter((k) => byKlass.has(k)).map((k) => (
              <button key={k} type="button" className={chip(klass === k)} onClick={() => { setKlass(klass === k ? "" : k); setPage(1); }}>
                {KLASS_BN[k]} ({bnNumber(byKlass.get(k) ?? 0)})
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[16rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--pd-admin-muted)]" aria-hidden />
              <input className={`${input} pl-9`} placeholder="নাম বা কোড দিয়ে খুঁজুন…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            </div>
            <button type="button" className={chip(quick === "noprice")} onClick={() => toggleQuick("noprice")}>দাম নেই</button>
            <button type="button" className={chip(quick === "stale")} onClick={() => toggleQuick("stale")}>দাম পুরোনো</button>
            <button type="button" className={chip(quick === "unusable")} onClick={() => toggleQuick("unusable")}>ইঞ্জিনে বাদ</button>
            <button type="button" className={chip(quick === "limits")} onClick={() => toggleQuick("limits")}>সীমা আছে</button>
            <button type="button" className={chip(quick === "custom")} onClick={() => toggleQuick("custom")}>নতুন যোগ করা</button>
            {filtersOn ? <button type="button" className="text-xs text-[#ff6c2f] underline" onClick={reset}>ফিল্টার মুছুন</button> : null}
            <span className="ml-auto text-xs text-[var(--pd-admin-muted)]">{bnNumber(list.length)}টি পাওয়া গেছে</span>
          </div>

          {list.length === 0 ? (
            <AdminEmptyState title="কোনো উপাদান পাওয়া যায়নি" description="ফিল্টার বদলান বা “নতুন উপাদান” দিয়ে যোগ করুন।" icon={Wheat} action={filtersOn ? <AdminActionButton variant="secondary" onClick={reset}>ফিল্টার মুছুন</AdminActionButton> : undefined} />
          ) : (
            <AdminTable
              headers={["উপাদান", "শ্রেণি", "DM %", "CP %", "TDN %", "ME", "সীমা", "দাম ৳/কেজি", "অবস্থা", "অ্যাকশন"]}
              rows={pageRows.map((r) => [
                <button key="n" type="button" className="text-left" onClick={() => open(r.code)}>
                  <div className="font-semibold hover:text-[#ff6c2f]">
                    {r.nameBn}
                    {r.custom ? <AdminBadge variant="info" className="ml-2">নতুন</AdminBadge> : null}
                  </div>
                  <div className="text-xs text-[var(--pd-admin-muted)]">{r.code}</div>
                </button>,
                <AdminBadge key="k" variant="neutral">{KLASS_BN[r.effectiveKlass] ?? r.effectiveKlass}</AdminBadge>,
                show(r.composition.dmPercent),
                show(r.composition.cpPercent),
                show(r.composition.tdnPercent),
                show(r.composition.meValueMjPerKg),
                <div key="l" className="max-w-[14rem] space-y-0.5 text-xs">
                  {limitSummary(r.limits).length === 0 ? <span className="text-[var(--pd-admin-muted)]">—</span> : limitSummary(r.limits).map((s) => <div key={s}>{s}</div>)}
                </div>,
                r.price ? (
                  <span key="p" className={r.price.stale ? "font-medium text-amber-700" : "font-medium"}>
                    {r.price.priceBdtPerKg}
                    {r.price.stale ? " (পুরোনো)" : ""}
                  </span>
                ) : (
                  <AdminBadge key="p" variant="danger">নেই</AdminBadge>
                ),
                <div key="s" className="space-y-1">
                  {r.status === "DISABLED" ? <AdminBadge variant="danger">বন্ধ</AdminBadge> : r.engineUsable ? <AdminBadge variant="success">চালু</AdminBadge> : <AdminBadge variant="warning">ইঞ্জিনে বাদ</AdminBadge>}
                  {r.overridden && !r.custom ? <div><AdminBadge variant="info">ওভাররাইড</AdminBadge></div> : null}
                </div>,
                <AdminRowActions key="a">
                  <AdminIconButton icon={Eye} label="বিস্তারিত" tone="info" onClick={() => open(r.code)} />
                  <AdminIconButton icon={Pencil} label="সম্পাদনা" tone="primary" onClick={() => open(r.code)} />
                </AdminRowActions>,
              ])}
            />
          )}
          {list.length > 0 ? <AdminPagination page={cur} pageSize={pageSize} total={list.length} onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} /> : null}
        </div>
      </AdminFormSection>
    </div>
  );
}

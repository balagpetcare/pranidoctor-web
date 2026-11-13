"use client";

import Link from "next/link";
import { useMemo } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";

import { StatusBadge, speciesName, useApi, type DewormCatalog, type DewormRule } from "./api";

export function DewormingOverview() {
  const cat = useApi<DewormCatalog>("/catalog");
  const rules = useApi<{ rules: DewormRule[] }>("/rules");

  // Which groups have an ACTIVE rule, per species → shows what is still missing.
  const coverage = useMemo(() => {
    if (!cat.data || !rules.data) return [];
    const active = new Set<string>();
    const draftOnly = new Set<string>();
    for (const r of rules.data.rules) {
      for (const v of r.versions) {
        if (v.status === "ACTIVE") v.groupCodes.forEach((c) => active.add(c));
        else if (v.status !== "SUPERSEDED" && v.status !== "WITHDRAWN") v.groupCodes.forEach((c) => draftOnly.add(c));
      }
    }
    const bySpecies = new Map<string, { code: string; nameBn: string; state: "ACTIVE" | "PENDING" | "NONE" }[]>();
    for (const g of cat.data.groups) {
      if (g.status === "ARCHIVED") continue;
      const list = bySpecies.get(g.speciesCode) ?? [];
      list.push({ code: g.code, nameBn: g.nameBn, state: active.has(g.code) ? "ACTIVE" : draftOnly.has(g.code) ? "PENDING" : "NONE" });
      bySpecies.set(g.speciesCode, list);
    }
    return [...bySpecies.entries()];
  }, [cat.data, rules.data]);

  if (cat.error || rules.error) return <AdminErrorState message={(cat.error ?? rules.error) as string} onRetry={() => { void cat.reload(); void rules.reload(); }} />;
  if (!cat.data || !rules.data) return <AdminLoadingState />;

  const counts = cat.data.versionCountsByStatus;
  const stat = (status: string, label: string) => (
    <div className="rounded-lg border border-[var(--pd-admin-border)] p-3">
      <div className="text-2xl font-semibold">{counts[status] ?? 0}</div>
      <div className="text-xs text-[var(--pd-admin-muted)]">{label}</div>
    </div>
  );

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="কৃমিনাশক ইঞ্জিন" description="প্রজাতি ও বয়সভেদে কৃমিনাশকের সময়সূচি রুল। সব রুল প্রথমে ড্রাফট — ক্লিনিক্যাল রিভিউ ও অনুমোদনের পরই সক্রিয় হয়।" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stat("DRAFT", "ড্রাফট")}
        {stat("IN_REVIEW", "রিভিউতে")}
        {stat("APPROVED", "অনুমোদিত")}
        {stat("ACTIVE", "সক্রিয়")}
        {stat("WITHDRAWN", "বাতিল")}
      </div>

      <AdminFormSection title="প্রজাতি ও গ্রুপভিত্তিক অবস্থা" description="প্রতিটি গ্রুপে সক্রিয় কৃমিনাশক রুল আছে কি না। ‘রিভিউ বাকি’ মানে ড্রাফট/রিভিউ/অনুমোদিত আছে, কিন্তু সক্রিয় নেই।">
        <div className="space-y-3">
          {coverage.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">কোনো গ্রুপ নেই। আগে ভ্যাকসিনেশন ক্যাটালগ সিড করুন।</p> : null}
          {coverage.map(([species, groups]) => (
            <div key={species}>
              <div className="mb-1 text-sm font-semibold">{speciesName(species)}</div>
              <div className="flex flex-wrap gap-2">
                {groups.map((g) => (
                  <span key={g.code} className="inline-flex items-center gap-1 rounded-full border border-[var(--pd-admin-border)] px-3 py-1 text-xs">
                    {g.nameBn}
                    {g.state === "ACTIVE" ? <StatusBadge status="ACTIVE" /> : g.state === "PENDING" ? <span className="text-amber-700">রিভিউ বাকি</span> : <span className="text-[var(--pd-admin-muted)]">রুল নেই</span>}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </AdminFormSection>

      <div className="flex flex-wrap gap-3 text-sm">
        <Link className="underline" href="/admin/deworming/catalog">টার্গেট ও গ্রুপ →</Link>
        <Link className="underline" href="/admin/deworming/rules">সময়সূচি রুল →</Link>
      </div>
    </div>
  );
}

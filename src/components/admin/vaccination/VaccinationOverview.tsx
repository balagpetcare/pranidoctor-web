"use client";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { useApi, type Catalog, type CoAdmin, type Product, type Rule, type RuleStatus } from "./shared";

const RANK: RuleStatus[] = ["ACTIVE", "APPROVED", "IN_REVIEW", "DRAFT"];

function bestStatus(rules: Rule[], diseaseCode: string, groupCode: string): RuleStatus | null {
  let best: RuleStatus | null = null;
  for (const r of rules) {
    if (r.disease.code !== diseaseCode) continue;
    for (const v of r.versions) {
      if (!v.groupCodes.includes(groupCode) || !RANK.includes(v.status)) continue;
      if (best === null || RANK.indexOf(v.status) < RANK.indexOf(best)) best = v.status;
    }
  }
  return best;
}

export function VaccinationOverview() {
  const cat = useApi<Catalog>("/catalog");
  const rules = useApi<{ rules: Rule[] }>("/rules");
  const prods = useApi<{ products: Product[] }>("/products");
  const coadmin = useApi<{ rules: CoAdmin[] }>("/co-admin");

  const error = cat.error ?? rules.error ?? prods.error ?? coadmin.error;
  if (error) return <AdminErrorState message={error} onRetry={() => { void cat.reload(); void rules.reload(); void prods.reload(); void coadmin.reload(); }} />;
  if (!cat.data || !rules.data || !prods.data || !coadmin.data) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const { groups } = cat.data;
  const ruleList = rules.data.rules;
  const products = prods.data.products;
  const pairs = coadmin.data.rules;

  const rows = groups.map((g) => {
    const linked = g.diseases.filter((l) => l.status !== "ARCHIVED").map((l) => l.disease.code);
    const status = linked.map((d) => bestStatus(ruleList, d, g.code));
    const active = status.filter((s) => s === "ACTIVE").length;
    const inProgress = status.filter((s) => s === "APPROVED" || s === "IN_REVIEW" || s === "DRAFT").length;
    const verified = products.filter((p) => p.verification === "VERIFIED" && p.isActive && p.groupCodes.includes(g.code)).length;
    const pct = linked.length === 0 ? 0 : Math.round((active / linked.length) * 100);
    return { g, total: linked.length, active, inProgress, missing: linked.length - active - inProgress, verified, pct };
  });

  const published = groups.filter((g) => g.status === "PUBLISHED").length;
  const activeRules = ruleList.flatMap((r) => r.versions).filter((v) => v.status === "ACTIVE").length;
  const verifiedProducts = products.filter((p) => p.verification === "VERIFIED" && p.isActive).length;
  const publishedPairs = pairs.filter((p) => p.status === "PUBLISHED").length;
  const overall = rows.reduce((a, r) => a + r.total, 0);
  const overallActive = rows.reduce((a, r) => a + r.active, 0);

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="ভ্যাকসিনেশন ইঞ্জিন"
        description="কোন প্রাণীর গ্রুপের জন্য কতটুকু সময়সূচি তৈরি ও সক্রিয় হয়েছে তার অবস্থা। সক্রিয় রুল না থাকলে অ্যাপে সেই গ্রুপের জন্য কোনো টিকার সুপারিশ আসে না।"
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["প্রকাশিত গ্রুপ", `${published}/${groups.length}`],
          ["সক্রিয় রুল (ভার্সন)", String(activeRules)],
          ["যাচাইকৃত প্রোডাক্ট", `${verifiedProducts}/${products.length}`],
          ["প্রকাশিত co-admin নিয়ম", `${publishedPairs}/${pairs.length}`],
          ["সামগ্রিক কভারেজ", overall === 0 ? "—" : `${Math.round((overallActive / overall) * 100)}%`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
            <div className="text-xs text-[var(--pd-admin-muted)]">{k}</div>
            <div className="mt-1 text-2xl font-semibold">{v}</div>
          </div>
        ))}
      </div>

      <AdminFormSection title="গ্রুপ-ভিত্তিক অগ্রগতি" description="কভারেজ = গ্রুপের সংযুক্ত রোগগুলোর মধ্যে যেগুলোর রুল সক্রিয়। বাকিগুলো ড্রাফট/রিভিউতে বা এখনো তৈরি হয়নি।">
        <AdminTable
          headers={["গ্রুপ", "অবস্থা", "সংযুক্ত রোগ", "সক্রিয় রুল", "চলমান", "বাকি", "যাচাইকৃত প্রোডাক্ট", "কভারেজ"]}
          rows={rows.map((r) => [
            <div key="g"><div className="font-medium">{r.g.nameBn}</div><div className="text-xs text-[var(--pd-admin-muted)]">{r.g.code}</div></div>,
            <AdminBadge key="s" variant={r.g.status === "PUBLISHED" ? "success" : "neutral"}>{r.g.status === "PUBLISHED" ? "প্রকাশিত" : r.g.status === "DRAFT" ? "ড্রাফট" : "আর্কাইভ"}</AdminBadge>,
            r.total,
            r.active,
            r.inProgress,
            r.missing,
            r.verified,
            <div key="p" className="min-w-[120px]">
              <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-800"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${r.pct}%` }} /></div>
              <div className="mt-1 text-xs">{r.pct}%</div>
            </div>,
          ])}
        />
      </AdminFormSection>

      <AdminFormSection title="চালু করার ধাপ">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>“গ্রুপ ও রোগ” — রোগের তালিকা রিভিউ করে প্রকাশ করুন।</li>
          <li>“সময়সূচি রুল” — ক্লিনিক্যাল টিমের রুল যোগ/ইমপোর্ট করুন; রিভিউ → অনুমোদন → সক্রিয় করুন।</li>
          <li>“প্রোডাক্ট ও স্পন্সর” — ব্র্যান্ড যোগ করে যাচাই করুন। স্পন্সরশিপ শুধু এখানে (অ্যাপে কখনো দেখা যায় না)।</li>
          <li>“একসাথে দেওয়ার নিয়ম” — কোন টিকা একই ভিজিটে দেওয়া যায় তা প্রকাশ করুন; না থাকলে আলাদা ভিজিট ধরা হয়।</li>
        </ol>
      </AdminFormSection>
    </div>
  );
}

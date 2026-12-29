"use client";

import { CalendarPlus, Eye, HeartPulse, LogOut, PawPrint, Pencil, Plus, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { statusVariant } from "@/components/admin/customers/customer-api";
import { errorText, CustomerAvatar, useCustomerFormat } from "@/components/admin/customers/customer-ui";
import { LoadingRows } from "@/components/admin/customers/CustomerRecords";
import { CursorPager, DEFAULT_PAGE_SIZE, SearchBox } from "@/components/admin/customers/DirectoryControls";
import { adminGet } from "@/components/admin/portal/api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { ageText, animalName, labelOf, SEXES, STAGES, STATUSES, type AnimalCatalog, type AnimalPage, type AnimalStats } from "./animal-api";

const FILTERS = ["q", "species", "breed", "status", "stage", "sex", "owner", "from", "to"] as const;
type Filter = (typeof FILTERS)[number];

/**
 * Every registered animal. Filters and cursor live in the address, so a list can be bookmarked and the back button
 * returns to the same page. Pages move by cursor, never by number: the list has to stay fast at tens of millions.
 */
export function AnimalDirectory() {
  const { pick, n } = useAdminI18n();
  const f = useCustomerFormat();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const query = params.toString();
  const get = (key: string) => params.get(key) ?? "";

  const [result, setResult] = useState<{ query: string; page?: AnimalPage; error?: string } | null>(null);
  const [stats, setStats] = useState<AnimalStats | null>(null);
  const [catalog, setCatalog] = useState<AnimalCatalog>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    adminGet<AnimalPage>(`animals${query ? `?${query}` : ""}`)
      .then((page) => live && setResult({ query, page }))
      .catch((e: unknown) => live && setResult({ query, error: errorText(e) }));
    return () => {
      live = false;
    };
  }, [query, attempt]);
  useEffect(() => {
    let live = true;
    // The list works without its head counts and breed names, so a failure here stays quiet.
    adminGet<AnimalStats>("animals/stats").then((s) => live && setStats(s)).catch(() => undefined);
    adminGet<AnimalCatalog>("animals/catalog").then((c) => live && setCatalog(c)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  /** Any new filter starts again from the first page; another species drops the breed. */
  const go = (change: Record<string, string>) => {
    const next = new URLSearchParams(query);
    if (!("after" in change) && !("before" in change)) for (const k of ["after", "before", "page"]) next.delete(k);
    if ("species" in change) next.delete("breed");
    for (const [k, v] of Object.entries(change)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const text = next.toString();
    router.push(text ? `${pathname}?${text}` : pathname, { scroll: false });
  };

  const loading = result?.query !== query;
  const page = result?.page;
  const error = loading ? undefined : result?.error;
  const filtered = FILTERS.some((k) => get(k));
  const pageNo = Math.max(1, Number(get("page")) || 1);
  const count = (v?: number) => (v === undefined ? "…" : n(v));
  const species = catalog.find((s) => s.code === get("species"));
  const owner = get("owner") ? page?.rows[0]?.owner : undefined;

  const select = (key: Filter, label: string, any: string, options: { value: string; text: string }[], disabled = false) => (
    <label className={adminLabelClass("space-y-1.5")}>
      <span className="block">{label}</span>
      <select className={adminInputClass()} value={get(key)} disabled={disabled} onChange={(e) => go({ [key]: e.target.value })}>
        <option value="">{any}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.text}</option>)}
      </select>
    </label>
  );
  const codes = (list: readonly string[]) => list.map((value) => ({ value, text: f.code(value) }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={pick("প্রাণীর প্রোফাইল", "Animal profiles")}
        description={pick("খামারি ও পোষা প্রাণীর মালিকদের নিবন্ধিত সব প্রাণী।", "Every animal registered by farmers and pet owners.")}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        <AdminStatCard title={pick("মোট প্রাণী", "All animals")} value={count(stats?.total)} icon={PawPrint} tone="blue" />
        <AdminStatCard title={pick("অসুস্থ, আলাদা রাখা", "Sick, isolated")} value={count(stats?.sick)} icon={HeartPulse} tone="red" />
        <AdminStatCard title={pick("বিক্রি, মৃত বা হস্তান্তর", "Sold, died or given away")} value={count(stats?.left)} icon={LogOut} tone="purple" />
        <AdminStatCard title={pick("আজ নিবন্ধিত", "Registered today")} value={count(stats?.addedToday)} icon={Plus} tone="orange" />
        <AdminStatCard title={pick("৭ দিনে নিবন্ধিত", "Registered in 7 days")} value={count(stats?.added7Days)} icon={CalendarPlus} tone="green" />
      </div>

      <AdminCard flush>
        <div className="space-y-4 border-b border-[var(--pd-admin-border)] px-5 py-4">
          <div role="group" aria-label={pick("প্রজাতি", "Species")} className="flex flex-wrap gap-1.5">
            {[{ code: "", label: pick("সব", "All"), total: stats?.total }, ...(stats?.bySpecies ?? []).filter((s) => s.count > 0 || s.code === get("species")).map((s) => ({ code: s.code, label: labelOf(s, pick), total: s.count as number | undefined }))].map((s) => {
              const active = get("species") === s.code;
              return (
                <button
                  key={s.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => go({ species: s.code })}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6c2f]",
                    active ? "bg-orange-700 text-white" : "text-[var(--pd-admin-muted)] hover:bg-[var(--pd-admin-app-bg)] hover:text-[var(--pd-admin-app-fg)]",
                  )}
                >
                  {s.label}
                  {s.total === undefined ? null : <span className={cn("rounded-md px-1.5 text-xs tabular-nums", active ? "bg-white/25" : "bg-[var(--pd-admin-app-bg)]")}>{n(s.total)}</span>}
                </button>
              );
            })}
          </div>

          <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="sm:col-span-2">
              <SearchBox key={get("q")} applied={get("q")} placeholder={pick("প্রাণীর নাম, ট্যাগ, মালিকের নাম বা ফোন", "Animal name, tag, owner's name or phone")} onApply={(q) => go({ q })} />
            </div>
            {select("breed", pick("জাত", "Breed"), species ? pick("সব জাত", "Any breed") : pick("আগে প্রজাতি বাছুন", "Choose a species first"), (species?.breeds ?? []).map((b) => ({ value: b.code, text: labelOf(b, pick) })), !species)}
            {select("stage", pick("শ্রেণি", "Stage"), pick("সব শ্রেণি", "Any stage"), codes(STAGES))}
            {select("status", pick("অবস্থা", "Status"), pick("সব অবস্থা", "Any status"), codes(STATUSES))}
            {select("sex", pick("লিঙ্গ", "Sex"), pick("সব", "Any"), codes(SEXES))}
            <label className={adminLabelClass("space-y-1.5")}>
              <span className="block">{pick("নিবন্ধন, থেকে", "Registered from")}</span>
              <input type="date" className={adminInputClass()} value={get("from")} max={get("to") || undefined} onChange={(e) => go({ from: e.target.value })} />
            </label>
            <label className={adminLabelClass("space-y-1.5")}>
              <span className="block">{pick("নিবন্ধন, পর্যন্ত", "Registered until")}</span>
              <input type="date" className={adminInputClass()} value={get("to")} min={get("from") || undefined} onChange={(e) => go({ to: e.target.value })} />
            </label>
          </div>
          {filtered ? (
            <div className="flex flex-wrap items-center gap-3">
              <AdminActionButton type="button" variant="secondary" onClick={() => go(Object.fromEntries(FILTERS.map((k) => [k, ""])))}>
                <X className="size-4" aria-hidden />
                {pick("সব ফিল্টার মুছুন", "Clear all filters")}
              </AdminActionButton>
              {get("owner") ? <p className="text-sm text-[var(--pd-admin-app-fg)]">{owner?.name ? pick(`শুধু ${owner.name}-এর প্রাণী`, `Only ${owner.name}'s animals`) : pick("শুধু একজন মালিকের প্রাণী", "One owner's animals only")}</p> : null}
            </div>
          ) : null}
        </div>

        {error ? (
          <div className="space-y-3 p-5">
            <p role="alert" className="text-sm text-[var(--pd-admin-app-fg)]">{error}</p>
            <AdminErrorState message={error} onRetry={() => setAttempt((a) => a + 1)} />
          </div>
        ) : !page ? (
          <LoadingRows />
        ) : (
          <div aria-busy={loading} className={cn(loading && "opacity-50")}>
            {page.capped ? (
              <p className="border-b border-[var(--pd-admin-border)] bg-amber-50 px-5 py-2.5 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                {pick(`মিল অনেক বেশি, ${n(page.rows.length)}টি দেখানো হচ্ছে। পুরো ট্যাগ বা মালিকের ফোন লিখলে সঠিক প্রাণীটি পাবেন।`, `Too many matches: showing ${n(page.rows.length)}. Type the full tag or the owner's phone to find the right animal.`)}
              </p>
            ) : null}
            {page.rows.length === 0 ? (
              <p className="px-6 py-14 text-center text-sm text-[var(--pd-admin-muted)]">
                {filtered ? pick("এই খোঁজে কোনো প্রাণী পাওয়া যায়নি। বানান বা ফিল্টার বদলে দেখুন।", "No animal matches. Try another spelling or fewer filters.") : pick("এখনো কোনো প্রাণী নিবন্ধিত হয়নি", "No animals registered yet")}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="pd-larkon-table-native min-w-full text-left text-sm">
                  <thead className="bg-[var(--pd-admin-app-bg)]">
                    <tr>
                      {[pick("প্রাণী", "Animal"), pick("প্রজাতি ও জাত", "Species and breed"), pick("লিঙ্গ ও বয়স", "Sex and age"), pick("শ্রেণি", "Stage"), pick("শেষ ওজন", "Last weight"), pick("মালিক ও খামার", "Owner and farm"), pick("নিবন্ধন", "Registered"), pick("অবস্থা", "Status")].map((h) => (
                        <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 text-[0.8125rem] font-semibold text-[var(--pd-admin-app-fg)]">{h}</th>
                      ))}
                      <th scope="col"><span className="sr-only">{pick("কাজ", "Actions")}</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--pd-admin-border)]">
                    {page.rows.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-3">
                          <span className="flex min-w-[12rem] items-center gap-3">
                            <CustomerAvatar name={animalName(a, pick)} src={a.photoUrl} square />
                            <span className="min-w-0">
                              <Link href={`/admin/animals/${a.id}`} className="font-medium text-[var(--pd-admin-app-fg)] hover:text-[#c2410c] dark:hover:text-[#ff6c2f]">{animalName(a, pick)}</Link>
                              <span className="block text-xs text-[var(--pd-admin-muted)]">{a.tag ? `${pick("ট্যাগ", "Tag")} ${a.tag}` : pick("ট্যাগ নেই", "No tag")}</span>
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {labelOf(a.species, pick)}
                          <span className="block text-xs text-[var(--pd-admin-muted)]">{a.breed ? labelOf(a.breed, pick) : (a.breedNote ?? pick("জাত দেওয়া হয়নি", "No breed given"))}</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {f.code(a.sex)}
                          <span className="block text-xs text-[var(--pd-admin-muted)]">{ageText(a.bornAt, a.bornApprox, pick, n)}</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">{a.stage ? f.code(a.stage) : "—"}</td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                          {a.weightKg ? `${n(Number(a.weightKg))} ${pick("কেজি", "kg")}` : "—"}
                          {a.weighedAt ? <span className="block text-xs text-[var(--pd-admin-muted)]">{f.date(a.weighedAt)}</span> : null}
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/admin/customers/${a.owner.userId}`} className="text-[var(--pd-admin-app-fg)] hover:text-[#c2410c] dark:hover:text-[#ff6c2f]">{a.owner.name || a.owner.phone || pick("নাম দেওয়া হয়নি", "No name given")}</Link>
                          <span className="block text-xs text-[var(--pd-admin-muted)]">{a.farm ?? pick("খামারে যোগ করা হয়নি", "Not in a farm")}</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">{f.date(a.createdAt)}</td>
                        <td className="px-4 py-3"><AdminBadge variant={statusVariant(a.status)}>{f.code(a.status)}</AdminBadge></td>
                        <td className="px-4 py-3">
                          <AdminRowActions>
                            <AdminIconButton icon={Eye} label={pick("বিস্তারিত", "Details")} tone="primary" href={`/admin/animals/${a.id}`} />
                            <AdminIconButton icon={Pencil} label={pick("সম্পাদনা", "Edit")} tone="info" href={`/admin/animals/${a.id}/edit`} />
                          </AdminRowActions>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <CursorPager page={page} loading={loading} pageNo={pageNo} limit={get("limit") || DEFAULT_PAGE_SIZE} onGo={go} />
          </div>
        )}
      </AdminCard>
    </div>
  );
}

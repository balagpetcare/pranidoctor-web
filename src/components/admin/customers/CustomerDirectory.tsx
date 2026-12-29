"use client";

import { Ban, CalendarPlus, Eye, Pencil, UserCheck, UserPlus, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { adminGet } from "@/components/admin/portal/api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { ACCOUNT_KIND, ACCOUNT_STATUS, type AccountKind, type AccountStatus, type CustomerPage, type CustomerStats } from "./customer-api";
import { LoadingRows } from "./CustomerRecords";
import { CursorPager, DEFAULT_PAGE_SIZE, SearchBox } from "./DirectoryControls";
import { errorText, CustomerAvatar, KindBadges, StatusBadge, useCustomerFormat } from "./customer-ui";

const KINDS = Object.keys(ACCOUNT_KIND) as AccountKind[];
const STATUSES = Object.keys(ACCOUNT_STATUS) as AccountStatus[];
const FILTERS = ["q", "role", "status", "from", "to"] as const;

/**
 * Every farmer and provider account. The filters and the cursor live in the address, so a list can be bookmarked and
 * the browser's back button returns to the same page after opening a person.
 *
 * Pages move by cursor (next / previous), never by number: on a list of ten million people "page 200,000" would make
 * the database walk past every earlier row.
 */
export function CustomerDirectory() {
  const { pick, n } = useAdminI18n();
  const f = useCustomerFormat();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const query = params.toString();
  const get = (key: string) => params.get(key) ?? "";

  const [result, setResult] = useState<{ query: string; page?: CustomerPage; error?: string } | null>(null);
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    adminGet<CustomerPage>(`customers${query ? `?${query}` : ""}`)
      .then((page) => live && setResult({ query, page }))
      .catch((e: unknown) => live && setResult({ query, error: errorText(e) }));
    return () => {
      live = false;
    };
  }, [query, attempt]);
  useEffect(() => {
    let live = true;
    // The list works without its head counts, so a failure here stays quiet.
    adminGet<CustomerStats>("customers/stats").then((s) => live && setStats(s)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  /** Any new filter starts again from the first page. */
  const go = (change: Record<string, string>) => {
    const next = new URLSearchParams(query);
    if (!("after" in change) && !("before" in change)) for (const k of ["after", "before", "page"]) next.delete(k);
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
  const limit = get("limit") || DEFAULT_PAGE_SIZE;
  const count = (v?: number) => (v === undefined ? "…" : n(v));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={pick("ইউজার ও কাস্টমার", "Users and customers")}
        description={pick("খামারি, ডাক্তার, এআই টেকনিশিয়ান, স্বাস্থ্যকর্মী ও প্রতিষ্ঠানের সব অ্যাকাউন্ট।", "Every farmer, doctor, AI technician, health worker and organisation account.")}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        <AdminStatCard title={pick("মোট অ্যাকাউন্ট", "All accounts")} value={count(stats?.total)} icon={Users} tone="blue" />
        <AdminStatCard title={pick("সক্রিয়", "Active")} value={count(stats?.active)} icon={UserCheck} tone="green" />
        <AdminStatCard title={pick("স্থগিত বা লক", "Suspended or locked")} value={count(stats?.suspended)} icon={Ban} tone="red" />
        <AdminStatCard title={pick("আজ যোগ দিয়েছেন", "Joined today")} value={count(stats?.joinedToday)} icon={UserPlus} tone="orange" />
        <AdminStatCard title={pick("৭ দিনে যোগ দিয়েছেন", "Joined in 7 days")} value={count(stats?.joined7Days)} icon={CalendarPlus} tone="purple" />
      </div>

      <AdminCard flush>
        <div className="space-y-4 border-b border-[var(--pd-admin-border)] px-5 py-4">
          <div role="group" aria-label={pick("অ্যাকাউন্টের ধরন", "Account type")} className="flex flex-wrap gap-1.5">
            {(["", ...KINDS] as const).map((k) => {
              const active = get("role") === k;
              const total = k ? stats?.byRole[k] : stats?.total;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={active}
                  onClick={() => go({ role: k })}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6c2f]",
                    active ? "bg-orange-700 text-white" : "text-[var(--pd-admin-muted)] hover:bg-[var(--pd-admin-app-bg)] hover:text-[var(--pd-admin-app-fg)]",
                  )}
                >
                  {k ? pick(ACCOUNT_KIND[k][0], ACCOUNT_KIND[k][1]) : pick("সব", "All")}
                  {total === undefined ? null : <span className={cn("rounded-md px-1.5 text-xs tabular-nums", active ? "bg-white/25" : "bg-[var(--pd-admin-app-bg)]")}>{n(total)}</span>}
                </button>
              );
            })}
          </div>

          <div className="grid items-end gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <SearchBox key={get("q")} applied={get("q")} placeholder={pick("নাম, ফোন, ইমেইল বা আইডি", "Name, phone, email or ID")} onApply={(q) => go({ q })} />
            <label className={adminLabelClass("space-y-1.5")}>
              <span className="block">{pick("অবস্থা", "Status")}</span>
              <select className={adminInputClass()} value={get("status")} onChange={(e) => go({ status: e.target.value })}>
                <option value="">{pick("সব অবস্থা", "Any status")}</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{pick(ACCOUNT_STATUS[s].label[0], ACCOUNT_STATUS[s].label[1])}</option>
                ))}
              </select>
            </label>
            <label className={adminLabelClass("space-y-1.5")}>
              <span className="block">{pick("যোগদান, থেকে", "Joined from")}</span>
              <input type="date" className={adminInputClass()} value={get("from")} max={get("to") || undefined} onChange={(e) => go({ from: e.target.value })} />
            </label>
            <label className={adminLabelClass("space-y-1.5")}>
              <span className="block">{pick("যোগদান, পর্যন্ত", "Joined until")}</span>
              <input type="date" className={adminInputClass()} value={get("to")} min={get("from") || undefined} onChange={(e) => go({ to: e.target.value })} />
            </label>
            <AdminActionButton type="button" variant="secondary" disabled={!filtered} onClick={() => go(Object.fromEntries(FILTERS.map((k) => [k, ""])))}>
              <X className="size-4" aria-hidden />
              {pick("মুছুন", "Clear")}
            </AdminActionButton>
          </div>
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
                {pick(`মিল অনেক বেশি, প্রথম ${n(page.rows.length)} জন দেখানো হচ্ছে। পুরো নাম, ফোন বা ইমেইল লিখলে সঠিক জনকে পাবেন।`, `Too many matches: showing ${n(page.rows.length)}. Type the full name, phone or email to find the right person.`)}
              </p>
            ) : null}
            {page.rows.length === 0 ? (
              <p className="px-6 py-14 text-center text-sm text-[var(--pd-admin-muted)]">
                {filtered ? pick("এই খোঁজে কাউকে পাওয়া যায়নি। বানান বা ফিল্টার বদলে দেখুন।", "Nobody matches. Try another spelling or fewer filters.") : pick("এখনো কোনো অ্যাকাউন্ট নেই", "No accounts yet")}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="pd-larkon-table-native min-w-full text-left text-sm">
                  <thead className="bg-[var(--pd-admin-app-bg)]">
                    <tr>
                      {[pick("ব্যবহারকারী", "User"), pick("অ্যাকাউন্ট", "Accounts"), pick("এলাকা", "Area"), pick("খামার / পশু / সেবা", "Farms / animals / services"), pick("ওয়ালেট", "Wallet"), pick("শেষ ব্যবহার", "Last seen"), pick("যোগদান", "Joined"), pick("অবস্থা", "Status")].map((h) => (
                        <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 text-[0.8125rem] font-semibold text-[var(--pd-admin-app-fg)]">{h}</th>
                      ))}
                      <th scope="col"><span className="sr-only">{pick("কাজ", "Actions")}</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--pd-admin-border)]">
                    {page.rows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3">
                          <span className="flex min-w-[14rem] items-center gap-3">
                            <CustomerAvatar name={r.name} src={r.photoUrl} />
                            <span className="min-w-0">
                              <Link href={`/admin/customers/${r.id}`} className="font-medium text-[var(--pd-admin-app-fg)] hover:text-[#c2410c] dark:hover:text-[#ff6c2f]">
                                {r.name || pick("নাম দেওয়া হয়নি", "No name given")}
                              </Link>
                              <span className="block text-xs text-[var(--pd-admin-muted)]">{r.phone || pick("ফোন নেই", "No phone")}</span>
                              {r.email ? <span className="block break-all text-xs text-[var(--pd-admin-muted)]">{r.email}</span> : null}
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3"><KindBadges kinds={r.accounts} /></td>
                        <td className="px-4 py-3">{r.place ?? "—"}</td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums">{`${n(r.farmCount)} / ${n(r.animalCount)} / ${n(r.requestCount)}`}</td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums">{f.taka(r.walletBdt)}</td>
                        <td className="whitespace-nowrap px-4 py-3">{f.date(r.lastSeenAt, true)}</td>
                        <td className="whitespace-nowrap px-4 py-3">{f.date(r.createdAt)}</td>
                        <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                        <td className="px-4 py-3">
                          <AdminRowActions>
                            <AdminIconButton icon={Eye} label={pick("বিস্তারিত", "Details")} tone="primary" href={`/admin/customers/${r.id}`} />
                            <AdminIconButton icon={Pencil} label={pick("সম্পাদনা", "Edit")} tone="info" href={`/admin/customers/${r.id}/edit`} />
                          </AdminRowActions>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <CursorPager page={page} loading={loading} pageNo={pageNo} limit={limit} onGo={go} />
          </div>
        )}
      </AdminCard>
    </div>
  );
}

"use client";

import { Building2, Dna, Eye, Package, Pencil, Plus, RefreshCw, TriangleAlert, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { semenBullStockStateLabel, semenBullStockStateVariant } from "@/components/admin/portal/portal-labels";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { ProviderLogo } from "./ProviderLogo";
import { providersApi, type ProviderOverviewRow } from "./providers-api";

/** The master record as the forms and pickers read it (`/api/admin/semen-providers`). */
export type AdminSemenProviderRow = {
  id: string;
  slug: string;
  name: string;
  nameBn: string | null;
  isActive: boolean;
  verificationStatus: string;
  sortOrder: number;
};

type Show = "all" | "in_stock" | "out_of_stock" | "expiring" | "no_portal" | "inactive";
type Sort = "default" | "stock" | "bulls" | "used";

const stockOf = (row: ProviderOverviewRow) => row.central + row.inField;

const SHOW: Record<Show, { bn: string; en: string; test: (row: ProviderOverviewRow) => boolean }> = {
  all: { bn: "সব প্রদানকারী", en: "All providers", test: () => true },
  in_stock: { bn: "স্টক আছে", en: "In stock", test: (row) => stockOf(row) > 0 },
  out_of_stock: { bn: "স্টক নেই", en: "Out of stock", test: (row) => stockOf(row) <= 0 },
  expiring: { bn: "মেয়াদের ঝুঁকি", en: "Expiry risk", test: (row) => row.expiring > 0 },
  no_portal: { bn: "পোর্টাল নেই", en: "No portal account", test: (row) => row.organization === null },
  inactive: { bn: "নিষ্ক্রিয়", en: "Inactive", test: (row) => !row.isActive },
};

const SORT: Record<Sort, { bn: string; en: string; by: ((row: ProviderOverviewRow) => number) | null }> = {
  default: { bn: "নির্ধারিত ক্রম", en: "Default order", by: null },
  stock: { bn: "বেশি স্টক আগে", en: "Most stock first", by: stockOf },
  bulls: { bn: "বেশি ষাঁড় আগে", en: "Most bulls first", by: (row) => row.bulls.total },
  used: { bn: "বেশি ব্যবহার আগে", en: "Most used first", by: (row) => row.used30d },
};

/** Every semen provider with what it holds. The figures are the provider detail page's, row by row. */
export function SemenProvidersList() {
  const { lang, pick, n } = useAdminI18n();
  const [rows, setRows] = useState<ProviderOverviewRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [show, setShow] = useState<Show>("all");
  const [sort, setSort] = useState<Sort>("default");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows((await providersApi.overview()).providers);
    } catch (e) {
      setError(adminErrorText(e, lang, pick("প্রদানকারীদের তথ্য লোড করা যায়নি।", "Could not load the providers.")));
    } finally {
      setLoading(false);
    }
  }, [lang, pick]);

  useEffect(() => {
    void load();
  }, [load]);

  const shown = useMemo(() => {
    const text = q.trim().toLowerCase();
    const list = (rows ?? []).filter(
      (row) =>
        SHOW[show].test(row) &&
        (!text || [row.name, row.nameBn ?? "", row.slug].some((value) => value.toLowerCase().includes(text))),
    );
    const by = SORT[sort].by;
    return by ? [...list].sort((a, b) => by(b) - by(a)) : list;
  }, [rows, q, show, sort]);

  const all = rows ?? [];
  const sum = (by: (row: ProviderOverviewRow) => number) => all.reduce((total, row) => total + by(row), 0);
  const nameOf = (row: ProviderOverviewRow) => pick(row.nameBn?.trim() || row.name, row.name);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={pick("সিমেন প্রদানকারী", "Semen providers")}
        description={pick(
          "প্রতিটি কোম্পানির ষাঁড়, সিমেন স্টক, ব্যবহার ও টেকনিশিয়ান এক জায়গায়।",
          "Each company's bulls, semen stock, usage and technicians in one place.",
        )}
        actions={
          <>
            <AdminActionButton variant="secondary" disabled={loading} onClick={() => void load()}>
              <RefreshCw className="size-4" aria-hidden />
              {pick("রিফ্রেশ", "Refresh")}
            </AdminActionButton>
            <AdminActionButton href="/admin/semen-providers/new">
              <Plus className="size-4" aria-hidden />
              {pick("নতুন প্রদানকারী", "New provider")}
            </AdminActionButton>
          </>
        }
      />

      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {!rows && loading ? (
        <AdminLoadingState message={pick("হিসাব লোড হচ্ছে…", "Loading the figures…")} />
      ) : null}

      {rows ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AdminStatCard
              title={pick("প্রদানকারী", "Providers")}
              value={n(all.length)}
              description={pick(
                `${n(sum((row) => (row.organization ? 1 : 0)))}টির পোর্টাল আছে`,
                `${n(sum((row) => (row.organization ? 1 : 0)))} with a portal account`,
              )}
              icon={Building2}
              tone="blue"
            />
            <AdminStatCard
              title={pick("ষাঁড়", "Bulls")}
              value={n(sum((row) => row.bulls.total))}
              description={pick(
                `${n(sum((row) => row.bulls.approved))}টি অনুমোদিত`,
                `${n(sum((row) => row.bulls.approved))} approved`,
              )}
              icon={Dna}
              tone="purple"
            />
            <AdminStatCard
              title={pick("মোট সিমেন স্টক (স্ট্র)", "Semen in stock (straws)")}
              value={n(sum(stockOf))}
              description={pick(
                `কেন্দ্রীয় ${n(sum((row) => row.central))} · মাঠে ${n(sum((row) => row.inField))}`,
                `Central ${n(sum((row) => row.central))} · field ${n(sum((row) => row.inField))}`,
              )}
              icon={Package}
              tone="green"
            />
            <AdminStatCard
              title={pick("মেয়াদের ঝুঁকিতে (স্ট্র)", "At expiry risk (straws)")}
              value={n(sum((row) => row.expiring))}
              description={pick("মেয়াদ শেষ বা ৩০ দিনের মধ্যে শেষ হবে", "Expired, or expiring within 30 days")}
              icon={TriangleAlert}
              tone="yellow"
            />
          </div>

          <AdminCard flush>
            <div className="grid gap-4 border-b border-[var(--pd-admin-border)] px-6 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
              <label>
                <span className={adminLabelClass("mb-1.5")}>{pick("খুঁজুন", "Search")}</span>
                <input
                  type="search"
                  value={q}
                  onChange={(event) => setQ(event.target.value)}
                  className={adminInputClass()}
                  placeholder={pick("কোম্পানির নাম", "Company name")}
                />
              </label>
              <label>
                <span className={adminLabelClass("mb-1.5")}>{pick("দেখান", "Show")}</span>
                <select value={show} onChange={(event) => setShow(event.target.value as Show)} className={adminInputClass()}>
                  {(Object.keys(SHOW) as Show[]).map((key) => (
                    <option key={key} value={key}>
                      {pick(SHOW[key].bn, SHOW[key].en)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={adminLabelClass("mb-1.5")}>{pick("সাজান", "Sort")}</span>
                <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} className={adminInputClass()}>
                  {(Object.keys(SORT) as Sort[]).map((key) => (
                    <option key={key} value={key}>
                      {pick(SORT[key].bn, SORT[key].en)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {shown.length === 0 ? (
              <AdminEmptyState
                className="shadow-none"
                icon={Building2}
                title={
                  all.length === 0
                    ? pick("এখনো কোনো প্রদানকারী নেই", "No providers yet")
                    : pick("কোনো প্রদানকারী মেলেনি", "No provider matches")
                }
                description={
                  all.length === 0
                    ? pick("প্রথম কোম্পানিটি যোগ করুন।", "Add the first company.")
                    : pick("খোঁজার শব্দ বা ফিল্টার বদলে দেখুন।", "Try another search or filter.")
                }
              />
            ) : (
              <AdminTable
                className="rounded-none shadow-none"
                caption={pick("সিমেন প্রদানকারীদের তালিকা", "Semen provider list")}
                headers={[
                  pick("প্রদানকারী", "Provider"),
                  pick("ষাঁড়", "Bulls"),
                  pick("কেন্দ্রীয় স্টক", "Central stock"),
                  pick("মাঠে", "In field"),
                  pick("৩০ দিনে ব্যবহার", "Used in 30 days"),
                  pick("টেমপ্লেট", "Templates"),
                  pick("টেকনিশিয়ান", "Technicians"),
                  pick("অবস্থা", "Status"),
                  pick("কাজ", "Actions"),
                ]}
                rows={shown.map((row) => [
                  <span key="name" className="flex min-w-[13rem] items-center gap-3">
                    <ProviderLogo name={nameOf(row)} fileId={row.logoFileId} />
                    <span className="min-w-0">
                      <Link
                        href={`/admin/semen-providers/${row.id}`}
                        className="font-medium text-[var(--pd-admin-app-fg)] hover:text-[#ff6c2f]"
                      >
                        {nameOf(row)}
                      </Link>
                      <span className="block text-xs text-[var(--pd-admin-muted)]">
                        {row.organization
                          ? pick("পোর্টাল আছে", "Has a portal account")
                          : pick("পোর্টাল নেই", "No portal account")}
                      </span>
                    </span>
                  </span>,
                  <Count key="bulls" value={row.bulls.total} note={pick(`${n(row.bulls.approved)} অনুমোদিত`, `${n(row.bulls.approved)} approved`)} />,
                  <Count key="central" value={row.central} note={pick(`${n(row.batches.total)} ব্যাচ`, `${n(row.batches.total)} batches`)} />,
                  <Count key="field" value={row.inField} />,
                  <Count key="used" value={row.used30d} note={pick(`${n(row.services30d)} সেবা`, `${n(row.services30d)} services`)} />,
                  <Count key="templates" value={row.templates.total} note={pick(`${n(row.templates.live)} চালু`, `${n(row.templates.live)} live`)} />,
                  <Count key="technicians" value={row.activeTechnicians} />,
                  <span key="status" className="flex flex-wrap gap-1">
                    <AdminBadge variant={semenBullStockStateVariant(row.state)}>
                      {semenBullStockStateLabel(row.state, lang)}
                    </AdminBadge>
                    {row.isActive ? null : <AdminBadge>{pick("নিষ্ক্রিয়", "Inactive")}</AdminBadge>}
                    {row.batches.pending > 0 ? (
                      <AdminBadge variant="info">
                        {pick(`${n(row.batches.pending)} ব্যাচ যাচাই বাকি`, `${n(row.batches.pending)} batches to verify`)}
                      </AdminBadge>
                    ) : null}
                    {row.openAlerts > 0 ? (
                      <AdminBadge variant="danger">
                        {pick(`${n(row.openAlerts)} সতর্কতা`, `${n(row.openAlerts)} alerts`)}
                      </AdminBadge>
                    ) : null}
                  </span>,
                  <AdminRowActions key="actions">
                    <AdminIconButton icon={Eye} tone="info" label={pick("বিস্তারিত", "Details")} href={`/admin/semen-providers/${row.id}`} />
                    <AdminIconButton icon={Pencil} tone="primary" label={pick("সম্পাদনা", "Edit")} href={`/admin/semen-providers/${row.id}/edit`} />
                    {row.organization ? (
                      <AdminIconButton icon={Users} label={pick("পোর্টাল নিয়ন্ত্রণ", "Portal control")} href={`/admin/semen-portal/${row.organization.id}`} />
                    ) : null}
                  </AdminRowActions>,
                ])}
              />
            )}
          </AdminCard>
        </>
      ) : null}
    </div>
  );
}

function Count({ value, note }: Readonly<{ value: number; note?: string }>) {
  const { n } = useAdminI18n();
  return (
    <span className="block whitespace-nowrap tabular-nums">
      <span className={value === 0 ? "text-[var(--pd-admin-muted)]" : "font-semibold"}>{n(value)}</span>
      {note ? <span className="block text-xs text-[var(--pd-admin-muted)]">{note}</span> : null}
    </span>
  );
}

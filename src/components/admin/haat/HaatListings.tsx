"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminInputClass } from "@/components/admin-ui/form-styles";
import { HAAT_STATUSES, haatApi } from "@/lib/admin/haat-api";

import { HaatStatusBadge, useHaatLoad, useHaatText } from "./haat-shared";

export function HaatListings() {
  const { pick, money, label, area, date, status: statusText } = useHaatText();
  const first = useSearchParams().get("status") ?? "";
  const [status, setStatus] = useState(first);
  const [categoryId, setCategoryId] = useState("");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);

  const categories = useHaatLoad(haatApi.categories);
  const { data, error, reload } = useHaatLoad(
    useCallback(() => haatApi.listings({ status, categoryId, search, page, pageSize }), [status, categoryId, search, page, pageSize]),
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader title={pick("হাটের বিজ্ঞাপন", "Haat ads")} description={pick("খুঁজুন, দেখুন ও সিদ্ধান্ত দিন", "Find, open and decide")} />
      <AdminCard>
        <form
          className="grid gap-3 md:grid-cols-[1fr_12rem_12rem_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(typed.trim());
          }}
        >
          <input className={adminInputClass()} value={typed} onChange={(e) => setTyped(e.target.value)} aria-label={pick("খুঁজুন", "Search")} placeholder={pick("শিরোনাম, বিক্রেতা বা আইডি", "Title, seller or ID")} />
          <select className={adminInputClass()} value={status} aria-label={pick("অবস্থা", "Status")} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
            <option value="">{pick("সব অবস্থা", "All statuses")}</option>
            {HAAT_STATUSES.map((s) => <option key={s} value={s}>{statusText(s)}</option>)}
          </select>
          <select className={adminInputClass()} value={categoryId} aria-label={pick("বিভাগ", "Category")} onChange={(e) => { setPage(1); setCategoryId(e.target.value); }}>
            <option value="">{pick("সব বিভাগ", "All categories")}</option>
            {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{label(c)}</option>)}
          </select>
          <AdminActionButton type="submit">{pick("খুঁজুন", "Search")}</AdminActionButton>
        </form>
      </AdminCard>
      {error ? <AdminErrorState message={error} onRetry={() => void reload()} /> : null}
      {!data ? (
        error ? null : <AdminLoadingState />
      ) : data.listings.length === 0 ? (
        <AdminEmptyState title={pick("কোনো বিজ্ঞাপন পাওয়া যায়নি", "No ads found")} description={pick("ফিল্টার বদলে দেখুন।", "Try other filters.")} />
      ) : (
        <AdminCard flush>
          <AdminTable
            headers={[pick("বিজ্ঞাপন", "Ad"), pick("বিক্রেতা", "Seller"), pick("বিভাগ", "Category"), pick("এলাকা", "Area"), pick("দাম", "Price"), pick("অবস্থা", "Status"), pick("হালনাগাদ", "Updated")]}
            rows={data.listings.map((row) => [
              <div key="t" className="flex items-center gap-3">
                {row.photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/admin/uploads/${encodeURIComponent(row.photos[0].assetId)}`} alt="" className="size-12 shrink-0 rounded-lg object-cover" loading="lazy" />
                ) : (
                  <span className="size-12 shrink-0 rounded-lg bg-[var(--pd-admin-app-bg)]" aria-hidden />
                )}
                <Link href={`/admin/haat/listings/${row.id}`} className="font-semibold text-[var(--pd-admin-primary)] hover:underline">{row.title}</Link>
              </div>,
              row.sellerName ?? "—",
              label(row.category),
              area(row.area) || "—",
              row.priceBdt === null ? "—" : money(row.priceBdt),
              <HaatStatusBadge key="s" status={row.status} />,
              date(row.updatedAt),
            ])}
          />
          <AdminPagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} onPageSize={(s) => { setPage(1); setPageSize(s); }} />
        </AdminCard>
      )}
    </div>
  );
}

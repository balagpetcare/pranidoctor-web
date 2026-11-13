"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { ProviderSelect } from "@/components/admin/semen-template/ProviderSelect";
import type { AdminSemenProviderRow } from "@/components/admin/semen/SemenProvidersList";
import { khInputClass, khLabelClass } from "@/components/admin/knowledge-hub/styles";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";

import {
  ANIMAL_TYPE_OPTIONS,
  SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS,
} from "./semen-ui-options";

export type AdminSemenTemplateSummary = {
  id: string;
  internalName: string;
  animalType: string;
  approvalStatus: string;
  isActive: boolean;
  updatedAt?: string;
  defaultBasePrice?: string;
  media?: { id: string; kind?: string; uploadedFileId?: string | null; externalUrl?: string | null }[];
  breedMix?: { id: string; percentage: string; breed: { nameEn: string; nameBn: string } }[];
  semenProvider: { name: string };
};

type ListStats = { total: number; approved: number; notApproved: number; active: number };

const PAGE_SIZE_OPTIONS = [25, 50, 100] as const;

function isZeroPrice(v: string | undefined): boolean {
  if (v == null || v.trim() === "") return true;
  const n = Number(v);
  return Number.isFinite(n) && n === 0;
}

function mediaCounts(media: AdminSemenTemplateSummary["media"]) {
  const list = media ?? [];
  const images = list.filter((m) => m.kind === "COVER" || m.kind === "GALLERY").length;
  const videos = list.filter((m) => m.kind === "VIDEO_UPLOAD" || m.kind === "VIDEO_URL").length;
  return { images, videos };
}

function StatCard({ label, value, tone }: { label: string; value: number | string; tone?: string }) {
  return (
    <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
      <p className="text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className={cn("text-base font-semibold text-zinc-900 dark:text-zinc-100", tone)}>{value}</p>
    </div>
  );
}

function approvalBadgeVariant(
  s: string,
): "success" | "warning" | "neutral" | "info" | "default" {
  if (s === "APPROVED") return "success";
  if (s === "PENDING_REVIEW" || s === "DRAFT") return "warning";
  if (s === "REJECTED") return "neutral";
  return "default";
}

export function SemenServiceTemplatesList() {
  const [rows, setRows] = useState<AdminSemenTemplateSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<ListStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [animalType, setAnimalType] = useState("");
  const [approvalStatus, setApprovalStatus] = useState("");
  const [providerId, setProviderId] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "true" | "false">("all");
  const [pageSize, setPageSize] = useState<number>(25);
  const [page, setPage] = useState(1);
  const [providers, setProviders] = useState<AdminSemenProviderRow[]>([]);
  const [providersLoading, setProvidersLoading] = useState(true);
  const [providersError, setProvidersError] = useState<string | null>(null);
  const requestSeq = useRef(0);

  const loadProviders = useCallback(async () => {
    setProvidersLoading(true);
    setProvidersError(null);
    try {
      const data = await readAdminJson<{ providers: AdminSemenProviderRow[] }>(
        await adminFetch("/api/admin/semen-providers?limit=200"),
      );
      setProviders(data.providers);
    } catch (e) {
      setProvidersError(e instanceof Error ? e.message : "প্রদানকারী লোড করা যায়নি");
    } finally {
      setProvidersLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProviders();
  }, [loadProviders]);

  const load = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (appliedQ.trim()) qs.set("q", appliedQ.trim());
      if (animalType) qs.set("animalType", animalType);
      if (approvalStatus) qs.set("approvalStatus", approvalStatus);
      if (providerId) qs.set("semenProviderId", providerId);
      if (activeFilter !== "all") qs.set("isActive", activeFilter);
      qs.set("limit", String(pageSize));
      qs.set("offset", String((page - 1) * pageSize));
      const data = await readAdminJson<{
        total: number;
        stats?: ListStats;
        templates: AdminSemenTemplateSummary[];
      }>(await adminFetch(`/api/admin/semen-service-templates?${qs.toString()}`));
      if (seq !== requestSeq.current) return; // a newer request superseded this one
      const lastPage = Math.max(1, Math.ceil(data.total / pageSize));
      if (page > lastPage) {
        setPage(lastPage);
        return;
      }
      setRows(data.templates);
      setTotal(data.total);
      setStats(data.stats ?? null);
    } catch (e) {
      if (seq !== requestSeq.current) return;
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
      setRows([]);
      setTotal(0);
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [appliedQ, animalType, approvalStatus, providerId, activeFilter, pageSize, page]);

  useEffect(() => {
    void load();
  }, [load]);

  function resetToFirstPage<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setPage(1);
    };
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setAppliedQ(q);
    setPage(1);
  }

  const showInitialLoading = loading && rows.length === 0;
  const showEmpty = !loading && !error && rows.length === 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const filtersActive = Boolean(appliedQ || animalType || approvalStatus || providerId || activeFilter !== "all");

  function resetFilters() {
    setQ("");
    setAppliedQ("");
    setAnimalType("");
    setApprovalStatus("");
    setProviderId("");
    setActiveFilter("all");
    setPage(1);
  }

  return (
    <div className="space-y-6" lang="bn">
      {!error && stats ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatCard label="মোট টেমপ্লেট" value={stats.total} />
          <StatCard label="Approved" value={stats.approved} tone="text-emerald-700 dark:text-emerald-300" />
          <StatCard label="অনুমোদনের অপেক্ষায়/অন্যান্য" value={stats.notApproved} tone="text-amber-700 dark:text-amber-300" />
          <StatCard label="Active" value={stats.active} />
        </div>
      ) : null}

      <AdminFormSection title="ফিল্টার">
        <form
          onSubmit={onSearch}
          className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
        >
          <label className={cn("min-w-0 flex-1 sm:max-w-md", khLabelClass())}>
            নাম
            <input
              type="search"
              value={q}
              onChange={(ev) => setQ(ev.target.value)}
              className={khInputClass()}
            />
          </label>
          <label className={cn("sm:w-44", khLabelClass())}>
            প্রাণী
            <select
              value={animalType}
              onChange={(ev) => resetToFirstPage(setAnimalType)(ev.target.value)}
              className={khInputClass()}
            >
              <option value="">সব</option>
              {ANIMAL_TYPE_OPTIONS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
          <label className={cn("sm:w-52", khLabelClass())}>
            অনুমোদন
            <select
              value={approvalStatus}
              onChange={(ev) => resetToFirstPage(setApprovalStatus)(ev.target.value)}
              className={khInputClass()}
            >
              <option value="">সব</option>
              {SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className={cn("sm:w-40", khLabelClass())}>
            সক্রিয়
            <select
              value={activeFilter}
              onChange={(ev) =>
                resetToFirstPage(setActiveFilter)(ev.target.value as "all" | "true" | "false")
              }
              className={khInputClass()}
            >
              <option value="all">সব</option>
              <option value="true">হ্যাঁ</option>
              <option value="false">না</option>
            </select>
          </label>
          <div className="sm:w-60">
            <ProviderSelect
              id="semen-template-provider-filter"
              label="সাপ্লায়ার"
              value={providerId}
              onChange={resetToFirstPage(setProviderId)}
              providers={providers}
              loading={providersLoading}
              loadError={providersError}
              onRetry={loadProviders}
            />
          </div>
          <AdminActionButton type="submit" variant="primary">
            প্রয়োগ
          </AdminActionButton>
          {filtersActive ? (
            <AdminActionButton type="button" variant="secondary" onClick={resetFilters}>
              ফিল্টার মুছুন
            </AdminActionButton>
          ) : null}
        </form>
      </AdminFormSection>

      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {showInitialLoading ? <AdminLoadingState message="টেমপ্লেট লোড হচ্ছে…" /> : null}
      {showEmpty ? (
        <AdminEmptyState
          title="কোনো টেমপ্লেট নেই"
          action={
            <AdminActionButton href="/admin/semen-service-templates/new" variant="primary">
              নতুন টেমপ্লেট
            </AdminActionButton>
          }
        />
      ) : null}

      {!error && !showInitialLoading && !showEmpty ? (
        <AdminTable>
          <thead className="bg-zinc-50/95 text-left text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:bg-zinc-900/80 dark:text-zinc-400">
            <tr>
              <th className="px-3 py-3">নাম</th>
              <th className="px-3 py-3">জাত ও শতাংশ</th>
              <th className="px-3 py-3">প্রদানকারী</th>
              <th className="px-3 py-3">মূল্য</th>
              <th className="px-3 py-3">মিডিয়া</th>
              <th className="px-3 py-3">অনুমোদন</th>
              <th className="px-3 py-3">সক্রিয়</th>
              <th className="px-3 py-3">সর্বশেষ আপডেট</th>
              <th className="px-3 py-3 text-end">কর্ম</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 bg-[var(--pd-admin-surface)] dark:divide-zinc-800">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40">
                <td className="px-3 py-3">
                  <div className="flex items-center gap-3">
                    {(() => {
                      const cover = r.media?.find((m) => m.kind === "COVER" && m.uploadedFileId);
                      return cover?.uploadedFileId ? (
                        // eslint-disable-next-line @next/next/no-img-element -- admin secure preview
                        <img
                          src={`/api/admin/uploads/${cover.uploadedFileId}`}
                          alt=""
                          loading="lazy"
                          className="h-10 w-10 shrink-0 rounded-md border border-zinc-200 object-cover dark:border-zinc-700"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-dashed border-zinc-300 text-[10px] text-zinc-400 dark:border-zinc-700">
                          ছবি নেই
                        </span>
                      );
                    })()}
                    <div className="min-w-0">
                      <p className="font-medium">{r.internalName}</p>
                      <p className="font-mono text-[11px] text-zinc-500">{r.animalType}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-xs text-zinc-700 dark:text-zinc-300">
                  {r.breedMix && r.breedMix.length > 0
                    ? r.breedMix
                        .map((m) => `${m.breed.nameEn} ${Number(m.percentage)}%`)
                        .join(", ")
                    : "—"}
                </td>
                <td className="px-3 py-3 text-sm">{r.semenProvider.name}</td>
                <td className="px-3 py-3 text-xs">
                  {isZeroPrice(r.defaultBasePrice) ? (
                    <span className="text-zinc-500">টেকনিশিয়ান নির্ধারণ করবেন</span>
                  ) : (
                    <span className="tabular-nums">৳ {r.defaultBasePrice}</span>
                  )}
                </td>
                <td className="px-3 py-3 text-xs text-zinc-600 dark:text-zinc-300">
                  {(() => {
                    const c = mediaCounts(r.media);
                    return `${c.images} ছবি · ${c.videos} ভিডিও`;
                  })()}
                </td>
                <td className="px-3 py-3">
                  <AdminBadge variant={approvalBadgeVariant(r.approvalStatus)}>
                    {r.approvalStatus}
                  </AdminBadge>
                </td>
                <td className="px-3 py-3">
                  <AdminBadge variant={r.isActive ? "success" : "neutral"}>
                    {r.isActive ? "হ্যাঁ" : "না"}
                  </AdminBadge>
                </td>
                <td className="px-3 py-3 text-xs text-zinc-600 dark:text-zinc-300">
                  {r.updatedAt ? new Date(r.updatedAt).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" }) : "—"}
                </td>
                <td className="px-3 py-3 text-end">
                  <Link
                    href={`/admin/semen-service-templates/${r.id}`}
                    className="me-3 text-sm font-medium text-zinc-700 hover:underline dark:text-zinc-300"
                  >
                    বিস্তারিত
                  </Link>
                  <Link
                    href={`/admin/semen-service-templates/${r.id}/edit`}
                    className="text-sm font-medium text-emerald-800 hover:underline dark:text-emerald-400"
                  >
                    সম্পাদনা
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      ) : null}

      {!error && !showInitialLoading && !showEmpty ? (
        <nav
          aria-label="পেজিনেশন"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-600 dark:text-zinc-300">
            <span>
              {from}–{to} / {total}
            </span>
            <label className="flex items-center gap-2 text-xs">
              প্রতি পেজে
              <select
                value={pageSize}
                onChange={(ev) => {
                  setPageSize(Number(ev.target.value));
                  setPage(1);
                }}
                className={cn(khInputClass(), "w-20 py-1")}
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            {loading ? <span className="text-xs text-zinc-400">হালনাগাদ হচ্ছে…</span> : null}
          </div>
          <div className="flex items-center gap-2">
            <AdminActionButton type="button" variant="secondary" disabled={page <= 1 || loading} onClick={() => setPage(1)}>
              প্রথম
            </AdminActionButton>
            <AdminActionButton type="button" variant="secondary" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
              আগের
            </AdminActionButton>
            <span className="px-2 text-sm tabular-nums">
              {page} / {pageCount}
            </span>
            <AdminActionButton type="button" variant="secondary" disabled={page >= pageCount || loading} onClick={() => setPage((p) => p + 1)}>
              পরের
            </AdminActionButton>
            <AdminActionButton type="button" variant="secondary" disabled={page >= pageCount || loading} onClick={() => setPage(pageCount)}>
              শেষ
            </AdminActionButton>
          </div>
        </nav>
      ) : null}
    </div>
  );
}

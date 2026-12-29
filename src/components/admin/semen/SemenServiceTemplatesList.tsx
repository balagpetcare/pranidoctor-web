"use client";

import { CheckCircle2, ClipboardList, Eye, FileText, Layers, Pencil, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { ProviderSelect } from "@/components/admin/semen-template/ProviderSelect";
import type { AdminSemenProviderRow } from "@/components/admin/semen/SemenProvidersList";
import { khInputClass, khLabelClass } from "@/components/admin/knowledge-hub/styles";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { fmt } from "@/components/admin/portal/api";

import {
  ANIMAL_TYPE_OPTIONS,
  SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS,
  optionLabel,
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
  semenProvider: { name: string; nameBn?: string | null };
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

function approvalBadgeVariant(
  s: string,
): "success" | "warning" | "neutral" | "info" | "default" {
  if (s === "APPROVED") return "success";
  if (s === "PENDING_REVIEW" || s === "DRAFT") return "warning";
  if (s === "REJECTED") return "neutral";
  return "default";
}

export function SemenServiceTemplatesList() {
  const { lang, pick, n } = useAdminI18n();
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
      setProvidersError(
        adminErrorText(e, lang, pick("প্রদানকারী লোড করা যায়নি।", "Could not load providers.")),
      );
    } finally {
      setProvidersLoading(false);
    }
  }, [pick, lang]);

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
      setError(adminErrorText(e, lang, pick("লোড করা যায়নি।", "Could not load.")));
      setRows([]);
      setTotal(0);
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [appliedQ, animalType, approvalStatus, providerId, activeFilter, pageSize, page, pick, lang]);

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
    <div className="space-y-5">
      <AdminPageHeader
        title={pick("সিমেন সেবা টেমপ্লেট", "Semen service templates")}
        description={pick(
          "এখানকার তথ্য শুধু অ্যাডমিন বদলান; টেকনিশিয়ান দাম ও স্টক দেন।",
          "Only admins change these; technicians set price and stock.",
        )}
        actions={
          <AdminActionButton href="/admin/semen-service-templates/new" variant="primary">
            <Plus className="size-4" aria-hidden />
            {pick("নতুন টেমপ্লেট", "New template")}
          </AdminActionButton>
        }
      />

      {!error && stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            title={pick("মোট টেমপ্লেট", "Templates")}
            value={n(stats.total)}
            description={pick("সব অবস্থা", "All statuses")}
            icon={Layers}
            tone="blue"
          />
          <AdminStatCard
            title={pick("অনুমোদিত", "Approved")}
            value={n(stats.approved)}
            description={pick("মার্কেটপ্লেসে দৃশ্যমান", "Visible on the marketplace")}
            icon={CheckCircle2}
            tone="green"
          />
          <AdminStatCard
            title={pick("অনুমোদনের অপেক্ষায় / অন্যান্য", "Awaiting review / other")}
            value={n(stats.notApproved)}
            description={pick("পর্যালোচনা দরকার", "Needs a decision")}
            icon={ClipboardList}
            tone="yellow"
          />
          <AdminStatCard
            title={pick("সক্রিয়", "Active")}
            value={n(stats.active)}
            description={pick("টেকনিশিয়ানের তালিকায় আছে", "Listed for technicians")}
            icon={FileText}
            tone="cyan"
          />
        </div>
      ) : null}

      <AdminFormSection title={pick("ফিল্টার", "Filters")}>
        <form
          onSubmit={onSearch}
          className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
        >
          <label className={cn("min-w-0 flex-1 sm:max-w-md", khLabelClass())}>
            {pick("নাম", "Name")}
            <input
              type="search"
              value={q}
              onChange={(ev) => setQ(ev.target.value)}
              className={khInputClass()}
            />
          </label>
          <label className={cn("sm:w-44", khLabelClass())}>
            {pick("প্রাণী", "Animal")}
            <select
              value={animalType}
              onChange={(ev) => resetToFirstPage(setAnimalType)(ev.target.value)}
              className={khInputClass()}
            >
              <option value="">{pick("সব", "All")}</option>
              {ANIMAL_TYPE_OPTIONS.map((a) => (
                <option key={a.value} value={a.value}>
                  {optionLabel(a, lang)}
                </option>
              ))}
            </select>
          </label>
          <label className={cn("sm:w-52", khLabelClass())}>
            {pick("অনুমোদন", "Approval")}
            <select
              value={approvalStatus}
              onChange={(ev) => resetToFirstPage(setApprovalStatus)(ev.target.value)}
              className={khInputClass()}
            >
              <option value="">{pick("সব", "All")}</option>
              {SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {optionLabel(s, lang)}
                </option>
              ))}
            </select>
          </label>
          <label className={cn("sm:w-40", khLabelClass())}>
            {pick("সক্রিয়", "Active")}
            <select
              value={activeFilter}
              onChange={(ev) =>
                resetToFirstPage(setActiveFilter)(ev.target.value as "all" | "true" | "false")
              }
              className={khInputClass()}
            >
              <option value="all">{pick("সব", "All")}</option>
              <option value="true">{pick("হ্যাঁ", "Yes")}</option>
              <option value="false">{pick("না", "No")}</option>
            </select>
          </label>
          <div className="sm:w-60">
            <ProviderSelect
              id="semen-template-provider-filter"
              label={pick("প্রদানকারী", "Provider")}
              value={providerId}
              onChange={resetToFirstPage(setProviderId)}
              providers={providers}
              loading={providersLoading}
              loadError={providersError}
              onRetry={loadProviders}
            />
          </div>
          <AdminActionButton type="submit" variant="primary">
            <Search className="size-4" aria-hidden />
            {pick("প্রয়োগ", "Apply")}
          </AdminActionButton>
          {filtersActive ? (
            <AdminActionButton type="button" variant="secondary" onClick={resetFilters}>
              {pick("ফিল্টার মুছুন", "Clear filters")}
            </AdminActionButton>
          ) : null}
        </form>
      </AdminFormSection>

      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {showInitialLoading ? (
        <AdminLoadingState message={pick("টেমপ্লেট লোড হচ্ছে…", "Loading templates…")} />
      ) : null}
      {showEmpty ? (
        <AdminEmptyState
          title={pick("কোনো টেমপ্লেট নেই", "No templates yet")}
          description={pick(
            "প্রথম টেমপ্লেট তৈরি করে মূল্য ও জাত মিশ্রণ দিন।",
            "Create the first template with its price and breed mix.",
          )}
          action={
            <AdminActionButton href="/admin/semen-service-templates/new" variant="primary">
              {pick("নতুন টেমপ্লেট", "New template")}
            </AdminActionButton>
          }
        />
      ) : null}

      {!error && !showInitialLoading && !showEmpty ? (
        <AdminCard flush>
        <AdminTable
          className="rounded-none shadow-none"
          caption={pick("সিমেন সেবা টেমপ্লেট তালিকা", "Semen service template list")}
          headers={[
            pick("নাম", "Name"),
            pick("জাত ও শতাংশ", "Breeds and shares"),
            pick("প্রদানকারী", "Provider"),
            pick("মূল্য", "Price"),
            pick("মিডিয়া", "Media"),
            pick("অনুমোদন", "Approval"),
            pick("সক্রিয়", "Active"),
            pick("সর্বশেষ আপডেট", "Last updated"),
            pick("কর্ম", "Actions"),
          ]}
          rows={rows.map((r) => {
            const cover = r.media?.find((m) => m.kind === "COVER" && m.uploadedFileId);
            const counts = mediaCounts(r.media);
            return [
              <span key="name" className="flex items-center gap-3">
                {cover?.uploadedFileId ? (
                  // eslint-disable-next-line @next/next/no-img-element -- admin secure preview
                  <img
                    src={`/api/admin/uploads/${cover.uploadedFileId}`}
                    alt=""
                    loading="lazy"
                    className="h-10 w-10 shrink-0 rounded-md border border-zinc-200 object-cover dark:border-zinc-700"
                  />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-dashed border-zinc-300 text-[10px] text-zinc-400 dark:border-zinc-700">
                    {pick("ছবি নেই", "No image")}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block font-medium">{r.internalName}</span>
                  <span className="block text-[11px] text-[var(--pd-admin-muted)]">
                    {optionLabel(
                      ANIMAL_TYPE_OPTIONS.find((a) => a.value === r.animalType) ?? ANIMAL_TYPE_OPTIONS[5],
                      lang,
                    )}
                  </span>
                </span>
              </span>,

              <span key="breeds" className="text-xs">
                {r.breedMix && r.breedMix.length > 0
                  ? r.breedMix
                      .map((m) => `${pick(m.breed.nameBn, m.breed.nameEn)} ${n(Number(m.percentage))}%`)
                      .join(", ")
                  : "—"}
              </span>,

              <span key="provider" className="text-sm">
                {pick(r.semenProvider.nameBn?.trim() || r.semenProvider.name, r.semenProvider.name)}
              </span>,

              <span key="price" className="text-xs">
                {isZeroPrice(r.defaultBasePrice) ? (
                  <span className="text-[var(--pd-admin-muted)]">
                    {pick("টেকনিশিয়ান নির্ধারণ করবেন", "Set by the technician")}
                  </span>
                ) : (
                  <span className="tabular-nums">৳ {n(Number(r.defaultBasePrice))}</span>
                )}
              </span>,

              <span key="media" className="text-xs text-[var(--pd-admin-muted)]">
                {pick(
                  `${n(counts.images)}টি ছবি · ${n(counts.videos)}টি ভিডিও`,
                  `${n(counts.images)} images · ${n(counts.videos)} videos`,
                )}
              </span>,

              <AdminBadge key="approval" variant={approvalBadgeVariant(r.approvalStatus)}>
                {optionLabel(
                  SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS.find((s) => s.value === r.approvalStatus) ??
                    SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS[0],
                  lang,
                )}
              </AdminBadge>,

              <AdminBadge key="active" variant={r.isActive ? "success" : "neutral"}>
                {r.isActive ? pick("হ্যাঁ", "Yes") : pick("না", "No")}
              </AdminBadge>,

              <span key="updated" className="whitespace-nowrap text-xs text-[var(--pd-admin-muted)]">
                {r.updatedAt ? fmt(r.updatedAt, lang) : "—"}
              </span>,

              <AdminRowActions key="actions">
                <AdminIconButton
                  icon={Eye}
                  tone="info"
                  label={pick("বিস্তারিত", "Details")}
                  href={`/admin/semen-service-templates/${r.id}`}
                />
                <AdminIconButton
                  icon={Pencil}
                  tone="primary"
                  label={pick("সম্পাদনা", "Edit")}
                  href={`/admin/semen-service-templates/${r.id}/edit`}
                />
              </AdminRowActions>,
            ];
          })}
        />
          <AdminPagination
            page={page}
            pageSize={pageSize}
            pageSizes={PAGE_SIZE_OPTIONS}
            total={total}
            loading={loading}
            onPage={setPage}
            onPageSize={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        </AdminCard>
      ) : null}
    </div>
  );
}

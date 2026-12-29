"use client";

import {
  Building2,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  Clock3,
  Plus,
  Search,
  Settings2,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";
import { ADMIN_ORGANIZATION_TYPES, type AdminOrganizationType } from "@/lib/portal/organization-types";

import { adminGet, adminPost, fmt } from "./api";
import { orgStatusLabel, orgStatusVariant, orgTypeLabel } from "./portal-labels";

type Org = {
  id: string;
  type: string;
  status: string;
  nameBn: string;
  nameEn: string;
  createdAt: string;
  _count: { members: number; grants: number };
};
type Lookups = {
  catalogCompanies: { id: string; name: string; linked: boolean }[];
  semenProviders: { id: string; name: string; linked: boolean }[];
};

const input =
  "mt-1 w-full rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm text-[var(--pd-admin-app-fg)] outline-none focus:ring-2 focus:ring-orange-400";

type StatusFilter = "all" | "ACTIVE" | "PENDING" | "SUSPENDED";
type SortKey = "created" | "name" | "members";

const STATUS_FILTERS: readonly StatusFilter[] = ["all", "ACTIVE", "PENDING", "SUSPENDED"];

/**
 * @param organizationType when set, the list is pre-filtered to that organisation type and the create form defaults
 *   to it. This is the same component the unfiltered `/admin/organizations` page uses — the per-type sidebar entries
 *   (`/admin/organizations/type/<slug>`) are this page with a filter, not four copies of it.
 */
export function OrganizationsAdmin({ organizationType }: Readonly<{ organizationType?: AdminOrganizationType }> = {}) {
  const { lang, pick, n } = useAdminI18n();

  const [items, setItems] = useState<Org[] | null>(null);
  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("created");
  const [form, setForm] = useState({
    type: organizationType ?? "MEDICINE_COMPANY",
    nameBn: "",
    nameEn: "",
    contactEmail: "",
    linkId: "",
  });

  const load = useCallback(async () => {
    try {
      const [list, lk] = await Promise.all([
        adminGet<{ items: Org[] }>(`organizations${organizationType ? `?type=${organizationType}` : ""}`),
        adminGet<Lookups>("org-lookups"),
      ]);
      setItems(list.items);
      setLookups(lk);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("লোড করা যায়নি", "Could not load."));
    }
  }, [organizationType, pick]);

  useEffect(() => {
    void load();
  }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await adminPost("organizations", {
        type: form.type,
        nameBn: form.nameBn,
        nameEn: form.nameEn,
        ...(form.contactEmail ? { contactEmail: form.contactEmail } : {}),
        ...(form.type === "MEDICINE_COMPANY" && form.linkId ? { catalogCompanyId: form.linkId } : {}),
        ...(form.type === "SEMEN_COMPANY" && form.linkId ? { semenProviderId: form.linkId } : {}),
      });
      setForm({ type: form.type, nameBn: "", nameEn: "", contactEmail: "", linkId: "" });
      setFormOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : pick("তৈরি করা যায়নি", "Could not create it."));
    } finally {
      setBusy(false);
    }
  }

  const linkOptions =
    form.type === "MEDICINE_COMPANY"
      ? lookups?.catalogCompanies
      : form.type === "SEMEN_COMPANY"
        ? lookups?.semenProviders
        : undefined;
  const name = (o: Org) => (lang === "bn" ? o.nameBn : o.nameEn);
  const otherName = (o: Org) => (lang === "bn" ? o.nameEn : o.nameBn);

  const rows = useMemo(() => items ?? [], [items]);

  const stats = useMemo(
    () => ({
      total: rows.length,
      active: rows.filter((o) => o.status === "ACTIVE").length,
      pending: rows.filter((o) => o.status === "PENDING").length,
      suspended: rows.filter((o) => o.status === "SUSPENDED").length,
      members: rows.reduce((sum, o) => sum + o._count.members, 0),
      grants: rows.reduce((sum, o) => sum + o._count.grants, 0),
    }),
    [rows],
  );

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const matched = rows.filter((o) => {
      if (status !== "all" && o.status !== status) return false;
      if (!needle) return true;
      return (
        o.nameEn.toLowerCase().includes(needle) ||
        o.nameBn.toLowerCase().includes(needle) ||
        o.id.toLowerCase().includes(needle)
      );
    });
    const sorted = [...matched];
    if (sort === "name") sorted.sort((a, b) => (lang === "bn" ? a.nameBn : a.nameEn).localeCompare(lang === "bn" ? b.nameBn : b.nameEn));
    else if (sort === "members") sorted.sort((a, b) => b._count.members - a._count.members);
    else sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return sorted;
  }, [rows, q, status, sort, lang]);

  const showForm = formOpen || rows.length === 0;

  const header = (
    <AdminPageHeader
      title={
        organizationType
          ? `${orgTypeLabel(organizationType, lang)} — ${pick("প্রতিষ্ঠান", "Organisations")}`
          : pick("প্রতিষ্ঠান ব্যবস্থাপনা", "Organisation management")
      }
      description={
        organizationType
          ? pick(
              "কোম্পানি/কর্তৃপক্ষের পোর্টাল অ্যাকাউন্ট, সদস্য ও ডেটা অনুমোদন। সদস্য যোগ, অনুমতি ও পাসওয়ার্ড এই প্রতিষ্ঠানগুলোর অ্যাক্সেস পাতায়।",
              "Portal accounts, members and data grants for this type. Add members, permissions and passwords on each organisation's access page.",
            )
          : pick(
              "কোম্পানি ও কর্তৃপক্ষের প্রতিষ্ঠান, সদস্য ও ডেটা অনুমোদন।",
              "Companies and authorities, their members and their data grants.",
            )
      }
      actions={
        <>
          {organizationType ? (
            <AdminActionButton
              href="/admin/organizations"
              variant="secondary"
              monitorAction="organizations.all-types"
            >
              {pick("সব প্রতিষ্ঠান", "All organisations")}
            </AdminActionButton>
          ) : null}
          <AdminActionButton
            variant={showForm ? "secondary" : "primary"}
            onClick={() => setFormOpen((open) => !open)}
            monitorAction="organizations.toggle-create"
          >
            <Plus className={cn("h-4 w-4 transition-transform", showForm && "rotate-45")} aria-hidden />
            {pick("নতুন প্রতিষ্ঠান", "New organisation")}
          </AdminActionButton>
        </>
      }
    />
  );

  if (items === null && !error) {
    return (
      <div className="space-y-5">
        {header}
        <AdminLoadingState message={pick("প্রতিষ্ঠান লোড হচ্ছে…", "Loading organisations…")} />
      </div>
    );
  }

  if (items === null) {
    return (
      <div className="space-y-5">
        {header}
        <AdminErrorState message={error ?? ""} onRetry={() => void load()} />
      </div>
    );
  }

  const table = (
    <AdminCard
      title={pick("প্রতিষ্ঠানসমূহ", "Organisations")}
      subtitle={pick(`${n(rows.length)} টি প্রতিষ্ঠান`, `${n(rows.length)} organisations`)}
      action={
        <span className="text-xs text-[var(--pd-admin-muted)]">
          {pick(`${n(visible.length)} / ${n(rows.length)} দেখানো হচ্ছে`, `${n(visible.length)} of ${n(rows.length)} shown`)}
        </span>
      }
      flush
    >
      {rows.length > 0 ? (
        <div className="flex flex-col gap-3 border-b border-[var(--pd-admin-border)] p-4 lg:flex-row lg:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{pick("প্রতিষ্ঠান খুঁজুন", "Search organisations")}</span>
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pd-admin-muted)]"
              aria-hidden
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={pick("নাম বা আইডি দিয়ে খুঁজুন", "Search name or organisation id")}
              className="w-full rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] py-2 pe-3 ps-9 text-sm text-[var(--pd-admin-app-fg)] outline-none focus:ring-2 focus:ring-orange-400"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={pick("অবস্থা ফিল্টার", "Status filter")}>
            {STATUS_FILTERS.map((value) => {
              const active = status === value;
              const count = value === "all" ? rows.length : rows.filter((o) => o.status === value).length;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatus(value)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-[#ff6c2f] bg-[#ff6c2f]/10 text-[#c2410c] dark:text-orange-300"
                      : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)] hover:border-[#ff6c2f]/60",
                  )}
                >
                  {value === "all" ? pick("সব", "All") : orgStatusLabel(value, lang)}
                  <span className="ms-1.5 opacity-70">{n(count)}</span>
                </button>
              );
            })}
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--pd-admin-muted)]">
            {pick("সাজান", "Sort")}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-2 py-1.5 text-sm text-[var(--pd-admin-app-fg)] outline-none focus:ring-2 focus:ring-orange-400"
            >
              <option value="created">{pick("নতুন আগে", "Newest first")}</option>
              <option value="name">{pick("নাম", "Name")}</option>
              <option value="members">{pick("সদস্য সংখ্যা", "Members")}</option>
            </select>
          </label>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <div className="p-4">
          <AdminEmptyState
            icon={Building2}
            title={pick("কোনো প্রতিষ্ঠান নেই", "No organisations")}
            description={pick(
              "নিচের ফর্ম থেকে প্রথম প্রতিষ্ঠানটি তৈরি করুন।",
              "Create the first one with the form below.",
            )}
          />
        </div>
      ) : visible.length === 0 ? (
        <div className="p-4">
          <AdminEmptyState
            icon={Search}
            title={pick("কোনো মিল নেই", "No matches")}
            description={pick("ফিল্টার বা অনুসন্ধান বদলে আবার চেষ্টা করুন।", "Change the filter or search text and try again.")}
            action={
              <AdminActionButton
                variant="secondary"
                onClick={() => {
                  setQ("");
                  setStatus("all");
                }}
              >
                {pick("ফিল্টার মুছুন", "Clear filters")}
              </AdminActionButton>
            }
          />
        </div>
      ) : (
        <AdminTable
          caption={pick("প্রতিষ্ঠান তালিকা", "Organisation list")}
          headers={[
            pick("নাম", "Name"),
            pick("ধরন", "Type"),
            pick("অবস্থা", "Status"),
            pick("সদস্য", "Members"),
            pick("অনুমোদন", "Grants"),
            pick("তৈরি", "Created"),
            pick("কাজ", "Actions"),
          ]}
          rows={visible.map((o) => [
            <span key="name" className="block min-w-[12rem]">
              <Link
                href={`/admin/organizations/${o.id}`}
                className="font-medium text-zinc-900 hover:underline dark:text-zinc-50"
              >
                {name(o)}
              </Link>
              <span className="block text-xs text-[var(--pd-admin-muted)]">{otherName(o)}</span>
              <span className="block font-mono text-[0.6875rem] text-[var(--pd-admin-muted)]">{o.id}</span>
            </span>,

            <span key="type" className="block text-xs">
              {orgTypeLabel(o.type, lang)}
            </span>,

            <AdminBadge key="status" variant={orgStatusVariant(o.status)}>
              {orgStatusLabel(o.status, lang)}
            </AdminBadge>,

            <span key="members" className="tabular-nums">
              {n(o._count.members)}
            </span>,

            <span key="grants" className="block">
              <AdminBadge variant={o._count.grants > 0 ? "info" : "neutral"}>{n(o._count.grants)}</AdminBadge>
            </span>,

            <span key="created" className="whitespace-nowrap text-xs">
              {fmt(o.createdAt, lang)}
            </span>,

            <span key="actions" className="flex flex-wrap items-center gap-2">
              <AdminActionButton
                variant="secondary"
                className="px-3 py-1.5 text-xs"
                href={`/admin/organizations/${o.id}`}
                monitorAction="organizations.open"
              >
                <Settings2 className="h-3.5 w-3.5" aria-hidden />
                {pick("অ্যাক্সেস", "Access")}
              </AdminActionButton>
              {o.type === "SEMEN_COMPANY" ? (
                <AdminActionButton
                  variant="ghost"
                  className="px-3 py-1.5 text-xs"
                  href={`/admin/semen-portal/${o.id}`}
                  monitorAction="organizations.semen-control"
                >
                  {pick("পোর্টাল নিয়ন্ত্রণ", "Portal control")}
                </AdminActionButton>
              ) : null}
            </span>,
          ])}
        />
      )}
    </AdminCard>
  );

  const createCard = showForm ? (
    <AdminCard
      title={pick("নতুন প্রতিষ্ঠান", "New organisation")}
      subtitle={pick(
        "কোম্পানি/কর্তৃপক্ষ তৈরি হলে অবস্থা ‘অপেক্ষমাণ’ থাকে; সক্রিয় করার পর সদস্যদের আমন্ত্রণ দেওয়া যাবে।",
        "A new company or authority starts as pending; members can be invited once it is activated.",
      )}
      action={
        rows.length > 0 ? (
          <AdminActionButton variant="ghost" className="px-2 py-1 text-xs" onClick={() => setFormOpen(false)}>
            <ChevronDown className="h-4 w-4 rotate-180" aria-hidden />
            {pick("গোপন করুন", "Hide")}
          </AdminActionButton>
        ) : null
      }
    >
      <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">
          {pick("ধরন", "Type")}
          <select
            value={form.type}
            disabled={Boolean(organizationType)}
            onChange={(e) => setForm({ ...form, type: e.target.value as AdminOrganizationType, linkId: "" })}
            className={cn(input, Boolean(organizationType) && "opacity-70")}
          >
            {(organizationType ? [organizationType] : ADMIN_ORGANIZATION_TYPES).map((v) => (
              <option key={v} value={v}>
                {orgTypeLabel(v, lang)}
              </option>
            ))}
          </select>
        </label>

        {linkOptions ? (
          <label className="text-sm font-medium">
            {form.type === "MEDICINE_COMPANY"
              ? pick("ক্যাটালগ কোম্পানি (বাধ্যতামূলক)", "Catalogue company (required)")
              : pick("সিমেন সরবরাহকারী (বাধ্যতামূলক)", "Semen provider (required)")}
            <select
              required
              value={form.linkId}
              onChange={(e) => setForm({ ...form, linkId: e.target.value })}
              className={input}
            >
              <option value="">{pick("— বেছে নিন —", "— choose one —")}</option>
              {linkOptions.map((o) => (
                <option key={o.id} value={o.id} disabled={o.linked}>
                  {o.name}
                  {o.linked ? pick(" (যুক্ত আছে)", " (already linked)") : ""}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span aria-hidden />
        )}

        <label className="text-sm font-medium">
          {pick("নাম (বাংলা)", "Name (Bengali)")}
          <input
            required
            minLength={2}
            value={form.nameBn}
            onChange={(e) => setForm({ ...form, nameBn: e.target.value })}
            className={input}
          />
        </label>
        <label className="text-sm font-medium">
          {pick("নাম (ইংরেজি)", "Name (English)")}
          <input
            required
            minLength={2}
            value={form.nameEn}
            onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
            className={input}
          />
        </label>
        <label className="text-sm font-medium">
          {pick("যোগাযোগের ইমেইল", "Contact email")}
          <input
            type="email"
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            className={input}
          />
        </label>
        <div className="flex items-end">
          <AdminActionButton type="submit" disabled={busy} monitorAction="organizations.create">
            <Plus className="h-4 w-4" aria-hidden />
            {busy ? pick("তৈরি হচ্ছে…", "Creating…") : pick("তৈরি করুন", "Create")}
          </AdminActionButton>
        </div>
      </form>
    </AdminCard>
  ) : null;

  return (
    <div className="space-y-5">
      {header}
      <AdminToastNotice message={error} kind="error" />

      {organizationType ? (
        <p className="text-sm text-[var(--pd-admin-muted)]">
          {pick(
            `শুধু ${orgTypeLabel(organizationType, lang)} দেখানো হচ্ছে।`,
            `Showing only ${orgTypeLabel(organizationType, lang)}.`,
          )}{" "}
          <Link className="text-[#e65b21] underline" href="/admin/organizations">
            {pick("সব প্রতিষ্ঠান দেখুন", "See all organisations")}
          </Link>
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          title={pick("প্রতিষ্ঠান", "Organisations")}
          value={n(stats.total)}
          description={pick(`${n(stats.members)} জন সদস্য · ${n(stats.grants)} অনুমোদন`, `${n(stats.members)} members · ${n(stats.grants)} grants`)}
          icon={Building2}
          tone="orange"
        />
        <AdminStatCard
          title={pick("সক্রিয়", "Active")}
          value={n(stats.active)}
          description={pick("সদস্য আমন্ত্রণ করা যাবে", "Members can be invited")}
          icon={CheckCircle2}
          tone="green"
        />
        <AdminStatCard
          title={pick("অপেক্ষমাণ", "Pending")}
          value={n(stats.pending)}
          description={pick("সক্রিয় করলে পোর্টাল খুলবে", "Activate to open the portal")}
          icon={Clock3}
          tone={stats.pending > 0 ? "yellow" : "cyan"}
        />
        <AdminStatCard
          title={pick("স্থগিত", "Suspended")}
          value={n(stats.suspended)}
          description={pick("প্রবেশ বন্ধ", "Access blocked")}
          icon={CircleSlash}
          tone={stats.suspended > 0 ? "red" : "cyan"}
        />
      </div>

      {createCard}
      {table}
    </div>
  );
}

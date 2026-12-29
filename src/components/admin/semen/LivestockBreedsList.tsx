"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { khInputClass, khLabelClass } from "@/components/admin/knowledge-hub/styles";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { ANIMAL_TYPE_OPTIONS, optionLabel } from "./semen-ui-options";

export type AdminLivestockBreedRow = {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  animalType: string;
  isActive: boolean;
};

function animalTypeLabel(animalType: string, lang: "bn" | "en"): string {
  const option = ANIMAL_TYPE_OPTIONS.find((o) => o.value === animalType);
  return option ? optionLabel(option, lang) : animalType;
}

export function LivestockBreedsList() {
  const { lang, pick } = useAdminI18n();
  const [rows, setRows] = useState<AdminLivestockBreedRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [animalType, setAnimalType] = useState<string>("");
  const [activeFilter, setActiveFilter] = useState<"all" | "true" | "false">("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (appliedQ.trim()) qs.set("q", appliedQ.trim());
      if (animalType) qs.set("animalType", animalType);
      if (activeFilter !== "all") qs.set("isActive", activeFilter);
      qs.set("limit", "200");
      const data = await readAdminJson<{ total: number; breeds: AdminLivestockBreedRow[] }>(
        await adminFetch(`/api/admin/livestock-breeds?${qs.toString()}`),
      );
      setRows(data.breeds);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("লোড করা যায়নি", "Could not load."));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [appliedQ, animalType, activeFilter, pick]);

  useEffect(() => {
    void load();
  }, [load]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setAppliedQ(q);
  }

  const showInitialLoading = loading && rows.length === 0;
  const filtered = rows.filter((r) => {
    if (!appliedQ.trim()) return true;
    const s = appliedQ.trim().toLowerCase();
    return (
      r.nameEn.toLowerCase().includes(s) ||
      r.nameBn.toLowerCase().includes(s) ||
      r.slug.toLowerCase().includes(s)
    );
  });
  const showEmpty = !loading && !error && filtered.length === 0;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={pick("পশুর জাত", "Livestock breeds")}
        description={pick(
          "সিমেন টেমপ্লেটের জাত মিশ্রণে ব্যবহৃত মাস্টার।",
          "The master used by semen template breed mixes.",
        )}
        actions={
          <AdminActionButton href="/admin/livestock-breeds/new" variant="primary">
            {pick("নতুন জাত", "New breed")}
          </AdminActionButton>
        }
      />

      <AdminFormSection title={pick("ফিল্টার", "Filters")}>
        <form
          onSubmit={onSearch}
          className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
        >
          <label className={cn("min-w-0 flex-1 sm:max-w-md", khLabelClass())}>
            {pick("অনুসন্ধান", "Search")}
            <input
              type="search"
              value={q}
              onChange={(ev) => setQ(ev.target.value)}
              className={khInputClass()}
            />
          </label>
          <label className={cn("sm:w-48", khLabelClass())}>
            {pick("প্রাণীর ধরন", "Animal type")}
            <select
              value={animalType}
              onChange={(ev) => setAnimalType(ev.target.value)}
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
          <label className={cn("sm:w-44", khLabelClass())}>
            {pick("সক্রিয়তা", "Status")}
            <select
              value={activeFilter}
              onChange={(ev) =>
                setActiveFilter(ev.target.value as "all" | "true" | "false")
              }
              className={khInputClass()}
            >
              <option value="all">{pick("সব", "All")}</option>
              <option value="true">{pick("সক্রিয়", "Active")}</option>
              <option value="false">{pick("নিষ্ক্রিয়", "Inactive")}</option>
            </select>
          </label>
          <AdminActionButton type="submit" variant="primary">
            {pick("প্রয়োগ", "Apply")}
          </AdminActionButton>
        </form>
      </AdminFormSection>

      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {showInitialLoading ? (
        <AdminLoadingState message={pick("জাত লোড হচ্ছে…", "Loading breeds…")} />
      ) : null}
      {showEmpty ? (
        <AdminEmptyState
          title={pick("কোনো জাত নেই", "No breeds yet")}
          action={
            <AdminActionButton href="/admin/livestock-breeds/new" variant="primary">
              {pick("নতুন জাত", "New breed")}
            </AdminActionButton>
          }
        />
      ) : null}

      {!error && !showInitialLoading && !showEmpty ? (
        <AdminTable
          caption={pick("পশুর জাতের তালিকা", "Livestock breed list")}
          headers={[
            pick("নাম (EN)", "Name (EN)"),
            pick("নাম (BN)", "Name (BN)"),
            pick("ধরন", "Type"),
            pick("সক্রিয়", "Active"),
            pick("কর্ম", "Actions"),
          ]}
          rows={filtered.map((r) => [
            <span key="en" className="font-medium">
              {r.nameEn}
            </span>,
            <span key="bn">{r.nameBn}</span>,
            <AdminBadge key="type" variant="info">
              {animalTypeLabel(r.animalType, lang)}
            </AdminBadge>,
            <AdminBadge key="active" variant={r.isActive ? "success" : "neutral"}>
              {r.isActive ? pick("হ্যাঁ", "Yes") : pick("না", "No")}
            </AdminBadge>,
            <Link
              key="edit"
              href={`/admin/livestock-breeds/${r.id}/edit`}
              className="text-sm font-medium text-emerald-800 hover:underline dark:text-emerald-400"
            >
              {pick("সম্পাদনা", "Edit")}
            </Link>,
          ])}
        />
      ) : null}
    </div>
  );
}

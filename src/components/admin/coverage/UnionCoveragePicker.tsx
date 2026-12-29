"use client";

import { Settings2, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { useAdminList } from "@/components/admin/ai-technicians/technician-ui";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { CoverageLimitsModal, COVERAGE_SETTINGS_URL, type CoverageSettings, type FieldRole } from "./coverage-limits";

export type CoverageArea = { id: string; name: string; nameBn: string | null; type: string; parentId?: string | null };
type AreaRow = CoverageArea & { parent: { id: string } | null };
type AreaList = { areas: AreaRow[] };

const listUrl = (params: Record<string, string>) =>
  `/api/admin/areas?${new URLSearchParams({ isActive: "true", limit: "500", ...params })}`;

/** Saved coverage that follows the rule: unions only, all of one upazila. */
export function followsUnionRule(areas: readonly CoverageArea[]): boolean {
  return areas.every((area) => area.type === "UNION") && new Set(areas.map((area) => area.parentId)).size <= 1;
}

/**
 * Where a field worker works: one upazila, then unions inside it, up to the limit set by the admin.
 *
 * `saved` is what is stored now. Coverage from before the rule (whole districts or upazilas) is shown as it is and
 * stays untouched until a union is picked, which replaces it.
 */
export function UnionCoveragePicker({
  role,
  saved,
  selected,
  onChange,
}: Readonly<{
  role: FieldRole;
  saved: readonly CoverageArea[];
  selected: readonly string[];
  onChange: (ids: string[]) => void;
}>) {
  const { lang, pick, n } = useAdminI18n();
  const savedUpazila = saved.length > 0 && followsUnionRule(saved) ? (saved[0]!.parentId ?? null) : null;
  const settings = useAdminList<CoverageSettings>(COVERAGE_SETTINGS_URL);
  // The saved upazila itself, whose parent is the district to show first.
  const home = useAdminList<AreaList>(
    listUrl(savedUpazila ? { type: "UPAZILA", scopeId: savedUpazila, scopeSelf: "true" } : { type: "DISTRICT" }),
  );
  const [picked, setPicked] = useState<{ district: string; upazila: string } | null>(null);
  const [editingLimit, setEditingLimit] = useState(false);

  const error = settings.error ?? home.error;
  if (error) {
    return (
      <AdminErrorState
        message={adminErrorText(error, lang, pick("এলাকার তথ্য লোড করা যায়নি।", "Could not load the area data."))}
        onRetry={() => void Promise.all([settings.reload(), home.reload()])}
      />
    );
  }
  if (!settings.data || !home.data) {
    return <p className="text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>;
  }

  const limit = settings.data.unionLimits[role];
  const districtId = picked?.district ?? (savedUpazila ? (home.data.areas[0]?.parent?.id ?? "") : "");
  const upazilaId = picked?.upazila ?? savedUpazila ?? "";
  const name = (area: CoverageArea) => pick(area.nameBn ?? area.name, area.name);
  const legacy = saved.filter((area) => selected.includes(area.id) && !followsUnionRule([area]));
  const mixed = legacy.length > 0 || !followsUnionRule(saved.filter((area) => selected.includes(area.id)));

  return (
    <div className="space-y-5">
      {mixed ? (
        <div className="flex gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-[var(--pd-admin-app-fg)]">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
          <p>
            {pick("আগের নিয়মে দেওয়া এলাকা: ", "Areas from the old rule: ")}
            <strong>{saved.filter((area) => selected.includes(area.id)).map(name).join(", ")}</strong>
            {pick(
              "। নিচে ইউনিয়ন বাছলে এগুলোর জায়গায় নতুন এলাকা বসবে।",
              ". Picking a union below replaces them.",
            )}
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <AreaSelect
          key="district"
          label={pick("জেলা", "District")}
          url={listUrl({ type: "DISTRICT" })}
          value={districtId}
          onChange={(district) => {
            setPicked({ district, upazila: "" });
            if (!mixed) onChange([]);
          }}
        />
        <AreaSelect
          key={`upazila-${districtId}`}
          label={pick("উপজেলা (একটি)", "Upazila (one)")}
          url={districtId ? listUrl({ type: "UPAZILA", parentId: districtId }) : null}
          value={upazilaId}
          onChange={(upazila) => {
            setPicked({ district: districtId, upazila });
            if (!mixed) onChange([]);
          }}
        />
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={adminLabelClass()}>{pick("ইউনিয়ন", "Unions")}</span>
            <AdminBadge variant={!mixed && selected.length >= limit ? "warning" : "info"}>
              {pick(
                `${n(mixed ? 0 : selected.length)} / সর্বোচ্চ ${n(limit)}`,
                `${n(mixed ? 0 : selected.length)} of ${n(limit)} at most`,
              )}
            </AdminBadge>
          </div>
          <AdminActionButton variant="secondary" onClick={() => setEditingLimit(true)}>
            <Settings2 className="size-4" aria-hidden />
            {pick("সীমা বদলান", "Change limit")}
          </AdminActionButton>
        </div>
        {upazilaId ? (
          <UnionList
            key={upazilaId}
            upazilaId={upazilaId}
            limit={limit}
            selected={mixed ? [] : selected}
            onChange={onChange}
          />
        ) : (
          <p className="rounded-lg bg-[var(--pd-admin-app-bg)] px-4 py-6 text-center text-sm text-[var(--pd-admin-muted)]">
            {pick("আগে জেলা ও উপজেলা বাছুন।", "Choose the district and upazila first.")}
          </p>
        )}
      </div>

      {editingLimit ? (
        <CoverageLimitsModal
          settings={settings.data}
          onClose={() => setEditingLimit(false)}
          onSaved={() => {
            setEditingLimit(false);
            void settings.reload();
          }}
        />
      ) : null}
    </div>
  );
}

function AreaSelect({
  label,
  url,
  value,
  onChange,
}: Readonly<{ label: string; url: string | null; value: string; onChange: (id: string) => void }>) {
  return (
    <label className="block">
      <span className={adminLabelClass("mb-1.5")}>{label}</span>
      {url ? <AreaOptions url={url} value={value} onChange={onChange} /> : <EmptySelect />}
    </label>
  );
}

function EmptySelect() {
  const { pick } = useAdminI18n();
  return (
    <select disabled className={adminInputClass()}>
      <option>{pick("আগে জেলা বাছুন", "Choose a district first")}</option>
    </select>
  );
}

function AreaOptions({
  url,
  value,
  onChange,
}: Readonly<{ url: string; value: string; onChange: (id: string) => void }>) {
  const { pick } = useAdminI18n();
  const { data, error, reload } = useAdminList<AreaList>(url);
  if (error) {
    return (
      <AdminActionButton variant="secondary" className="w-full" onClick={() => void reload()}>
        {pick("লোড হয়নি, আবার চেষ্টা করুন", "Could not load, try again")}
      </AdminActionButton>
    );
  }
  return (
    <select value={value} disabled={!data?.areas.length} onChange={(event) => onChange(event.target.value)} className={adminInputClass()}>
      <option value="">{!data
          ? pick("লোড হচ্ছে…", "Loading…")
          : data.areas.length > 0
            ? pick("বেছে নিন", "Choose")
            : pick("তালিকায় কিছু নেই", "None listed")}</option>
      {data?.areas.map((area) => (
        <option key={area.id} value={area.id}>
          {pick(area.nameBn ?? area.name, area.name)}
        </option>
      ))}
    </select>
  );
}

function UnionList({
  upazilaId,
  limit,
  selected,
  onChange,
}: Readonly<{ upazilaId: string; limit: number; selected: readonly string[]; onChange: (ids: string[]) => void }>) {
  const { lang, pick } = useAdminI18n();
  const { data, error, reload } = useAdminList<AreaList>(listUrl({ type: "UNION", parentId: upazilaId }));
  if (error) {
    return (
      <AdminErrorState
        message={adminErrorText(error, lang, pick("ইউনিয়ন লোড করা যায়নি।", "Could not load the unions."))}
        onRetry={() => void reload()}
      />
    );
  }
  if (!data) return <p className="text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>;
  if (data.areas.length === 0) {
    return (
      <p className="rounded-lg bg-[var(--pd-admin-app-bg)] px-4 py-6 text-center text-sm text-[var(--pd-admin-muted)]">
        {pick(
          "এই উপজেলার কোনো ইউনিয়ন তালিকায় নেই। লোকেশন ও এরিয়া মেনু থেকে যোগ করুন।",
          "No unions are listed for this upazila. Add them under Location & Area Management.",
        )}
      </p>
    );
  }
  const full = selected.length >= limit;
  return (
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {data.areas.map((area) => {
        const checked = selected.includes(area.id);
        return (
          <label
            key={area.id}
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-[var(--pd-admin-border)] px-3 py-2.5 text-sm text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)] has-[:checked]:border-[#ff6c2f] has-[:checked]:bg-[#ff6c2f]/10 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={full && !checked}
              onChange={() => onChange(checked ? selected.filter((id) => id !== area.id) : [...selected, area.id])}
              className="size-4 shrink-0 accent-[#ff6c2f]"
            />
            {pick(area.nameBn ?? area.name, area.name)}
          </label>
        );
      })}
    </div>
  );
}

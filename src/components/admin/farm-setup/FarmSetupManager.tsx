"use client";



import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { khInputClass, khLabelClass } from "@/components/admin/knowledge-hub/styles";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";

type Row = {
  id: string;
  code: string;
  parentCode: string | null;
  labelBn: string;
  labelEn: string;
  hintBn: string | null;
  hintEn: string | null;
  unit: string;
  sortOrder: number;
  isActive: boolean;
  farmCount: number;
};

type Draft = {
  id: string | null;
  parentCode: string | null;
  code: string;
  labelBn: string;
  labelEn: string;
  hintBn: string;
  hintEn: string;
  unit: "ANIMAL" | "FLOCK";
  sortOrder: string;
  isActive: boolean;
};

const UNIT_LABEL: Record<string, string> = {
  ANIMAL: "পশু (একটা একটা করে)",
  FLOCK: "ফ্লক / ব্যাচ",
};

function emptyDraft(parentCode: string | null, parentUnit?: string): Draft {
  return {
    id: null,
    parentCode,
    code: "",
    labelBn: "",
    labelEn: "",
    hintBn: "",
    hintEn: "",
    unit: parentUnit === "FLOCK" ? "FLOCK" : "ANIMAL",
    sortOrder: "100",
    isActive: true,
  };
}

function draftFromRow(r: Row): Draft {
  return {
    id: r.id,
    parentCode: r.parentCode,
    code: r.code,
    labelBn: r.labelBn,
    labelEn: r.labelEn,
    hintBn: r.hintBn ?? "",
    hintEn: r.hintEn ?? "",
    unit: r.unit === "FLOCK" ? "FLOCK" : "ANIMAL",
    sortOrder: String(r.sortOrder),
    isActive: r.isActive,
  };
}

export function FarmSetupManager() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await readAdminJson<{ types: Row[] }>(
        await adminFetch("/api/admin/farm-types"),
      );
      setRows(data.types);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const tree = useMemo(() => {
    const tops = rows.filter((r) => !r.parentCode);
    return tops.map((t) => ({
      type: t,
      subs: rows.filter((r) => r.parentCode === t.code),
    }));
  }, [rows]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setFormError(null);
    try {
      const common = {
        labelBn: draft.labelBn.trim(),
        labelEn: draft.labelEn.trim(),
        hintBn: draft.hintBn.trim() || null,
        hintEn: draft.hintEn.trim() || null,
        sortOrder: Number(draft.sortOrder) || 0,
        isActive: draft.isActive,
      };
      if (draft.id) {
        await readAdminJson(
          await adminFetch(`/api/admin/farm-types/${draft.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...common,
              ...(draft.parentCode ? {} : { unit: draft.unit }),
            }),
          }),
        );
      } else {
        await readAdminJson(
          await adminFetch("/api/admin/farm-types", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...common,
              code: draft.code.trim().toUpperCase().replace(/[\s-]+/g, "_"),
              parentCode: draft.parentCode,
              unit: draft.unit,
            }),
          }),
        );
      }
      setDraft(null);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "সংরক্ষণ ব্যর্থ");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(r: Row) {
    setError(null);
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/farm-types/${r.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !r.isActive }),
        }),
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "আপডেট ব্যর্থ");
    }
  }

  if (loading && rows.length === 0) {
    return <AdminLoadingState message="খামারের ধরন লোড হচ্ছে…" />;
  }
  if (error && rows.length === 0) {
    return <AdminErrorState message={error} onRetry={() => void load()} />;
  }

  const parentOfDraft = draft?.parentCode
    ? rows.find((r) => r.code === draft.parentCode)
    : null;

  return (
    <div className="space-y-6" lang="bn">
      <AdminToastNotice message={error} kind="error" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          বন্ধ করা ধরন নতুন খামারে দেখাবে না, কিন্তু আগের খামারগুলো ঠিকই থাকবে।
        </p>
        <AdminActionButton
          type="button"
          variant="primary"
          onClick={() => {
            setFormError(null);
            setDraft(emptyDraft(null));
          }}
        >
          নতুন ধরন
        </AdminActionButton>
      </div>

      {draft ? (
        <form onSubmit={(e) => void save(e)}>
          <AdminFormSection
            title={
              draft.id
                ? "সম্পাদনা"
                : draft.parentCode
                  ? `নতুন উপধরন: ${parentOfDraft?.labelBn ?? draft.parentCode}`
                  : "নতুন খামারের ধরন"
            }
          >
            {formError ? (
              <AdminToastNotice message={formError} kind="error" />
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={khLabelClass()}>
                কোড (ইংরেজি, পরে বদলানো যায় না) <span className="text-rose-600">*</span>
                <input
                  required
                  value={draft.code}
                  onChange={(ev) => setDraft({ ...draft, code: ev.target.value })}
                  className={cn(khInputClass(), "font-mono")}
                  placeholder={draft.parentCode ? `${draft.parentCode}_NEW` : "FISH"}
                  disabled={saving || Boolean(draft.id)}
                />
              </label>
              <label className={khLabelClass()}>
                ক্রম নম্বর (ছোট আগে)
                <input
                  type="number"
                  min={0}
                  value={draft.sortOrder}
                  onChange={(ev) => setDraft({ ...draft, sortOrder: ev.target.value })}
                  className={khInputClass()}
                  disabled={saving}
                />
              </label>
              <label className={khLabelClass()}>
                নাম (বাংলা) <span className="text-rose-600">*</span>
                <input
                  required
                  value={draft.labelBn}
                  onChange={(ev) => setDraft({ ...draft, labelBn: ev.target.value })}
                  className={khInputClass()}
                  disabled={saving}
                />
              </label>
              <label className={khLabelClass()}>
                নাম (English) <span className="text-rose-600">*</span>
                <input
                  required
                  value={draft.labelEn}
                  onChange={(ev) => setDraft({ ...draft, labelEn: ev.target.value })}
                  className={khInputClass()}
                  disabled={saving}
                />
              </label>
              {draft.parentCode ? (
                <>
                  <label className={khLabelClass()}>
                    সংক্ষিপ্ত বিবরণ (বাংলা)
                    <input
                      value={draft.hintBn}
                      onChange={(ev) => setDraft({ ...draft, hintBn: ev.target.value })}
                      className={khInputClass()}
                      disabled={saving}
                    />
                  </label>
                  <label className={khLabelClass()}>
                    সংক্ষিপ্ত বিবরণ (English)
                    <input
                      value={draft.hintEn}
                      onChange={(ev) => setDraft({ ...draft, hintEn: ev.target.value })}
                      className={khInputClass()}
                      disabled={saving}
                    />
                  </label>
                </>
              ) : (
                <label className={khLabelClass()}>
                  যেভাবে যোগ হবে
                  <select
                    value={draft.unit}
                    onChange={(ev) =>
                      setDraft({ ...draft, unit: ev.target.value as "ANIMAL" | "FLOCK" })
                    }
                    className={khInputClass()}
                    disabled={saving}
                  >
                    <option value="ANIMAL">{UNIT_LABEL.ANIMAL}</option>
                    <option value="FLOCK">{UNIT_LABEL.FLOCK}</option>
                  </select>
                </label>
              )}
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(ev) => setDraft({ ...draft, isActive: ev.target.checked })}
                disabled={saving}
              />
              অ্যাপে দেখান
            </label>
            <div className="mt-4 flex flex-wrap gap-3">
              <AdminActionButton type="submit" variant="primary" disabled={saving}>
                {saving ? "সংরক্ষণ…" : "সংরক্ষণ"}
              </AdminActionButton>
              <AdminActionButton
                type="button"
                variant="ghost"
                onClick={() => setDraft(null)}
                disabled={saving}
              >
                বাতিল
              </AdminActionButton>
            </div>
          </AdminFormSection>
        </form>
      ) : null}

      <div className="space-y-4">
        {tree.map(({ type, subs }) => (
          <div
            key={type.id}
            className="rounded-xl border border-zinc-200 bg-[var(--pd-admin-surface)] p-4 dark:border-zinc-800"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-base font-semibold">
                  {type.labelBn}{" "}
                  <span className="text-sm font-normal text-zinc-500">{type.labelEn}</span>
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                  <span className="font-mono">{type.code}</span>
                  <span>· {UNIT_LABEL[type.unit] ?? type.unit}</span>
                  <span>· {type.farmCount}টি খামার</span>
                  <AdminBadge variant={type.isActive ? "success" : "neutral"}>
                    {type.isActive ? "চালু" : "বন্ধ"}
                  </AdminBadge>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <AdminActionButton
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setFormError(null);
                    setDraft(draftFromRow(type));
                  }}
                >
                  সম্পাদনা
                </AdminActionButton>
                <AdminActionButton
                  type="button"
                  variant="ghost"
                  onClick={() => void toggleActive(type)}
                >
                  {type.isActive ? "বন্ধ করুন" : "চালু করুন"}
                </AdminActionButton>
                <AdminActionButton
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setFormError(null);
                    setDraft(emptyDraft(type.code, type.unit));
                  }}
                >
                  উপধরন যোগ
                </AdminActionButton>
              </div>
            </div>

            {subs.length > 0 ? (
              <ul className="mt-3 divide-y divide-zinc-200 border-t border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                {subs.map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                  >
                    <span>
                      {s.labelBn}{" "}
                      <span className="text-zinc-500">
                        {s.labelEn} · <span className="font-mono text-xs">{s.code}</span> ·{" "}
                        {s.farmCount}টি খামার
                      </span>
                      {!s.isActive ? (
                        <span className="ms-2">
                          <AdminBadge variant="neutral">বন্ধ</AdminBadge>
                        </span>
                      ) : null}
                    </span>
                    <span className="flex gap-3">
                      <button
                        type="button"
                        className="text-sm font-medium text-emerald-800 hover:underline dark:text-emerald-400"
                        onClick={() => {
                          setFormError(null);
                          setDraft(draftFromRow(s));
                        }}
                      >
                        সম্পাদনা
                      </button>
                      <button
                        type="button"
                        className="text-sm font-medium text-zinc-600 hover:underline dark:text-zinc-400"
                        onClick={() => void toggleActive(s)}
                      >
                        {s.isActive ? "বন্ধ করুন" : "চালু করুন"}
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

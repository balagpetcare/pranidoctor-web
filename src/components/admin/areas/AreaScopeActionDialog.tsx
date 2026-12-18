"use client";

import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";

import { useEffect, useMemo, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import type { AdminAreaBulkResult } from "@/types/admin-areas";

import { AreaDialog } from "./AreaDialog";
import { bnNumber, postAreaBulk } from "./area-api";
import { areaTypeBn } from "./area-labels";

const LEVELS = ["DIVISION", "DISTRICT", "UPAZILA", "UNION", "VILLAGE"] as const;

export type AreaScope = Readonly<{ id: string; name: string; nameBn: string | null; type: string }>;

/**
 * Activate / deactivate an area together with everything under it (e.g. a whole district),
 * with a live dry-run preview before anything is written.
 */
export function AreaScopeActionDialog({
  scope,
  initialActive,
  onClose,
  onDone,
}: Readonly<{
  scope: AreaScope;
  initialActive: boolean;
  onClose: () => void;
  onDone: () => void;
}>) {
  const below = useMemo(() => {
    const idx = LEVELS.indexOf(scope.type as (typeof LEVELS)[number]);
    return idx < 0 ? [] : LEVELS.slice(idx + 1);
  }, [scope.type]);

  const [isActive, setIsActive] = useState(initialActive);
  const [includeSelf, setIncludeSelf] = useState(true);
  const [levels, setLevels] = useState<Set<string>>(() => new Set(below));
  const [activateAncestors, setActivateAncestors] = useState(true);
  const [preview, setPreview] = useState<AdminAreaBulkResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const types = useMemo(
    () => [...(includeSelf ? [scope.type] : []), ...below.filter((l) => levels.has(l))],
    [includeSelf, scope.type, below, levels],
  );

  useEffect(() => {
    if (types.length === 0) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    void postAreaBulk({
      scopeId: scope.id,
      includeSelf,
      types,
      patch: { isActive },
      activateAncestors,
      dryRun: true,
    })
      .then((r) => {
        if (!cancelled) setPreview(r);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "প্রিভিউ ব্যর্থ");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [scope.id, includeSelf, types, isActive, activateAncestors]);

  async function confirm() {
    setSaving(true);
    setError(null);
    try {
      const r = await postAreaBulk({
        scopeId: scope.id,
        includeSelf,
        types,
        patch: { isActive },
        activateAncestors,
      });
      toast.success(
        `${bnNumber(r.updated ?? 0)} টি এলাকা ${isActive ? "সক্রিয়" : "নিষ্ক্রিয়"} হয়েছে` +
          (r.ancestorsToActivate ? ` (+${bnNumber(r.ancestorsToActivate)} প্যারেন্ট সক্রিয়)` : ""),
      );
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "আপডেট ব্যর্থ");
    } finally {
      setSaving(false);
    }
  }

  const label = scope.nameBn ? `${scope.nameBn} (${scope.name})` : scope.name;
  const nothing = preview !== null && preview.willChange === 0 && preview.ancestorsToActivate === 0;

  return (
    <AreaDialog
      title={`${areaTypeBn(scope.type)} ভিত্তিক ${isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}করণ`}
      description={`«${label}» ও এর অধীনের এলাকাগুলো একসাথে পরিবর্তন হবে।`}
      onClose={onClose}
      footer={
        <>
          <AdminActionButton type="button" variant="secondary" onClick={onClose} disabled={saving}>
            বাতিল
          </AdminActionButton>
          <AdminActionButton
            type="button"
            variant={isActive ? "primary" : "danger"}
            onClick={() => void confirm()}
            disabled={saving || loading || types.length === 0 || nothing || !preview}
          >
            {saving ? "প্রয়োগ হচ্ছে…" : isActive ? "সক্রিয় করুন" : "নিষ্ক্রিয় করুন"}
          </AdminActionButton>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="অবস্থা">
        {[true, false].map((v) => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={isActive === v}
            onClick={() => setIsActive(v)}
            className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
              isActive === v
                ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)] text-[#ff6c2f]"
                : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)]"
            }`}
          >
            {v ? "সক্রিয় করুন" : "নিষ্ক্রিয় করুন"}
          </button>
        ))}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">কোন স্তরে প্রযোজ্য</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={includeSelf} onChange={(e) => setIncludeSelf(e.target.checked)} />
          এই {areaTypeBn(scope.type)} নিজেও
        </label>
        {below.map((l) => (
          <label key={l} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={levels.has(l)}
              onChange={(e) =>
                setLevels((prev) => {
                  const next = new Set(prev);
                  if (e.target.checked) next.add(l);
                  else next.delete(l);
                  return next;
                })
              }
            />
            অধীনের সব {areaTypeBn(l)}
          </label>
        ))}
      </fieldset>

      {isActive ? (
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={activateAncestors}
            onChange={(e) => setActivateAncestors(e.target.checked)}
          />
          <span>
            উপরের প্যারেন্টগুলোও সক্রিয় করুন
            <span className="block text-xs text-[var(--pd-admin-muted)]">
              নইলে নিচের এলাকা সক্রিয় হলেও জেলা/বিভাগ বন্ধ থাকতে পারে।
            </span>
          </span>
        </label>
      ) : null}

      <div className="rounded-lg bg-[var(--pd-admin-app-bg)] p-3 text-sm" aria-live="polite">
        {error ? (
          <AdminToastNotice message={error} kind="error" />
        ) : loading || !preview ? (
          <p className="text-[var(--pd-admin-muted)]">{types.length === 0 ? "অন্তত একটি স্তর বাছুন।" : "হিসাব হচ্ছে…"}</p>
        ) : (
          <>
            <p className="font-semibold">
              {bnNumber(preview.willChange)} টি পরিবর্তন হবে
              <span className="font-normal text-[var(--pd-admin-muted)]"> (মোট {bnNumber(preview.matched)} টির মধ্যে)</span>
            </p>
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--pd-admin-muted)]">
              {Object.entries(preview.changingByType).map(([t, n]) => (
                <li key={t}>
                  {areaTypeBn(t)}: {bnNumber(n)}
                </li>
              ))}
              {preview.ancestorsToActivate > 0 ? <li>প্যারেন্ট সক্রিয়: {bnNumber(preview.ancestorsToActivate)}</li> : null}
            </ul>
            {nothing ? <p className="mt-1 text-xs">সবকিছু ইতিমধ্যে এই অবস্থায় আছে।</p> : null}
          </>
        )}
      </div>
    </AreaDialog>
  );
}

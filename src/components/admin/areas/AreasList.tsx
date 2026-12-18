"use client";

import { format } from "date-fns";
import { Layers, RefreshCw, Search, SquarePen } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AreaLocationSyncButton } from "@/components/admin/areas/AreaLocationSyncButton";
import { AREA_TYPE } from "@/lib/domain/area-type-constants";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";
import type { AdminAreaRow } from "@/types/admin-areas";

import { AreaBulkEditDialog } from "./AreaBulkEditDialog";
import { AreaScopeActionDialog, type AreaScope } from "./AreaScopeActionDialog";
import { bnNumber, fetchAreaPage, fetchChildAreas, postAreaBulk } from "./area-api";
import { areaTypeBn } from "./area-labels";
import { AreasPagination, PAGE_SIZES } from "./AreasPagination";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

const AREA_TYPES = [
  AREA_TYPE.DIVISION,
  AREA_TYPE.DISTRICT,
  AREA_TYPE.UPAZILA,
  AREA_TYPE.UNION,
  AREA_TYPE.VILLAGE,
  AREA_TYPE.SERVICE_AREA,
] as const;

const inputCls = cn(
  "mt-1 block w-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm",
  "outline-none focus:border-[#ff6c2f] focus:ring-2 focus:ring-[#ff6c2f]/25 disabled:opacity-50",
);

type Filters = {
  q: string;
  type: string;
  active: string;
  division: string;
  district: string;
  upazila: string;
  union: string;
  /** true → only direct children of the deepest chosen area; false → whole subtree. */
  direct: boolean;
};

const EMPTY: Filters = { q: "", type: "", active: "", division: "", district: "", upazila: "", union: "", direct: false };

/** Loads the child areas of `parentId` for a cascading select. */
function useChildren(parentId: string | null | undefined, type: string, version: number) {
  const [rows, setRows] = useState<AdminAreaRow[]>([]);
  useEffect(() => {
    if (parentId === undefined) {
      setRows([]);
      return;
    }
    let cancelled = false;
    void fetchChildAreas(parentId, type)
      .then((r) => {
        if (!cancelled) setRows(r);
      })
      .catch(() => {
        if (!cancelled) setRows([]);
      });
    return () => {
      cancelled = true;
    };
  }, [parentId, type, version]);
  return rows;
}

export function AreasList() {
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [qInput, setQInput] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const [refreshKey, setRefreshKey] = useState(0);

  const [areas, setAreas] = useState<AdminAreaRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  // Loading-dependent attributes wait for mount so SSR and first client render always agree.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [error, setError] = useState<string | null>(null);
  const [mutatingId, setMutatingId] = useState<string | null>(null);

  const [selected, setSelected] = useState<Map<string, AdminAreaRow>>(new Map());
  const [scopeDialog, setScopeDialog] = useState<{ scope: AreaScope; active: boolean } | null>(null);
  const [bulkEdit, setBulkEdit] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  // Cascading location selects (বিভাগ → জেলা → উপজেলা → ইউনিয়ন)
  const divisions = useChildren(null, AREA_TYPE.DIVISION, refreshKey);
  const districts = useChildren(filters.division || undefined, AREA_TYPE.DISTRICT, refreshKey);
  const upazilas = useChildren(filters.district || undefined, AREA_TYPE.UPAZILA, refreshKey);
  const unions = useChildren(filters.upazila || undefined, AREA_TYPE.UNION, refreshKey);

  const scopeId = filters.union || filters.upazila || filters.district || filters.division;
  const scopeRow = useMemo(() => {
    const pools = [
      [filters.union, unions],
      [filters.upazila, upazilas],
      [filters.district, districts],
      [filters.division, divisions],
    ] as const;
    for (const [id, pool] of pools) {
      if (id) return pool.find((r) => r.id === id) ?? null;
    }
    return null;
  }, [filters, divisions, districts, upazilas, unions]);

  // Debounced search → filter (selects apply immediately).
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.q === qInput ? f : { ...f, q: qInput }));
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [qInput]);

  // Fetch whenever any filter/page/size/refresh changes; ignore stale responses.
  const reqId = useRef(0);
  useEffect(() => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    void fetchAreaPage({
      q: filters.q,
      type: filters.type,
      isActive: filters.active,
      ...(scopeId ? (filters.direct ? { parentId: scopeId } : { scopeId }) : {}),
      limit: pageSize,
      offset: (page - 1) * pageSize,
    })
      .then((r) => {
        if (id !== reqId.current) return;
        setAreas(r.areas);
        setTotal(r.total);
      })
      .catch((e: unknown) => {
        if (id !== reqId.current) return;
        setError(e instanceof Error ? e.message : "এলাকা লোড করা যায়নি");
        setAreas([]);
        setTotal(0);
      })
      .finally(() => {
        if (id === reqId.current) setLoading(false);
      });
  }, [filters, scopeId, page, pageSize, refreshKey]);

  const patchFilters = useCallback((patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  }, []);

  const setLevel = (level: "division" | "district" | "upazila" | "union", value: string) => {
    const order = ["division", "district", "upazila", "union"] as const;
    const patch: Partial<Filters> = { [level]: value };
    for (const deeper of order.slice(order.indexOf(level) + 1)) patch[deeper] = "";
    patchFilters(patch);
  };

  function reset() {
    setQInput("");
    setFilters(EMPTY);
    setPage(1);
  }

  const refresh = () => setRefreshKey((k) => k + 1);
  const afterMutation = () => {
    setSelected(new Map());
    setScopeDialog(null);
    setBulkEdit(false);
    refresh();
  };

  async function toggleActive(area: AdminAreaRow, nextActive: boolean) {
    if (!nextActive && !await adminConfirm(`«${area.name}» নিষ্ক্রিয় করবেন? ডাটাবেসে থাকবে; সক্রিয় মেলানোর তালিকায় দেখাবে না।`)) {
      return;
    }
    setMutatingId(area.id);
    try {
      if (nextActive) {
        await readAdminJson<{ area: AdminAreaRow }>(
          await adminFetch(`/api/admin/areas/${area.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isActive: true }),
          }),
        );
      } else {
        await readAdminJson<{ area: AdminAreaRow }>(await adminFetch(`/api/admin/areas/${area.id}`, { method: "DELETE" }));
      }
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "আপডেট ব্যর্থ");
    } finally {
      setMutatingId(null);
    }
  }

  async function bulkStatus(isActive: boolean) {
    const ids = [...selected.keys()];
    if (!isActive && !await adminConfirm(`${bnNumber(ids.length)} টি এলাকা নিষ্ক্রিয় করবেন?`)) return;
    setBulkBusy(true);
    try {
      const r = await postAreaBulk({ ids, patch: { isActive }, activateAncestors: isActive });
      toast.success(`${bnNumber(r.updated ?? 0)} টি এলাকা ${isActive ? "সক্রিয়" : "নিষ্ক্রিয়"} হয়েছে`);
      afterMutation();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "আপডেট ব্যর্থ");
    } finally {
      setBulkBusy(false);
    }
  }

  const pageAllSelected = areas.length > 0 && areas.every((a) => selected.has(a.id));
  const pageSomeSelected = areas.some((a) => selected.has(a.id));

  function togglePage(checked: boolean) {
    setSelected((prev) => {
      const next = new Map(prev);
      for (const a of areas) {
        if (checked) next.set(a.id, a);
        else next.delete(a.id);
      }
      return next;
    });
  }

  function toggleRow(a: AdminAreaRow, checked: boolean) {
    setSelected((prev) => {
      const next = new Map(prev);
      if (checked) next.set(a.id, a);
      else next.delete(a.id);
      return next;
    });
  }

  const hasFilters = Boolean(
    filters.q || filters.type || filters.active || filters.division || filters.district || filters.upazila || filters.union,
  );
  const showInitialLoading = loading && areas.length === 0 && !error;
  const showEmpty = !loading && !error && areas.length === 0;

  const selectField = (
    label: string,
    value: string,
    rows: AdminAreaRow[],
    onChange: (v: string) => void,
    allLabel: string,
    disabled = false,
  ) => (
    <label className="block text-sm font-medium">
      {label}
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={inputCls}>
        <option value="">{allLabel}</option>
        {rows.map((r) => (
          <option key={r.id} value={r.id}>
            {r.nameBn ? `${r.nameBn} · ${r.name}` : r.name}
            {r.isActive ? "" : " (নিষ্ক্রিয়)"}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-5" lang="bn">
      {/* Filters — apply instantly; button/refresh remain for convenience */}
      <section className="pd-larkon-panel" aria-label="ফিল্টার">
        <div className="pd-larkon-panel-head">
          <div>
            <h2>খোঁজ ও ফিল্টার</h2>
            <p className="mt-0.5 text-xs font-normal text-[var(--pd-admin-muted)]">
              যেকোনো ঘর বদলালেই তালিকা নিজে থেকে আপডেট হয়।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AdminActionButton
              type="button"
              variant="primary"
              onClick={() => {
                patchFilters({ q: qInput });
                refresh();
              }}
            >
              <Search className="h-4 w-4" aria-hidden /> ফিল্টার প্রয়োগ
            </AdminActionButton>
            <AdminActionButton type="button" variant="secondary" onClick={refresh} disabled={mounted && loading}>
              <RefreshCw className={cn("h-4 w-4", mounted && loading && "animate-spin")} aria-hidden /> রিফ্রেশ
            </AdminActionButton>
            <AdminActionButton type="button" variant="ghost" onClick={reset} disabled={!hasFilters}>
              রিসেট
            </AdminActionButton>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-sm font-medium lg:col-span-2">
            নাম / বাংলা / স্লাগ
            <input
              type="search"
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder="যেমন Gopalganj, গোপালগঞ্জ"
              className={inputCls}
            />
          </label>
          <label className="block text-sm font-medium">
            ধরন
            <select value={filters.type} onChange={(e) => patchFilters({ type: e.target.value })} className={inputCls}>
              <option value="">সব ধরন</option>
              {AREA_TYPES.map((t) => (
                <option key={t} value={t}>
                  {areaTypeBn(t)}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            অবস্থা
            <select value={filters.active} onChange={(e) => patchFilters({ active: e.target.value })} className={inputCls}>
              <option value="">সক্রিয় ও নিষ্ক্রিয়</option>
              <option value="true">শুধু সক্রিয়</option>
              <option value="false">শুধু নিষ্ক্রিয়</option>
            </select>
          </label>

          {selectField("বিভাগ", filters.division, divisions, (v) => setLevel("division", v), "সব বিভাগ")}
          {selectField("জেলা", filters.district, districts, (v) => setLevel("district", v), "সব জেলা", !filters.division)}
          {selectField("উপজেলা", filters.upazila, upazilas, (v) => setLevel("upazila", v), "সব উপজেলা", !filters.district)}
          {selectField("ইউনিয়ন", filters.union, unions, (v) => setLevel("union", v), "সব ইউনিয়ন", !filters.upazila)}
        </div>

        {scopeId ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[var(--pd-admin-primary-soft)] px-4 py-3">
            <div className="text-sm">
              <p className="font-semibold">
                {scopeRow ? `${areaTypeBn(scopeRow.type)}: ${scopeRow.nameBn ?? scopeRow.name}` : "নির্বাচিত এলাকা"}
              </p>
              <label className="mt-1 flex items-center gap-2 text-xs text-[var(--pd-admin-muted)]">
                <input type="checkbox" checked={filters.direct} onChange={(e) => patchFilters({ direct: e.target.checked })} />
                শুধু সরাসরি সন্তান দেখান (পুরো অধীনস্থ নয়)
              </label>
            </div>
            {scopeRow ? (
              <div className="flex flex-wrap gap-2">
                <AdminActionButton
                  type="button"
                  variant="primary"
                  onClick={() => setScopeDialog({ scope: scopeRow, active: true })}
                >
                  <Layers className="h-4 w-4" aria-hidden /> সবসহ সক্রিয়
                </AdminActionButton>
                <AdminActionButton
                  type="button"
                  variant="secondary"
                  onClick={() => setScopeDialog({ scope: scopeRow, active: false })}
                >
                  সবসহ নিষ্ক্রিয়
                </AdminActionButton>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      {selected.size > 0 ? (
        <div className="pd-area-bulkbar" role="region" aria-label="নির্বাচিত এলাকার কাজ">
          <strong>{bnNumber(selected.size)} টি নির্বাচিত</strong>
          <div className="ml-auto flex flex-wrap gap-2">
            <AdminActionButton type="button" variant="primary" disabled={bulkBusy} onClick={() => void bulkStatus(true)}>
              সক্রিয় করুন
            </AdminActionButton>
            <AdminActionButton type="button" variant="secondary" disabled={bulkBusy} onClick={() => void bulkStatus(false)}>
              নিষ্ক্রিয় করুন
            </AdminActionButton>
            <AdminActionButton type="button" variant="secondary" disabled={bulkBusy} onClick={() => setBulkEdit(true)}>
              <SquarePen className="h-4 w-4" aria-hidden /> একসাথে সম্পাদনা
            </AdminActionButton>
            <AdminActionButton type="button" variant="ghost" className="!text-white/80" onClick={() => setSelected(new Map())}>
              নির্বাচন মুছুন
            </AdminActionButton>
          </div>
        </div>
      ) : null}

      {error ? <AdminErrorState message={error} onRetry={refresh} /> : null}
      {showInitialLoading ? <AdminLoadingState message="এলাকার তালিকা লোড হচ্ছে…" /> : null}

      {showEmpty ? (
        <AdminEmptyState
          title="কোনো এলাকা নেই"
          description={
            hasFilters
              ? "এই ফিল্টারে কিছু মেলেনি। ফিল্টার শিথিল করুন বা নতুন এলাকা যোগ করুন।"
              : "এখনো কোনো এলাকা তৈরি হয়নি। লোকেশন মাস্টার থেকে এক ক্লিকে এলাকা তৈরি করুন; গোপালগঞ্জ পাইলট এলাকা নিজে থেকে সক্রিয় হবে।"
          }
          action={
            <div className="flex flex-wrap items-start justify-center gap-2">
              {!hasFilters ? <AreaLocationSyncButton primary /> : null}
              {hasFilters ? (
                <AdminActionButton type="button" variant="secondary" onClick={reset}>
                  ফিল্টার রিসেট
                </AdminActionButton>
              ) : null}
              <AdminActionButton href="/admin/areas/new" variant="primary">
                নতুন এলাকা
              </AdminActionButton>
            </div>
          }
        />
      ) : null}

      {!error && !showInitialLoading && !showEmpty ? (
        <div className={cn("transition-opacity", loading && "opacity-60")}>
          <AdminTable
            toolbar={
              <AreasPagination
                page={page}
                pageSize={pageSize}
                total={total}
                loading={loading}
                onPage={setPage}
                onPageSize={(s) => {
                  setPageSize(s);
                  setPage(1);
                }}
              />
            }
          >
            <thead className="bg-[#f9f7f7] text-left text-xs font-semibold text-[var(--pd-admin-muted)] dark:bg-zinc-900/80">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="এই পাতার সব নির্বাচন"
                    checked={pageAllSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = !pageAllSelected && pageSomeSelected;
                    }}
                    onChange={(e) => togglePage(e.target.checked)}
                  />
                </th>
                <th className="px-4 py-3">এলাকা</th>
                <th className="px-4 py-3">ধরন</th>
                <th className="px-4 py-3">প্যারেন্ট</th>
                <th className="px-4 py-3">শাখা</th>
                <th className="px-4 py-3">অবস্থা</th>
                <th className="px-4 py-3">আপডেট</th>
                <th className="px-4 py-3 text-end">কাজ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)]">
              {areas.map((row) => (
                <tr
                  key={row.id}
                  className={cn("transition-colors hover:bg-black/[0.02]", selected.has(row.id) && "bg-[var(--pd-admin-primary-soft)]")}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`${row.name} নির্বাচন`}
                      checked={selected.has(row.id)}
                      onChange={(e) => toggleRow(row, e.target.checked)}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[var(--pd-admin-app-fg)]">{row.name}</div>
                    {row.nameBn ? <div className="text-xs text-[var(--pd-admin-muted)]">{row.nameBn}</div> : null}
                    <div className="mt-0.5 text-xs text-zinc-400">
                      {row.slug}
                      {row.code ? ` · ${row.code}` : ""}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{areaTypeBn(row.type)}</td>
                  <td className="max-w-[200px] px-4 py-3">
                    {row.parent ? (
                      <span className="block truncate" title={row.parent.name}>
                        <span className="text-xs text-[var(--pd-admin-muted)]">{areaTypeBn(row.parent.type)}</span>
                        <br />
                        {row.parent.name}
                        {!row.parent.isActive ? <span className="ml-1 text-xs text-amber-600">(নিষ্ক্রিয়)</span> : null}
                      </span>
                    ) : (
                      <span className="text-zinc-400">—</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{bnNumber(row._count.children)}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <AdminBadge variant={row.isActive ? "success" : "neutral"}>{row.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}</AdminBadge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--pd-admin-muted)]">
                    {format(new Date(row.updatedAt), "dd/MM/yyyy HH:mm")}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-end">
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      <AdminActionButton
                        href={`/admin/areas/${row.id}/edit`}
                        variant="ghost"
                        className="h-auto min-h-0 px-2 py-1 text-sm !text-[#ff6c2f]"
                      >
                        সম্পাদনা
                      </AdminActionButton>
                      {row._count.children > 0 ? (
                        <AdminActionButton
                          type="button"
                          variant="ghost"
                          className="h-auto min-h-0 px-2 py-1 text-sm"
                          title="এই এলাকা ও এর অধীনের সবকিছু একসাথে"
                          onClick={() => setScopeDialog({ scope: row, active: !row.isActive })}
                        >
                          <Layers className="h-4 w-4" aria-hidden /> সবসহ
                        </AdminActionButton>
                      ) : null}
                      <AdminActionButton
                        type="button"
                        variant="ghost"
                        className="h-auto min-h-0 px-2 py-1 text-sm"
                        disabled={mutatingId === row.id}
                        onClick={() => void toggleActive(row, !row.isActive)}
                      >
                        {row.isActive ? "নিষ্ক্রিয়" : "সক্রিয়"}
                      </AdminActionButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
          <div className="mt-0 rounded-b-[var(--pd-admin-radius)] border border-t-0 border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)]">
            <AreasPagination
              page={page}
              pageSize={pageSize}
              total={total}
              loading={loading}
              onPage={(p) => {
                setPage(p);
                window.scrollTo?.({ top: 0 });
              }}
              onPageSize={(s) => {
                setPageSize(s);
                setPage(1);
              }}
            />
          </div>
        </div>
      ) : null}

      {scopeDialog ? (
        <AreaScopeActionDialog
          scope={scopeDialog.scope}
          initialActive={scopeDialog.active}
          onClose={() => setScopeDialog(null)}
          onDone={afterMutation}
        />
      ) : null}
      {bulkEdit ? (
        <AreaBulkEditDialog ids={[...selected.keys()]} onClose={() => setBulkEdit(false)} onDone={afterMutation} />
      ) : null}
    </div>
  );
}

"use client";

import { Archive, ArchiveRestore, CheckCircle2, Copy, Layers, LayoutGrid, List, PauseCircle, Pencil, Plus, Trash2, Users, Video } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminConfirmDialog } from "@/components/admin-ui/AdminConfirmDialog";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { cn } from "@/lib/cn";

import { CatalogImageCarousel } from "./CatalogImageCarousel";
import { KINDS, TYPES, api, inputCls, priceRange, type Category, type Row, type Summary } from "./catalog-shared";

type Status = "all" | "active" | "inactive" | "archived";
type Data = { total: number; summary: Summary; rows: Row[] };

export function ServiceCatalogAdmin() {
  const [data, setData] = useState<Data | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<"grid" | "list">("list");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<Row | null>(null);

  useEffect(() => {
    const t = setTimeout(() => { setQuery(q.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const loadCats = useCallback(async () => {
    try {
      setCats((await api<{ categories: Category[] }>("/api/admin/catalog/categories")).categories);
    } catch { /* surfaced by the list call */ }
  }, []);

  const load = useCallback(async () => {
    setError(null);
    const p = new URLSearchParams({ limit: String(pageSize), offset: String((page - 1) * pageSize), status });
    if (query) p.set("q", query);
    if (categoryId) p.set("categoryId", categoryId);
    if (kind) p.set("kind", kind);
    try {
      setData(await api<Data>(`/api/admin/catalog/items?${p}`));
      setSelected(new Set());
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [page, pageSize, status, query, categoryId, kind]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadCats(); }, [loadCats]);

  const catOptions = useMemo(() => {
    const out: { id: string; label: string }[] = [];
    const walk = (pid: string | null, depth: number) => {
      for (const c of cats.filter((x) => x.parentId === pid).sort((a, b) => a.sortOrder - b.sortOrder)) {
        out.push({ id: c.id, label: `${"— ".repeat(depth)}${c.nameBn}` });
        walk(c.id, depth + 1);
      }
    };
    walk(null, 0);
    return out;
  }, [cats]);

  async function act(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "কাজটি সম্পন্ন হয়নি");
    } finally {
      setBusy(false);
    }
  }

  const bulk = (action: "activate" | "deactivate" | "archive") =>
    act(() => api("/api/admin/catalog/items/bulk", "POST", { ids: [...selected], action }), "সম্পন্ন হয়েছে।");

  const toggleSel = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const rows = data?.rows ?? [];
  const allSel = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const s = data?.summary;
  const fmt = (n: number | undefined) => (n ?? 0).toLocaleString("bn-BD");

  const actions = (r: Row, expanded = false) => (
    <AdminRowActions>
      <AdminIconButton icon={Pencil} tone="primary" label="সম্পাদনা" href={`/admin/service-catalog/${r.id}/edit`} />
      {r.archived ? (
        <AdminIconButton icon={ArchiveRestore} tone="success" label="পুনরুদ্ধার" disabled={busy} onClick={() => void act(() => api(`/api/admin/catalog/items/${r.id}/restore`, "POST"), "পুনরুদ্ধার হয়েছে।")} />
      ) : (
        <>
          <AdminIconButton className={expanded ? "order-last" : undefined} icon={Copy} tone="info" label="ডুপ্লিকেট করুন" disabled={busy} onClick={() => void act(() => api(`/api/admin/catalog/items/${r.id}/duplicate`, "POST"), "কপি তৈরি হয়েছে (নিষ্ক্রিয় অবস্থায়)।")} />
          <AdminIconButton icon={r.usedBy > 0 ? Archive : Trash2} tone="danger" label={r.usedBy > 0 ? "আর্কাইভ করুন" : "মুছুন"} disabled={busy} onClick={() => setConfirm(r)} />
        </>
      )}
    </AdminRowActions>
  );

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="সেবা ক্যাটালগ"
        description="সব সেবার মূল তালিকা — ক্যাটাগরি, সেবাদাতার ধরন, ডিফল্ট ছবি-ভিডিও ও বিবরণ এখান থেকে নিয়ন্ত্রণ করুন।"
        actions={
          <div className="flex gap-2">
            <Link href="/admin/service-catalog/categories" className="pd-larkon-btn pd-larkon-btn--outline"><Layers className="size-4" />ক্যাটাগরি</Link>
            <Link href="/admin/service-catalog/new" className="pd-larkon-btn pd-larkon-btn--primary"><Plus className="size-4" />নতুন সেবা</Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <AdminStatCard title="মোট সেবা" value={fmt(s?.all)} icon={Layers} tone="blue" />
        <AdminStatCard title="সক্রিয়" value={fmt(s?.active)} icon={CheckCircle2} tone="green" />
        <AdminStatCard title="নিষ্ক্রিয়" value={fmt(s?.inactive)} icon={PauseCircle} tone="yellow" />
        <AdminStatCard title="আর্কাইভ" value={fmt(s?.archived)} icon={Archive} tone="red" />
        <AdminStatCard title="ক্যাটাগরি" value={fmt(s?.categories)} icon={LayoutGrid} tone="purple" />
        <AdminStatCard title="সেবাদাতার তালিকাভুক্তি" value={fmt(s?.offerings)} icon={Users} tone="orange" />
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900">
        <input className={cn(inputCls, "!w-56")} placeholder="নাম বা কোড দিয়ে খুঁজুন" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={cn(inputCls, "!w-48")} value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}>
          <option value="">সব ক্যাটাগরি</option>
          {catOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        <select className={cn(inputCls, "!w-40")} value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }}>
          <option value="">সব সেবাদাতা</option>
          {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className={cn(inputCls, "!w-36")} value={status} onChange={(e) => { setStatus(e.target.value as Status); setPage(1); }}>
          <option value="all">সব অবস্থা</option><option value="active">সক্রিয়</option><option value="inactive">নিষ্ক্রিয়</option><option value="archived">আর্কাইভ</option>
        </select>
        <div className="ml-auto flex overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-600" role="group" aria-label="দেখার ধরন">
          <button type="button" title="কার্ড ভিউ" aria-label="কার্ড ভিউ" aria-pressed={view === "grid"} className={cn("p-2", view === "grid" && "bg-orange-50 text-orange-600 dark:bg-zinc-800")} onClick={() => setView("grid")}><LayoutGrid className="size-4" /></button>
          <button type="button" title="টেবিল ভিউ" aria-label="টেবিল ভিউ" aria-pressed={view === "list"} className={cn("p-2", view === "list" && "bg-orange-50 text-orange-600 dark:bg-zinc-800")} onClick={() => setView("list")}><List className="size-4" /></button>
        </div>
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-orange-50 px-3 py-2 text-sm dark:bg-orange-950/30">
          <span>{selected.size.toLocaleString("bn-BD")}টি নির্বাচিত</span>
          <button type="button" className="pd-larkon-btn pd-larkon-btn--soft" disabled={busy} onClick={() => void bulk("activate")}>সক্রিয় করুন</button>
          <button type="button" className="pd-larkon-btn pd-larkon-btn--soft" disabled={busy} onClick={() => void bulk("deactivate")}>নিষ্ক্রিয় করুন</button>
          <button type="button" className="pd-larkon-btn pd-larkon-btn--soft" disabled={busy} onClick={() => void bulk("archive")}>আর্কাইভ করুন</button>
        </div>
      )}

      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : !data ? <AdminLoadingState /> : rows.length === 0 ? (
        <AdminEmptyState title="কোনো সেবা পাওয়া যায়নি" description="ফিল্টার বদলান অথবা “নতুন সেবা” দিয়ে যোগ করুন।" />
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => (
            <article key={`${r.id}-${r.updatedAt}`} className={cn(
              "flex min-w-0 flex-col gap-3 rounded-xl border bg-[var(--pd-admin-surface)] p-4 shadow-sm",
              selected.has(r.id) ? "border-orange-400" : "border-[var(--pd-admin-border)]",
              r.archived && "opacity-75",
            )}>
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1 size-4 shrink-0" aria-label={`${r.titleBn} নির্বাচন`} checked={selected.has(r.id)} onChange={() => toggleSel(r.id)} />
                <h3 className="min-w-0 flex-1 text-sm font-semibold leading-relaxed text-[var(--pd-admin-app-fg)]">{r.titleBn}</h3>
                <AdminBadge variant={r.archived ? "neutral" : r.isActive ? "success" : "warning"}>{r.archived ? "আর্কাইভ" : r.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}</AdminBadge>
              </div>
              <CatalogImageCarousel row={r} />
              <div className="space-y-2">
                <p className="text-sm text-[var(--pd-admin-muted)]">{TYPES[r.type] ?? r.type} · {priceRange(r.minPriceBdt, r.maxPriceBdt)}{r.suggestedDurationMinutes ? ` · ${r.suggestedDurationMinutes.toLocaleString("bn-BD")} মিনিট` : ""}</p>
                <div className="flex flex-wrap gap-1">
                  {r.categories.map((c) => <span key={c.id} className="rounded-full bg-[var(--pd-admin-app-bg,var(--pd-admin-surface))] px-2 py-0.5 text-xs text-[var(--pd-admin-muted)]">{c.nameBn}</span>)}
                </div>
              </div>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--pd-admin-border)] pt-3">
                <span className="text-xs text-[var(--pd-admin-muted)]">{r.providerKinds.map((k) => KINDS[k] ?? k).join(", ")} · {r.usedBy.toLocaleString("bn-BD")} জন</span>
                {actions(r, true)}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-xs text-zinc-500 dark:bg-zinc-800">
              <tr>
                <th className="p-3"><input type="checkbox" aria-label="সব নির্বাচন" checked={allSel} onChange={() => setSelected(allSel ? new Set() : new Set(rows.map((r) => r.id)))} /></th>
                <th className="hidden p-3 md:table-cell">ছবি</th><th className="p-3">সেবা</th><th className="hidden p-3 md:table-cell">ক্যাটাগরি</th><th className="hidden p-3 lg:table-cell">সেবাদাতা</th><th className="hidden p-3 lg:table-cell">দাম</th><th className="hidden p-3 md:table-cell">অবস্থা</th><th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.id}-${r.updatedAt}`} className="border-t border-zinc-100 hover:bg-zinc-50/70 dark:border-zinc-800 dark:hover:bg-zinc-800/50">
                  <td className="p-3"><input type="checkbox" aria-label={`${r.titleBn} নির্বাচন`} checked={selected.has(r.id)} onChange={() => toggleSel(r.id)} /></td>
                  <td className="hidden px-3 py-2 md:table-cell"><CatalogImageCarousel row={r} compact /></td>
                  <td className="p-3">
                    <div className="font-medium">{r.titleBn}</div>
                    <div className="text-xs text-[var(--pd-admin-muted)]">{TYPES[r.type] ?? r.type} · <span className="hidden md:inline">{r.key}</span><span className="md:hidden">{priceRange(r.minPriceBdt, r.maxPriceBdt)}</span></div>
                    <div className="mt-2 space-y-2 md:hidden">
                      <AdminBadge variant={r.archived ? "neutral" : r.isActive ? "success" : "warning"}>{r.archived ? "আর্কাইভ" : r.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}</AdminBadge>
                      {r.coverUrl && <CatalogImageCarousel row={r} compact />}
                    </div>
                  </td>
                  <td className="hidden p-3 text-xs md:table-cell">{r.categories.map((c) => c.nameBn).join(", ") || "—"}</td>
                  <td className="hidden p-3 text-xs lg:table-cell">{r.providerKinds.map((k) => KINDS[k] ?? k).join(", ")}</td>
                  <td className="hidden p-3 text-xs lg:table-cell">{priceRange(r.minPriceBdt, r.maxPriceBdt)}</td>
                  <td className="hidden p-3 md:table-cell"><AdminBadge variant={r.archived ? "neutral" : r.isActive ? "success" : "warning"}>{r.archived ? "আর্কাইভ" : r.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}</AdminBadge></td>
                  <td className="p-2 md:p-3"><div className="flex justify-end">{actions(r)}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.total > 0 && (
        <AdminPagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
      )}

      {confirm && (
        <AdminConfirmDialog
          danger
          title={confirm.usedBy > 0 ? "সেবাটি আর্কাইভ করবেন?" : "সেবাটি মুছবেন?"}
          message={confirm.usedBy > 0 ? `“${confirm.titleBn}” ${confirm.usedBy.toLocaleString("bn-BD")} জন সেবাদাতা ব্যবহার করছেন, তাই মুছে না ফেলে আর্কাইভ হবে। পরে পুনরুদ্ধার করা যাবে।` : `“${confirm.titleBn}” স্থায়ীভাবে মুছে যাবে।`}
          confirmLabel={confirm.usedBy > 0 ? "আর্কাইভ করুন" : "মুছুন"}
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={() => { const r = confirm; setConfirm(null); void act(() => api(`/api/admin/catalog/items/${r.id}`, "DELETE"), "সম্পন্ন হয়েছে।"); }}
        />
      )}
    </div>
  );
}

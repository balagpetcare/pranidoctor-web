"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { ArrowDown, ArrowUp, ArrowUpDown, Archive, Copy, Eye, FlaskConical, History, ImageIcon, Pencil, Plus, Power, RotateCcw, Search, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { PdProductQuickView } from "./PdProductQuickView";
import { AUDIT_HREF, CATEGORY_BN, DEFAULT_LIST_PARAMS, JSON_HEADERS, KIND_BN, LIST_HREF, NEW_HREF, PRICES_HREF, fmt, usePdList, type PdListItem, type PdListParams } from "./pd-shared";

export function VetBadge({ p }: Readonly<{ p: { vetStatus: "DRAFT" | "VET_APPROVED" } }>) {
  return p.vetStatus === "VET_APPROVED" ? <AdminBadge variant="success">ভেট অনুমোদিত</AdminBadge> : <AdminBadge variant="warning">খসড়া — ভেট যাচাই বাকি</AdminBadge>;
}
export function StatusBadge({ p }: Readonly<{ p: { status: "ACTIVE" | "DISABLED" } }>) {
  return p.status === "ACTIVE" ? <AdminBadge variant="success">চালু</AdminBadge> : <AdminBadge variant="danger">বন্ধ</AdminBadge>;
}

const field = "rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm";
const PAGE_SIZES = [10, 25, 50, 100];

function Stat({ label, value, on, onClick }: Readonly<{ label: string; value: number; on: boolean; onClick: () => void }>) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-xl border px-4 py-3 text-left transition-colors ${on ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)]" : "border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] hover:bg-[var(--pd-admin-primary-soft)]"}`}
    >
      <div className="text-xs text-[var(--pd-admin-muted)]">{label}</div>
      <div className="text-2xl font-semibold tabular-nums">{fmt(value)}</div>
    </button>
  );
}

function SortHead({ id, label, params, onSort, align = "left" }: Readonly<{ id: string; label: string; params: PdListParams; onSort: (id: string) => void; align?: "left" | "right" }>) {
  const on = params.sort === id;
  const Icon = !on ? ArrowUpDown : params.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={on ? (params.dir === "asc" ? "ascending" : "descending") : "none"} className={`px-3 py-2 font-medium ${align === "right" ? "text-right" : "text-left"}`}>
      <button type="button" onClick={() => onSort(id)} className={`inline-flex items-center gap-1 hover:text-[#ff6c2f] ${on ? "text-[#ff6c2f]" : ""}`}>
        {label}
        <Icon className="size-3.5" aria-hidden />
      </button>
    </th>
  );
}

export function PdProductsAdmin() {
  const [params, setParams] = useState<PdListParams>(DEFAULT_LIST_PARAMS);
  const [qInput, setQInput] = useState("");
  const { data, error, loading, reload } = usePdList(params);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [viewCode, setViewCode] = useState<string | null>(null);

  // search box: wait for a pause in typing before asking the server
  useEffect(() => {
    const t = setTimeout(() => setParams((p) => (p.q === qInput.trim() ? p : { ...p, q: qInput.trim(), page: 1 })), 350);
    return () => clearTimeout(t);
  }, [qInput]);

  const set = (patch: Partial<PdListParams>) => {
    setPicked(new Set());
    setParams((p) => ({ ...p, page: 1, ...patch }));
  };
  const onSort = (id: string) => set({ sort: id, dir: params.sort === id && params.dir === "asc" ? "desc" : "asc" });
  const goPage = (page: number) => {
    setPicked(new Set());
    setParams((p) => ({ ...p, page }));
  };
  const filtered = params.q !== "" || params.category !== "" || params.kind !== "" || params.status !== "" || params.vet !== "" || params.archived !== "no";

  async function bulk(action: "ENABLE" | "DISABLE" | "ARCHIVE" | "RESTORE") {
    if (reason.trim().length < 3) {
      toast.error("নিচের “কারণ” ঘরে কারণ লিখুন।");
      return;
    }
    setBusy(true);
    try {
      const r = await readAdminJson<{ done: string[]; failed: { code: string; message: string }[] }>(
        await adminFetch("/api/admin/pd-products/bulk", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ codes: [...picked], action, reason: reason.trim() }) }),
      );
      if (r.failed.length > 0) toast.error(`${fmt(r.done.length)}টি হয়েছে, ${fmt(r.failed.length)}টি হয়নি — ${r.failed[0]?.code ?? ""}: ${r.failed[0]?.message ?? ""}`);
      else toast.success(`${fmt(r.done.length)}টি পণ্যে হয়েছে`);
      setPicked(new Set());
      setReason("");
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  /** One product from the row buttons: asks for the reason, then uses the same bulk endpoint. */
  async function rowAction(r: PdListItem, action: "ENABLE" | "DISABLE" | "ARCHIVE" | "RESTORE") {
    const text = { ENABLE: "চালু করার", DISABLE: "বন্ধ করার", ARCHIVE: "আর্কাইভ করার", RESTORE: "পুনরুদ্ধারের" }[action];
    const why = await adminPrompt({ title: r.nameBn, message: `${text} কারণ লিখুন (লগে থাকবে)`, label: "কারণ", required: true, confirmLabel: "নিশ্চিত করুন" });
    if (why === null) return;
    if (why.trim().length < 3) {
      toast.error("কারণ অন্তত ৩ অক্ষরের লিখুন।");
      return;
    }
    setBusy(true);
    try {
      const res = await readAdminJson<{ done: string[]; failed: { code: string; message: string }[] }>(
        await adminFetch("/api/admin/pd-products/bulk", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ codes: [r.code], action, reason: why.trim() }) }),
      );
      if (res.failed.length > 0) toast.error(res.failed[0]?.message ?? "হয়নি");
      else toast.success("হয়েছে");
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error && !data) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const rows = data.items;
  const allOn = rows.length > 0 && rows.every((r) => picked.has(r.code));
  const toggle = (code: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(code)) n.delete(code);
      else n.add(code);
      return n;
    });
  const lastPage = Math.max(1, Math.ceil(data.total / data.pageSize));
  const from = data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const to = Math.min(data.total, data.page * data.pageSize);
  const showingArchived = params.archived === "only";

  return (
    <div className="space-y-5" lang="bn">
      <AdminPageHeader
        title="প্রাণী ডাক্তার পণ্য"
        description="আমাদের নিজস্ব সব পণ্যের ক্যাটালগ। “ইঞ্জিনে যুক্ত” পণ্যের নাম, পুষ্টিমান, ডোজ ও চালু/বন্ধ সরাসরি ফিড ইঞ্জিনের রেশনে কাজ করে। প্রতিটি পরিবর্তনের কারণ লিখতে হয় এবং লগে থাকে।"
        actions={
          <div className="flex flex-wrap gap-2">
            <AdminActionButton href={NEW_HREF}>
              <Plus className="mr-1 inline size-4" aria-hidden />
              নতুন পণ্য
            </AdminActionButton>
            <AdminActionButton variant="secondary" href={`${LIST_HREF}/orders`}>
              <ShoppingBag className="mr-1 inline size-4" aria-hidden />
              অর্ডার অনুরোধ
            </AdminActionButton>
            <AdminActionButton variant="secondary" href={AUDIT_HREF}>
              <History className="mr-1 inline size-4" aria-hidden />
              পরিবর্তনের লগ
            </AdminActionButton>
            <AdminActionButton variant="secondary" href={PRICES_HREF}>মূল দাম তালিকা</AdminActionButton>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="মোট পণ্য" value={data.stats.total} on={!filtered} onClick={() => { setQInput(""); set({ ...DEFAULT_LIST_PARAMS, q: "" }); }} />
        <Stat label="চালু" value={data.stats.active} on={params.status === "ACTIVE"} onClick={() => set({ status: params.status === "ACTIVE" ? "" : "ACTIVE" })} />
        <Stat label="বন্ধ" value={data.stats.disabled} on={params.status === "DISABLED"} onClick={() => set({ status: params.status === "DISABLED" ? "" : "DISABLED" })} />
        <Stat label="ভেট অনুমোদিত" value={data.stats.vetApproved} on={params.vet === "VET_APPROVED"} onClick={() => set({ vet: params.vet === "VET_APPROVED" ? "" : "VET_APPROVED" })} />
        <Stat label="ইঞ্জিনে যুক্ত" value={data.stats.engine} on={params.kind === "ENGINE"} onClick={() => set({ kind: params.kind === "ENGINE" ? "" : "ENGINE" })} />
      </div>

      <section className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] shadow-[var(--pd-admin-card-shadow)]">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--pd-admin-border)] p-3">
          <label className="relative min-w-[14rem] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--pd-admin-muted)]" aria-hidden />
            <input className={`${field} w-full pl-9`} value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="নাম (বাংলা/ইংরেজি) বা কোড দিয়ে খুঁজুন…" aria-label="পণ্য খুঁজুন" />
          </label>
          <select className={field} value={params.category} onChange={(e) => set({ category: e.target.value })} aria-label="ক্যাটাগরি">
            <option value="">সব ক্যাটাগরি</option>
            {data.categoryList.map((c) => {
              const n = data.categories.find((x) => x.category === c.code)?.count ?? 0;
              return <option key={c.code} value={c.code}>{c.labelBn} ({fmt(n)})</option>;
            })}
          </select>
          <select className={field} value={params.kind} onChange={(e) => set({ kind: e.target.value })} aria-label="ধরন">
            <option value="">সব ধরন</option>
            <option value="ENGINE">ইঞ্জিনে যুক্ত</option>
            <option value="CATALOG">সাধারণ (ক্যাটালগ)</option>
          </select>
          <select className={field} value={params.vet} onChange={(e) => set({ vet: e.target.value })} aria-label="ভেট অবস্থা">
            <option value="">ভেট: সব</option>
            <option value="VET_APPROVED">ভেট অনুমোদিত</option>
            <option value="DRAFT">খসড়া</option>
          </select>
          <select className={field} value={params.archived} onChange={(e) => set({ archived: e.target.value })} aria-label="আর্কাইভ">
            <option value="no">আর্কাইভ বাদে</option>
            <option value="only">শুধু আর্কাইভ ({fmt(data.stats.archived)})</option>
            <option value="all">সব</option>
          </select>
          {filtered ? (
            <button type="button" className="text-sm text-[#ff6c2f] hover:underline" onClick={() => { setQInput(""); set({ ...DEFAULT_LIST_PARAMS, q: "" }); }}>
              ফিল্টার মুছুন
            </button>
          ) : null}
        </div>

        {picked.size > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--pd-admin-border)] bg-[var(--pd-admin-primary-soft)] px-3 py-2">
            <span className="text-sm font-medium">{fmt(picked.size)}টি বাছাই করা</span>
            <input className={`${field} min-w-[14rem] flex-1`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="কারণ (বাধ্যতামূলক)" aria-label="কারণ" />
            {showingArchived ? (
              <AdminActionButton type="button" disabled={busy} onClick={() => void bulk("RESTORE")}><RotateCcw className="mr-1 inline size-4" aria-hidden />পুনরুদ্ধার</AdminActionButton>
            ) : (
              <>
                <AdminActionButton type="button" variant="secondary" disabled={busy} onClick={() => void bulk("ENABLE")}>চালু করুন</AdminActionButton>
                <AdminActionButton type="button" variant="secondary" disabled={busy} onClick={() => void bulk("DISABLE")}>বন্ধ করুন</AdminActionButton>
                <AdminActionButton type="button" variant="danger" disabled={busy} onClick={() => void bulk("ARCHIVE")}><Archive className="mr-1 inline size-4" aria-hidden />আর্কাইভ</AdminActionButton>
              </>
            )}
          </div>
        ) : null}

        <AdminToastNotice message={error} kind="error" />

        {rows.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState title={filtered ? "এই ফিল্টারে কোনো পণ্য নেই" : "এখনো কোনো পণ্য নেই"} description={filtered ? "ফিল্টার বদলান বা মুছে দিন।" : "“নতুন পণ্য” দিয়ে প্রথম পণ্য যোগ করুন।"} />
          </div>
        ) : (
          <div className={`overflow-x-auto ${loading ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[64rem] text-sm">
              <thead className="border-b border-[var(--pd-admin-border)] text-xs text-[var(--pd-admin-muted)]">
                <tr>
                  <th scope="col" className="w-10 px-3 py-2">
                    <input type="checkbox" aria-label="এই পাতার সব বাছাই" checked={allOn} onChange={() => setPicked(allOn ? new Set() : new Set(rows.map((r) => r.code)))} />
                  </th>
                  <SortHead id="nameBn" label="পণ্য" params={params} onSort={onSort} />
                  <th scope="col" className="px-3 py-2 text-left font-medium">ক্যাটাগরি</th>
                  <th scope="col" className="px-3 py-2 text-left font-medium">ধরন</th>
                  <SortHead id="priceTkPerKg" label="দাম ৳/কেজি" params={params} onSort={onSort} align="right" />
                  <SortHead id="costTkPerKg" label="খরচ ৳/কেজি" params={params} onSort={onSort} align="right" />
                  <th scope="col" className="px-3 py-2 text-left font-medium">অবস্থা</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r: PdListItem) => (
                  <tr key={r.code} className="border-b border-[var(--pd-admin-border)] last:border-0 hover:bg-[var(--pd-admin-primary-soft)]/50">
                    <td className="px-3 py-2"><input type="checkbox" aria-label={`${r.nameBn} বাছাই`} checked={picked.has(r.code)} onChange={() => toggle(r.code)} /></td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => setViewCode(r.code)} aria-label={`${r.nameBn} দেখুন`} className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--pd-admin-border)] bg-black/5">
                          {r.coverUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={r.coverUrl} alt="" className="size-full object-cover" />
                          ) : (
                            <ImageIcon className="size-5 text-[var(--pd-admin-muted)]" aria-hidden />
                          )}
                        </button>
                        <div className="min-w-0">
                          <a className="flex items-center gap-1.5 font-medium text-[#ff6c2f] hover:underline" href={`${LIST_HREF}/${encodeURIComponent(r.code)}`}>
                            {r.engineLinked ? <FlaskConical className="size-4 shrink-0" aria-hidden /> : null}
                            {r.nameBn}
                          </a>
                          <div className="text-xs text-[var(--pd-admin-muted)]">{r.nameEn} · {r.code}{r.mediaCount > 0 ? ` · ${fmt(r.mediaCount)}টি ফাইল` : ""}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2">{CATEGORY_BN[r.category] ?? r.category}</td>
                    <td className="px-3 py-2">{r.engineLinked ? <AdminBadge variant="info">ইঞ্জিনে যুক্ত</AdminBadge> : <span className="text-[var(--pd-admin-muted)]">{KIND_BN.CATALOG}</span>}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmt(r.priceTkPerKg)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.costTkPerKg === null ? "—" : fmt(r.costTkPerKg, 1)}</td>
                    <td className="px-3 py-2">
                      <span className="flex flex-wrap gap-1">
                        {r.archived ? <AdminBadge variant="neutral">আর্কাইভ</AdminBadge> : <StatusBadge p={r} />}
                        <VetBadge p={r} />
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <AdminRowActions>
                        <AdminIconButton icon={Eye} label="দেখুন" tone="info" onClick={() => setViewCode(r.code)} />
                        <AdminIconButton icon={Pencil} label="এডিট" tone="primary" href={`${LIST_HREF}/${encodeURIComponent(r.code)}`} />
                        <AdminIconButton icon={ImageIcon} label="ছবি ও ভিডিও" tone="success" href={`${LIST_HREF}/${encodeURIComponent(r.code)}#media`} />
                        <AdminIconButton icon={Copy} label="কপি করে নতুন পণ্য" tone="warning" href={`${NEW_HREF}?from=${encodeURIComponent(r.code)}`} />
                        <AdminIconButton icon={History} label="পরিবর্তনের লগ" href={`${LIST_HREF}/${encodeURIComponent(r.code)}#log`} />
                        {r.archived ? (
                          <AdminIconButton icon={RotateCcw} label="পুনরুদ্ধার" tone="success" disabled={busy} onClick={() => void rowAction(r, "RESTORE")} />
                        ) : (
                          <>
                            <AdminIconButton icon={Power} label={r.status === "ACTIVE" ? "বন্ধ করুন" : "চালু করুন"} tone={r.status === "ACTIVE" ? "warning" : "success"} disabled={busy} onClick={() => void rowAction(r, r.status === "ACTIVE" ? "DISABLE" : "ENABLE")} />
                            {r.engineLinked ? null : <AdminIconButton icon={Archive} label="আর্কাইভ" tone="danger" disabled={busy} onClick={() => void rowAction(r, "ARCHIVE")} />}
                          </>
                        )}
                      </AdminRowActions>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--pd-admin-border)] px-3 py-2 text-sm">
          <span className="text-[var(--pd-admin-muted)]">{fmt(from)}–{fmt(to)} / মোট {fmt(data.total)}টি</span>
          <div className="flex items-center gap-2">
            <select className={field} value={params.pageSize} onChange={(e) => set({ pageSize: Number(e.target.value) })} aria-label="প্রতি পাতায়">
              {PAGE_SIZES.map((n) => <option key={n} value={n}>{fmt(n)} / পাতা</option>)}
            </select>
            <AdminActionButton type="button" variant="secondary" disabled={data.page <= 1 || loading} onClick={() => goPage(data.page - 1)}>আগের</AdminActionButton>
            <span className="tabular-nums">{fmt(data.page)} / {fmt(lastPage)}</span>
            <AdminActionButton type="button" variant="secondary" disabled={data.page >= lastPage || loading} onClick={() => goPage(data.page + 1)}>পরের</AdminActionButton>
          </div>
        </div>
      </section>
      {viewCode ? <PdProductQuickView code={viewCode} onClose={() => setViewCode(null)} /> : null}
    </div>
  );
}

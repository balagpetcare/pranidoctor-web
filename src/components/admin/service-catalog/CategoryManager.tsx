"use client";

import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { cn } from "@/lib/cn";

import { TRACKS, api, inputCls, type Category } from "./catalog-shared";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

const MAX_DEPTH = 3;

function childrenOf(all: Category[], pid: string | null) {
  return all.filter((c) => c.parentId === pid).sort((a, b) => a.sortOrder - b.sortOrder);
}
function depthOf(all: Category[], c: Category): number {
  let d = 1;
  for (let p = c.parentId; p; d += 1) p = all.find((x) => x.id === p)?.parentId ?? null;
  return d;
}

type Edit = { id: string | null; parentId: string | null; nameBn: string; speciesTrack: string; isActive: boolean };

export function CategoryManager() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      setCategories((await api<{ categories: Category[] }>("/api/admin/catalog/categories")).categories);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "লোড করা যায়নি");
      setCategories([]);
    }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  const setMsg = (m: string | null) => { if (m) toast.error(m); };
  const onChanged = () => { void reload(); };

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      toast.success("সম্পন্ন হয়েছে।");
      onChanged();
      setEdit(null);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "কাজটি সম্পন্ন হয়নি");
    } finally {
      setBusy(false);
    }
  }

  const save = () => {
    if (!edit) return;
    const name = edit.nameBn.trim();
    if (name.length < 2) return setMsg("নাম লিখুন।");
    return run(() =>
      edit.id
        ? api(`/api/admin/catalog/categories/${edit.id}`, "PATCH", { nameBn: name, isActive: edit.isActive, ...(edit.parentId === null ? { speciesTrack: edit.speciesTrack || null } : {}) })
        : api("/api/admin/catalog/categories", "POST", { nameBn: name, parentId: edit.parentId, isActive: edit.isActive, ...(edit.parentId === null && edit.speciesTrack ? { speciesTrack: edit.speciesTrack } : {}) }),
    );
  };

  if (categories === null) return <AdminLoadingState />;

  const node = (c: Category) => {
    const kids = childrenOf(categories, c.id);
    const d = depthOf(categories, c);
    return (
      <li key={c.id}>
        <div className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800", !c.isActive && "opacity-50")}>
          <span className="min-w-0 flex-1 truncate text-sm">{c.nameBn}</span>
          {c.speciesTrack && <AdminBadge variant="info">{TRACKS[c.speciesTrack] ?? c.speciesTrack}</AdminBadge>}
          <span className="text-xs text-zinc-500">{c.itemCount.toLocaleString("bn-BD")} সেবা</span>
          <AdminRowActions>
            {d < MAX_DEPTH && <AdminIconButton icon={Plus} tone="success" label="উপ-ক্যাটাগরি যোগ" onClick={() => setEdit({ id: null, parentId: c.id, nameBn: "", speciesTrack: "", isActive: true })} />}
            <AdminIconButton icon={Pencil} tone="primary" label="সম্পাদনা" onClick={() => setEdit({ id: c.id, parentId: c.parentId, nameBn: c.nameBn, speciesTrack: c.speciesTrack ?? "", isActive: c.isActive })} />
            <AdminIconButton icon={Trash2} tone="danger" label="মুছুন" disabled={busy} onClick={async () => { if (await adminConfirm(`“${c.nameBn}” মুছবেন?`)) void run(() => api(`/api/admin/catalog/categories/${c.id}`, "DELETE")); }} />
          </AdminRowActions>
        </div>
        {kids.length > 0 && <ul className="ml-5 border-l border-zinc-200 pl-2 dark:border-zinc-700">{kids.map(node)}</ul>}
      </li>
    );
  };

  return (
    <div className="space-y-4" lang="bn">
      <AdminPageHeader
        title="ক্যাটাগরি ব্যবস্থাপনা"
        description="প্রাণীর ধরন → উপ-ক্যাটাগরি (সর্বোচ্চ ৩ স্তর)"
        actions={<Link href="/admin/service-catalog" className="pd-larkon-btn pd-larkon-btn--outline"><ArrowLeft className="size-4" />সেবা ক্যাটালগে ফিরুন</Link>}
      />
      <div className="max-w-3xl space-y-4 rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4 sm:p-6">
        <button type="button" className="pd-larkon-btn pd-larkon-btn--primary" onClick={() => setEdit({ id: null, parentId: null, nameBn: "", speciesTrack: "cattle_goat", isActive: true })}>+ নতুন মূল ক্যাটাগরি</button>
        {edit && (
          <div className="space-y-2 rounded-lg border border-orange-200 bg-orange-50/50 p-3 dark:border-orange-900 dark:bg-orange-950/20">
            <p className="text-sm font-medium">
              {edit.id ? "ক্যাটাগরি সম্পাদনা" : edit.parentId ? `“${categories.find((c) => c.id === edit.parentId)?.nameBn}”-এর নিচে নতুন` : "নতুন মূল ক্যাটাগরি"}
            </p>
            <input className={inputCls} value={edit.nameBn} maxLength={80} autoFocus placeholder="নাম" onChange={(e) => setEdit({ ...edit, nameBn: e.target.value })} />
            {edit.parentId === null && (
              <label className="block text-sm">প্রাণী-ট্র্যাক (সেবাদাতার প্রাণী-ফিল্টারে ব্যবহৃত)
                <select className={inputCls} value={edit.speciesTrack} onChange={(e) => setEdit({ ...edit, speciesTrack: e.target.value })}>
                  <option value="">— নেই —</option>
                  {Object.entries(TRACKS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
            )}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} />সক্রিয়</label>
            <div className="flex gap-2">
              <button type="button" className="pd-larkon-btn pd-larkon-btn--primary" disabled={busy} onClick={() => void save()}>সংরক্ষণ</button>
              <button type="button" className="pd-larkon-btn pd-larkon-btn--outline" onClick={() => setEdit(null)}>বাতিল</button>
            </div>
          </div>
        )}
        <ul className="space-y-0.5">{childrenOf(categories, null).map(node)}</ul>
        {categories.length === 0 && <p className="text-sm text-zinc-500">কোনো ক্যাটাগরি নেই।</p>}
      </div>
    </div>
  );
}

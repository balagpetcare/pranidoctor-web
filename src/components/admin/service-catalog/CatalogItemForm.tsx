"use client";

import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { RichTextEditor } from "@/components/admin/rich-text";
import { cn } from "@/lib/cn";
import { MAX_DESCRIPTION_PLAIN_CHARS, richHtmlToPlain } from "@/lib/rich-text-plain";

import {
  ALL_MODE_LABELS, KINDS, MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS, MODES, MODE_RULE_HINT_BN, TYPES, api, inputCls, modeAllowedForType, probeVideoSeconds,
  uploadServiceVideo, type Category, type Detail,
} from "./catalog-shared";

type Tab = "general" | "category" | "price" | "media" | "content";
const TABS: { id: Tab; label: string }[] = [
  { id: "general", label: "সাধারণ" },
  { id: "category", label: "ক্যাটাগরি ও সেবাদাতা" },
  { id: "price", label: "দাম ও সময়" },
  { id: "media", label: "ছবি ও ভিডিও" },
  { id: "content", label: "বিবরণ" },
];

type Form = {
  key: string; titleBn: string; type: string; mode: string; isActive: boolean;
  providerKinds: string[]; categoryIds: string[];
  min: string; max: string; duration: string;
  description: string; includes: string[];
};
const EMPTY: Form = {
  key: "", titleBn: "", type: "TREATMENT", mode: "HOME_VISIT", isActive: true,
  providerKinds: ["DOCTOR"], categoryIds: [], min: "", max: "", duration: "", description: "", includes: [],
};

const toggle = (a: string[], v: string) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
const numOrNull = (v: string) => (v.trim() === "" ? null : Number(v));

function depthOf(c: Category, all: Category[]): number {
  let d = 0;
  for (let p = c.parentId; p; d += 1) p = all.find((x) => x.id === p)?.parentId ?? null;
  return d;
}
function orderTree(all: Category[]): Category[] {
  const out: Category[] = [];
  const walk = (pid: string | null) => {
    for (const c of all.filter((x) => x.parentId === pid)) {
      out.push(c);
      walk(c.id);
    }
  };
  walk(null);
  return out;
}

export const CATALOG_HOME = "/admin/service-catalog";

/** Full-page create/edit form for one catalog service (replaces the old side drawer). */
export function CatalogItemForm({ itemId }: Readonly<{ itemId: string | null }>) {
  const router = useRouter();
  const search = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const id = itemId;
  const [tab, setTab] = useState<Tab>(search.get("tab") === "media" && itemId ? "media" : "general");
  const [form, setForm] = useState<Form>(EMPTY);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(Boolean(itemId));
  const [busy, setBusy] = useState(false);
  const [vidPct, setVidPct] = useState<number | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [incDraft, setIncDraft] = useState("");
  const imgRef = useRef<HTMLInputElement>(null);
  const vidRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async (itemKey: string) => {
    const d = await api<Detail>(`/api/admin/catalog/items/${itemKey}`);
    setDetail(d);
    setForm({
      key: d.key, titleBn: d.titleBn, type: d.type, mode: d.mode, isActive: d.isActive,
      providerKinds: d.providerKinds, categoryIds: d.categoryIds,
      min: d.minPriceBdt?.toString() ?? "", max: d.maxPriceBdt?.toString() ?? "",
      duration: d.suggestedDurationMinutes?.toString() ?? "",
      description: d.description ?? "", includes: d.includes,
    });
    return d;
  }, []);

  useEffect(() => {
    api<{ categories: Category[] }>("/api/admin/catalog/categories").then((d) => setCategories(d.categories)).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!itemId) return;
    load(itemId).catch((e) => toast.error(e instanceof Error ? e.message : "লোড করা যায়নি")).finally(() => setLoading(false));
  }, [itemId, load]);

  // Poll while the default video is still being transcoded.
  const processing = detail?.media.some((m) => m.video && !["READY", "FAILED"].includes(m.video.status));
  useEffect(() => {
    if (!processing || !id) return;
    const t = setInterval(() => void load(id).catch(() => undefined), 4000);
    return () => clearInterval(t);
  }, [processing, id, load]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const flash = (text: string, ok = false) => (ok ? toast.success(text) : toast.error(text));

  async function save() {
    if (form.titleBn.trim().length < 3) return flash("সেবার নাম লিখুন (কমপক্ষে ৩ অক্ষর)।"), setTab("general");
    if (form.providerKinds.length === 0) return flash("অন্তত একটি সেবাদাতার ধরন বেছে নিন।"), setTab("category");
    if (form.categoryIds.length === 0) return flash("অন্তত একটি ক্যাটাগরি বেছে নিন।"), setTab("category");
    const min = numOrNull(form.min);
    const max = numOrNull(form.max);
    if (min !== null && max !== null && min > max) return flash("সর্বনিম্ন দাম সর্বোচ্চের বেশি হতে পারে না।"), setTab("price");
    const body = {
      titleBn: form.titleBn.trim(), type: form.type, mode: form.mode, isActive: form.isActive,
      providerKinds: form.providerKinds, categoryIds: form.categoryIds,
      minPriceBdt: min, maxPriceBdt: max, suggestedDurationMinutes: numOrNull(form.duration),
      description: form.description.trim() || null, includes: form.includes,
    };
    setBusy(true);
    try {
      if (id) {
        await api(`/api/admin/catalog/items/${id}`, "PATCH", body);
        await load(id);
        flash("সংরক্ষিত হয়েছে।", true);
      } else {
        const out = await api<{ id: string }>("/api/admin/catalog/items", "POST", { ...body, ...(form.key.trim() ? { key: form.key.trim() } : {}) });
        toast.success("সেবা তৈরি হয়েছে — এবার ডিফল্ট ছবি ও ভিডিও যোগ করুন।");
        router.replace(`${CATALOG_HOME}/${out.id}/edit?tab=media`);
      }
    } catch (e) {
      flash(e instanceof Error ? e.message : "সংরক্ষণ করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  async function run<T>(fn: () => Promise<T>, ok?: string) {
    setBusy(true);
    try {
      await fn();
      if (id) await load(id);
      if (ok) flash(ok, true);
    } catch (e) {
      flash(e instanceof Error ? e.message : "কাজটি সম্পন্ন হয়নি");
    } finally {
      setBusy(false);
    }
  }

  async function addImages(files: FileList | null) {
    if (!files || !id) return;
    for (const f of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", f);
      await run(async () => {
        const { adminFetch } = await import("@/lib/admin/admin-fetch");
        const { readAdminJson } = await import("@/lib/admin/read-admin-json");
        await readAdminJson(await adminFetch(`/api/admin/catalog/items/${id}/images`, { method: "POST", body: fd }));
      });
    }
    if (imgRef.current) imgRef.current.value = "";
  }

  async function addVideo(file: File | undefined) {
    if (!file || !id) return;
    if (file.size > MAX_VIDEO_BYTES) return flash("ভিডিও সর্বোচ্চ ২০০ MB হতে পারবে।");
    const sec = await probeVideoSeconds(file);
    if (sec !== null && sec > MAX_VIDEO_SECONDS + 1) return flash(`ভিডিও সর্বোচ্চ ${MAX_VIDEO_SECONDS / 60} মিনিটের হতে পারবে (আপনার ভিডিও ${Math.round(sec)} সেকেন্ড)।`);
    setVidPct(0);
    await run(async () => {
      const assetId = await uploadServiceVideo(file, setVidPct);
      await api(`/api/admin/catalog/items/${id}/video`, "POST", { mediaAssetId: assetId });
    }, "ভিডিও আপলোড হয়েছে — প্রসেসিং শেষ হলে গ্রাহকরা দেখতে পাবেন।");
    setVidPct(null);
    if (vidRef.current) vidRef.current.value = "";
  }

  async function showPreview(assetId: string) {
    try {
      const r = await api<{ url: string }>(`/api/admin/catalog/video-preview/${assetId}`);
      setPreview(r.url);
    } catch (e) {
      flash(e instanceof Error ? e.message : "প্রিভিউ খোলা যায়নি");
    }
  }

  const tree = orderTree(categories);
  const images = detail?.media.filter((m) => m.kind === "IMAGE") ?? [];
  const video = detail?.media.find((m) => m.kind === "VIDEO");

  return (
    <div className="space-y-4" lang="bn">
      <AdminPageHeader
        title={id ? "সেবা সম্পাদনা" : "নতুন সেবা"}
        description={detail ? `${detail.titleBn} · ব্যবহার করছেন ${detail.usedBy.toLocaleString("bn-BD")} জন সেবাদাতা` : "ক্যাটালগে নতুন সেবা যোগ করুন"}
        actions={
          <div className="flex gap-2">
            <Link href={CATALOG_HOME} className="pd-larkon-btn pd-larkon-btn--outline"><ArrowLeft className="size-4" />তালিকায় ফিরুন</Link>
            <button type="button" className="pd-larkon-btn pd-larkon-btn--primary" disabled={busy} onClick={() => void save()}><Save className="size-4" />{id ? "সংরক্ষণ করুন" : "তৈরি করুন"}</button>
          </div>
        }
      />
      <div className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4 sm:p-6">
      {loading ? <AdminLoadingState /> : (
        <div className="space-y-4">
          <div className="flex gap-1 overflow-x-auto border-b border-zinc-200 dark:border-zinc-700" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id} type="button" role="tab" aria-selected={tab === t.id}
                disabled={t.id === "media" && !id}
                title={t.id === "media" && !id ? "আগে সেবাটি তৈরি করুন" : undefined}
                onClick={() => setTab(t.id)}
                className={cn("whitespace-nowrap border-b-2 px-3 py-2 text-sm disabled:opacity-40",
                  tab === t.id ? "border-orange-500 font-medium text-orange-600" : "border-transparent text-zinc-600 dark:text-zinc-300")}
              >{t.label}</button>
            ))}
          </div>

          {tab === "general" && (
            <div className="space-y-3">
              <label className="block text-sm">সেবার নাম *
                <input className={inputCls} value={form.titleBn} maxLength={120} onChange={(e) => set("titleBn", e.target.value)} placeholder="যেমন: গরুর সাধারণ চিকিৎসা" />
              </label>
              {!id && (
                <label className="block text-sm">কোড (ঐচ্ছিক — খালি রাখলে স্বয়ংক্রিয়)
                  <input className={inputCls} value={form.key} maxLength={64} onChange={(e) => set("key", e.target.value)} placeholder="cow_general_treatment" />
                </label>
              )}
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm">ধরন
                  <select className={inputCls} value={form.type} onChange={(e) => { const t = e.target.value; set("type", t); if (form.mode in MODES && !modeAllowedForType(t, form.mode)) set("mode", "HOME_VISIT"); }}>
                    {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <label className="block text-sm">সেবা পদ্ধতি
                  <select className={inputCls} value={form.mode} onChange={(e) => set("mode", e.target.value)}>
                    {!(form.mode in MODES) && <option value={form.mode} disabled>{ALL_MODE_LABELS[form.mode] ?? form.mode}</option>}
                    {Object.entries(MODES).map(([k, v]) => <option key={k} value={k} disabled={!modeAllowedForType(form.type, k)}>{v}</option>)}
                  </select>
                  {!(form.mode in MODES) && <span className="mt-1 block text-xs text-amber-600">এই পদ্ধতি আর চালু নেই — সংরক্ষণের আগে নতুন একটি বেছে নিন।</span>}
                  {form.type !== "CONSULTATION" && <span className="mt-1 block text-xs text-zinc-500">{MODE_RULE_HINT_BN}</span>}
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
                সক্রিয় (সেবাদাতারা ক্যাটালগ থেকে বেছে নিতে পারবেন)
              </label>
              {id && detail?.archived && <AdminBadge variant="warning">আর্কাইভ করা</AdminBadge>}
            </div>
          )}

          {tab === "category" && (
            <div className="space-y-4">
              <fieldset>
                <legend className="mb-1 text-sm font-medium">কে এই সেবা দিতে পারবে *</legend>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(KINDS).map(([k, v]) => (
                    <label key={k} className="flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-600">
                      <input type="checkbox" checked={form.providerKinds.includes(k)} onChange={() => set("providerKinds", toggle(form.providerKinds, k))} />{v}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-1 text-sm font-medium">ক্যাটাগরি * (একাধিক বেছে নেওয়া যাবে)</legend>
                <div className="max-h-72 space-y-0.5 overflow-y-auto rounded-lg border border-zinc-200 p-2 dark:border-zinc-700">
                  {tree.map((c) => (
                    <label key={c.id} className={cn("flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800", !c.isActive && "opacity-50")} style={{ paddingLeft: 8 + depthOf(c, categories) * 18 }}>
                      <input type="checkbox" checked={form.categoryIds.includes(c.id)} onChange={() => set("categoryIds", toggle(form.categoryIds, c.id))} />
                      {c.nameBn}
                    </label>
                  ))}
                  {tree.length === 0 && <p className="p-2 text-sm text-zinc-500">কোনো ক্যাটাগরি নেই — “ক্যাটাগরি” বাটন থেকে যোগ করুন।</p>}
                </div>
              </fieldset>
            </div>
          )}

          {tab === "price" && (
            <div className="grid grid-cols-3 gap-3">
              <label className="text-sm">সর্বনিম্ন দাম (৳)<input type="number" min={0} className={inputCls} value={form.min} onChange={(e) => set("min", e.target.value)} /></label>
              <label className="text-sm">সর্বোচ্চ দাম (৳)<input type="number" min={0} className={inputCls} value={form.max} onChange={(e) => set("max", e.target.value)} /></label>
              <label className="text-sm">সময় (মিনিট)<input type="number" min={5} className={inputCls} value={form.duration} onChange={(e) => set("duration", e.target.value)} /></label>
              <p className="col-span-3 text-xs text-zinc-500">সেবাদাতা এই সীমার মধ্যে নিজের দাম ঠিক করবেন। খালি রাখলে সীমা নেই।</p>
            </div>
          )}

          {(tab === "content" || tab === "media" || tab === "price") && (
            <section className="mb-5 space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
              <h3 className="text-sm font-semibold">ডিফল্ট সেবার প্রিভিউ</h3>
              {images[0]?.url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={images[0].url} alt="" className="h-36 w-full rounded-lg object-cover sm:max-w-sm" />
              )}
              <p className="font-medium">{form.titleBn || "সেবার নাম"}</p>
              <p className="whitespace-pre-line text-sm text-zinc-600 dark:text-zinc-300">
                {richHtmlToPlain(form.description) || "বিবরণ যোগ করলে এখানে দেখা যাবে।"}
              </p>
              {form.includes.length > 0 && <ul className="list-disc pl-5 text-sm">
                {form.includes.map((x) => <li key={x}>{x}</li>)}
              </ul>}
              {form.duration && <p className="text-sm">সময়কাল {form.duration} মিনিট</p>}
              <p className="text-xs text-zinc-500">সেবাদাতা নিজস্ব বিবরণ ও ফি নির্ধারণ করতে পারবেন। প্রকাশের আগে প্রযোজ্য পরিবর্তন পর্যালোচনা করা হবে।</p>
            </section>
          )}

          {tab === "content" && (
            <div className="space-y-3">
              <RichTextEditor
                label="ডিফল্ট বিবরণ"
                labelHint={` (সর্বোচ্চ ${MAX_DESCRIPTION_PLAIN_CHARS.toLocaleString("bn-BD")} অক্ষর — এখন ${richHtmlToPlain(form.description).length.toLocaleString("bn-BD")})`}
                value={form.description}
                onChange={(html) => set("description", html)}
                placeholder="সেবাটি কী, কখন লাগে, কী কী করা হয় — এখানে লিখুন"
                minHeightClass="min-h-[10rem]"
              />
              {richHtmlToPlain(form.description).length > MAX_DESCRIPTION_PLAIN_CHARS && (<p className="text-xs text-red-600">বিবরণ অনেক বড় — সংক্ষিপ্ত করুন।</p>)}
              <div>
                <p className="mb-1 text-sm">সেবায় যা যা থাকছে (সর্বোচ্চ ১০টি)</p>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {form.includes.map((x) => (
                    <span key={x} className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-xs dark:bg-zinc-800">
                      {x}<button type="button" aria-label={`${x} মুছুন`} onClick={() => set("includes", form.includes.filter((i) => i !== x))}>×</button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input className={inputCls} value={incDraft} maxLength={80} onChange={(e) => setIncDraft(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); const v = incDraft.trim(); if (v && form.includes.length < 10 && !form.includes.includes(v)) { set("includes", [...form.includes, v]); setIncDraft(""); } } }}
                    placeholder="যেমন: ফলো-আপ পরামর্শ — Enter চাপুন" />
                </div>
              </div>
              <p className="text-xs text-zinc-500">সেবাদাতা নিজে বদলাতে না চাইলে এই বিবরণই গ্রাহক দেখবেন। বদলালে তা অনুমোদনের জন্য আপনার কাছে আসবে।</p>
            </div>
          )}

          {tab === "media" && id && (
            <div className="space-y-5">
              <section>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-medium">ডিফল্ট ছবি ({images.length.toLocaleString("bn-BD")}/৮)</h3>
                  <button type="button" className="pd-larkon-btn pd-larkon-btn--outline" disabled={busy || images.length >= 8} onClick={() => imgRef.current?.click()}>ছবি যোগ করুন</button>
                  <input ref={imgRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => void addImages(e.target.files)} />
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {images.map((m) => (
                    <figure key={m.id} className="group relative overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {m.url && <img src={m.url} alt="" className="aspect-square w-full object-cover" />}
                      {m.isCover && <span className="absolute left-1 top-1 rounded bg-orange-500 px-1.5 text-[10px] text-white">কভার</span>}
                      <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-black/60 p-1 text-[11px] text-white opacity-0 transition group-hover:opacity-100">
                        {!m.isCover && <button type="button" onClick={() => void run(() => api(`/api/admin/catalog/items/${id}/media/${m.id}/cover`, "POST"))}>কভার করুন</button>}
                        <button type="button" onClick={() => void run(() => api(`/api/admin/catalog/items/${id}/media/${m.id}`, "DELETE"))}>মুছুন</button>
                      </div>
                    </figure>
                  ))}
                  {images.length === 0 && <p className="col-span-full text-sm text-zinc-500">কোনো ছবি নেই। সেবাদাতা নিজে ছবি না দিলে এই ছবিগুলো গ্রাহককে দেখানো হবে।</p>}
                </div>
              </section>

              <section>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-medium">ডিফল্ট ভিডিও (সর্বোচ্চ ৩ মিনিট)</h3>
                  <button type="button" className="pd-larkon-btn pd-larkon-btn--outline" disabled={busy} onClick={() => vidRef.current?.click()}>{video ? "ভিডিও বদলান" : "ভিডিও আপলোড"}</button>
                  <input ref={vidRef} type="file" accept="video/mp4,video/quicktime,video/webm" hidden onChange={(e) => void addVideo(e.target.files?.[0])} />
                </div>
                {vidPct !== null && (
                  <div className="mb-2" aria-live="polite">
                    <div className="h-2 overflow-hidden rounded bg-zinc-200 dark:bg-zinc-700"><div className="h-full bg-orange-500 transition-all" style={{ width: `${vidPct}%` }} /></div>
                    <p className="mt-1 text-xs text-zinc-500">আপলোড হচ্ছে… {vidPct.toLocaleString("bn-BD")}%</p>
                  </div>
                )}
                {video?.video && (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-700">
                    <AdminBadge variant={video.video.status === "READY" ? "success" : video.video.status === "FAILED" ? "danger" : "warning"}>
                      {video.video.status === "READY" ? "প্রস্তুত (HLS)" : video.video.status === "FAILED" ? "ব্যর্থ" : `প্রসেসিং ${video.video.progress}%`}
                    </AdminBadge>
                    {video.video.durationSec !== null && <span>{video.video.durationSec.toLocaleString("bn-BD")} সেকেন্ড</span>}
                    {video.video.error && <span className="text-red-600">{video.video.error === "VIDEO_TOO_LONG" ? "ভিডিও ৩ মিনিটের বেশি" : "ভিডিও প্রসেস করা যায়নি"}</span>}
                    <span className="ml-auto flex gap-2">
                      {video.video.status === "READY" && <button type="button" className="pd-larkon-btn pd-larkon-btn--outline" onClick={() => void showPreview(video.video!.assetId)}>দেখুন</button>}
                      <button type="button" className="pd-larkon-btn pd-larkon-btn--outline" onClick={() => void run(() => api(`/api/admin/catalog/items/${id}/media/${video.id}`, "DELETE"))}>মুছুন</button>
                    </span>
                  </div>
                )}
                {preview && <video src={preview} controls className="mt-2 w-full rounded-lg bg-black" />}
                {!video && vidPct === null && <p className="text-sm text-zinc-500">ভিডিও নেই। MP4/MOV/WebM, সর্বোচ্চ ২০০ MB — সার্ভারে ffmpeg দিয়ে HLS-এ রূপান্তর হবে।</p>}
              </section>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
}

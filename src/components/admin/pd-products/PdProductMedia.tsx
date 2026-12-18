"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { ArrowLeft, ArrowRight, FileText, Film, ImagePlus, Star, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { uploadAdminSemenFileWithProgress } from "@/lib/admin-semen/semen-media-upload";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { JSON_HEADERS, bnDigits, usePdMedia, type PdMedia } from "./pd-shared";

type Kind = PdMedia["kind"];
const MB = 1024 * 1024;
const RULES: Record<Kind, { purpose: string; maxMb: number; label: string }> = {
  IMAGE: { purpose: "ADMIN_PD_PRODUCT_IMAGE", maxMb: 5, label: "ছবি" },
  VIDEO: { purpose: "ADMIN_PD_PRODUCT_VIDEO", maxMb: 80, label: "ভিডিও" },
  DOCUMENT: { purpose: "ADMIN_PD_PRODUCT_DOCUMENT", maxMb: 8, label: "ডকুমেন্ট" },
};
const ACCEPT = "image/jpeg,image/png,image/webp,video/mp4,video/webm,application/pdf";

function kindOf(f: File): Kind | null {
  if (/^image\/(jpeg|png|webp)$/.test(f.type)) return "IMAGE";
  if (/^video\/(mp4|webm)$/.test(f.type)) return "VIDEO";
  if (f.type === "application/pdf") return "DOCUMENT";
  return null;
}
const sizeLabel = (b: number | null): string => (b === null ? "" : b >= MB ? `${bnDigits((b / MB).toFixed(1))} MB` : `${bnDigits(Math.max(1, Math.round(b / 1024)))} KB`);

type Job = { name: string; percent: number; error?: string };

/** Photos, videos and documents of one product: upload many at once, caption, order, pick the cover. Saved immediately (no "Save" bar). */
export function PdProductMedia({ code }: Readonly<{ code: string }>) {
  const { items, setItems, error, reload } = usePdMedia(code);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const base = `/api/admin/pd-products/${encodeURIComponent(code)}/media`;

  async function send(method: "POST" | "PUT", body: unknown): Promise<PdMedia[]> {
    const r = await readAdminJson<{ items: PdMedia[] }>(await adminFetch(base, { method, headers: JSON_HEADERS, body: JSON.stringify(body) }));
    setItems(r.items);
    return r.items;
  }

  async function upload(files: File[]) {
    const ok: { file: File; kind: Kind }[] = [];
    for (const f of files) {
      const kind = kindOf(f);
      if (!kind) toast.error(`${f.name}: শুধু JPG/PNG/WebP ছবি, MP4/WebM ভিডিও বা PDF দিন`);
      else if (f.size > RULES[kind].maxMb * MB) toast.error(`${f.name}: ${RULES[kind].label} ${bnDigits(RULES[kind].maxMb)} MB-এর বেশি হতে পারবে না`);
      else ok.push({ file: f, kind });
    }
    if (ok.length === 0) return;
    setBusy(true);
    setJobs(ok.map((o) => ({ name: o.file.name, percent: 0 })));
    let done = 0;
    for (let i = 0; i < ok.length; i++) {
      const { file, kind } = ok[i]!;
      try {
        const up = await uploadAdminSemenFileWithProgress({
          file,
          fileName: file.name,
          purpose: RULES[kind].purpose,
          onProgress: (percent) => setJobs((j) => j.map((x, k) => (k === i ? { ...x, percent } : x))),
        });
        await send("POST", { kind, fileId: up.fileId, titleBn: file.name.replace(/\.[^.]+$/, "").slice(0, 80) });
        done += 1;
        setJobs((j) => j.map((x, k) => (k === i ? { ...x, percent: 100 } : x)));
      } catch (e) {
        const message = e instanceof Error ? e.message : "আপলোড ব্যর্থ";
        setJobs((j) => j.map((x, k) => (k === i ? { ...x, error: message } : x)));
        toast.error(`${file.name}: ${message}`);
      }
    }
    setBusy(false);
    if (done > 0) toast.success(`${bnDigits(done)}টি ফাইল যোগ হয়েছে`);
    setTimeout(() => setJobs((j) => j.filter((x) => x.error)), 1500);
  }

  async function run(fn: () => Promise<unknown>, fail = "হয়নি") {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : fail);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  const move = (id: string, by: -1 | 1) => {
    if (!items) return;
    const ids = items.map((m) => m.id);
    const i = ids.indexOf(id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    void run(() => send("PUT", { order: ids }));
  };
  const saveText = (m: PdMedia, patch: { titleBn?: string; captionBn?: string }) => {
    if ((patch.titleBn ?? m.titleBn ?? "") === (m.titleBn ?? "") && (patch.captionBn ?? m.captionBn ?? "") === (m.captionBn ?? "")) return;
    void run(() => send("PUT", { items: [{ id: m.id, ...patch }] }));
  };
  const remove = async (m: PdMedia) => {
    if (!(await adminConfirm({ title: "ফাইল সরাবেন?", message: `“${m.titleBn ?? "এই ফাইল"}” পণ্য থেকে সরানো হবে; খামারির অ্যাপেও আর দেখাবে না।`, confirmLabel: "সরান", danger: true }))) return;
    await run(async () => {
      const r = await readAdminJson<{ items: PdMedia[] }>(await adminFetch(`${base}?mediaId=${encodeURIComponent(m.id)}`, { method: "DELETE" }));
      setItems(r.items);
    }, "সরানো যায়নি");
  };

  const photos = items?.filter((m) => m.kind === "IMAGE").length ?? 0;
  return (
    <AdminFormSection title="ছবি, ভিডিও ও ডকুমেন্ট" description="এখানে দেওয়া ফাইল খামারির অ্যাপে পণ্যের পাতায় দেখায়। প্রথম ছবি বা ★ দেওয়া ছবিটি কভার। আপলোড ও সব বদল সঙ্গে সঙ্গে সংরক্ষিত হয় — নিচের “সংরক্ষণ” বারের দরকার নেই।">
      <div
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!busy) void upload([...e.dataTransfer.files]);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${drag ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)]" : "border-[var(--pd-admin-border)] hover:bg-[var(--pd-admin-primary-soft)]/50"} ${busy ? "pointer-events-none opacity-70" : ""}`}
      >
        <UploadCloud className="size-9 text-[#ff6c2f]" aria-hidden />
        <div className="font-medium">ফাইল এখানে টেনে আনুন, অথবা ক্লিক করে বাছুন (একসাথে অনেকগুলো)</div>
        <div className="text-xs text-[var(--pd-admin-muted)]">ছবি: JPG/PNG/WebP, ৫ MB পর্যন্ত · ভিডিও: MP4/WebM, ৮০ MB পর্যন্ত · ডকুমেন্ট (COA, লিফলেট): PDF, ৮ MB পর্যন্ত</div>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            const f = [...(e.target.files ?? [])];
            e.target.value = "";
            void upload(f);
          }}
        />
      </div>

      {jobs.length > 0 ? (
        <ul className="mt-3 space-y-2" aria-live="polite">
          {jobs.map((j, i) => (
            <li key={`${j.name}-${i}`} className="text-sm">
              <div className="flex justify-between gap-2"><span className="truncate">{j.name}</span><span className={j.error ? "text-red-600" : "tabular-nums"}>{j.error ?? `${bnDigits(j.percent)}%`}</span></div>
              <div className="h-1.5 overflow-hidden rounded bg-[var(--pd-admin-border)]"><div className={`h-full ${j.error ? "bg-red-500" : "bg-[#ff6c2f]"}`} style={{ width: `${j.error ? 100 : j.percent}%` }} /></div>
            </li>
          ))}
        </ul>
      ) : null}

      <AdminToastNotice message={error} kind="error" />
      {items && items.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-[var(--pd-admin-muted)]"><ImagePlus className="size-4" aria-hidden />এখনো কোনো ফাইল নেই। প্যাকেটের ছবি দিয়ে শুরু করুন।</p>
      ) : null}
      {items && items.length > 0 ? (
        <>
          <p className="mt-4 text-xs text-[var(--pd-admin-muted)]">{bnDigits(items.length)}টি ফাইল · {bnDigits(photos)}টি ছবি</p>
          <ul className="mt-2 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((m, i) => (
              <li key={m.id} className="overflow-hidden rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)]">
                <div className="relative aspect-[4/3] bg-black/5">
                  {m.kind === "IMAGE" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.url} alt={m.titleBn ?? "পণ্যের ছবি"} className="size-full object-cover" />
                  ) : m.kind === "VIDEO" ? (
                    <video src={m.url} controls preload="metadata" className="size-full bg-black object-contain" />
                  ) : (
                    <a href={m.url} target="_blank" rel="noreferrer" className="flex size-full flex-col items-center justify-center gap-2 text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]">
                      <FileText className="size-12" aria-hidden />
                      <span className="text-sm">PDF খুলুন</span>
                    </a>
                  )}
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
                    {m.kind === "VIDEO" ? <Film className="size-3" aria-hidden /> : m.kind === "DOCUMENT" ? <FileText className="size-3" aria-hidden /> : null}
                    {RULES[m.kind].label}{m.sizeBytes ? ` · ${sizeLabel(m.sizeBytes)}` : ""}
                  </span>
                  {m.isCover ? <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-black"><Star className="size-3" aria-hidden />কভার</span> : null}
                </div>
                <div className="space-y-2 p-3">
                  <input
                    className="w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-2.5 py-1.5 text-sm font-medium"
                    defaultValue={m.titleBn ?? ""}
                    placeholder="শিরোনাম"
                    aria-label="শিরোনাম"
                    maxLength={200}
                    onBlur={(e) => saveText(m, { titleBn: e.target.value.trim() })}
                  />
                  <input
                    className="w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-2.5 py-1.5 text-xs"
                    defaultValue={m.captionBn ?? ""}
                    placeholder="ছোট বর্ণনা (ঐচ্ছিক)"
                    aria-label="বর্ণনা"
                    maxLength={500}
                    onBlur={(e) => saveText(m, { captionBn: e.target.value.trim() })}
                  />
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex gap-1">
                      <button type="button" className="pd-larkon-action-btn" title="আগে আনুন" aria-label="আগে আনুন" disabled={busy || i === 0} onClick={() => move(m.id, -1)}><ArrowLeft className="size-4" aria-hidden /></button>
                      <button type="button" className="pd-larkon-action-btn" title="পরে নিন" aria-label="পরে নিন" disabled={busy || i === items.length - 1} onClick={() => move(m.id, 1)}><ArrowRight className="size-4" aria-hidden /></button>
                    </div>
                    <div className="flex gap-1">
                      {m.kind === "IMAGE" && !m.isCover ? (
                        <button type="button" className="pd-larkon-action-btn pd-larkon-action-btn--warning" title="কভার করুন" aria-label="কভার করুন" disabled={busy} onClick={() => void run(() => send("PUT", { coverId: m.id }))}><Star className="size-4" aria-hidden /></button>
                      ) : null}
                      <button type="button" className="pd-larkon-action-btn pd-larkon-action-btn--danger" title="সরান" aria-label="সরান" disabled={busy} onClick={() => void remove(m)}><Trash2 className="size-4" aria-hidden /></button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </AdminFormSection>
  );
}

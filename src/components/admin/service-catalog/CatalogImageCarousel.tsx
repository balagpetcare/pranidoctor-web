"use client";

import { ChevronLeft, ChevronRight, ImageOff, LoaderCircle, Maximize2 } from "lucide-react";
import { useState } from "react";

import { AdminModal } from "@/components/admin-ui/AdminModal";
import { cn } from "@/lib/cn";

import { api, type Detail, type Row } from "./catalog-shared";

/** The list response contains the cover. Fetch the full gallery only on demand. */
export function CatalogImageCarousel({ row, compact = false }: Readonly<{ row: Row; compact?: boolean }>) {
  const [urls, setUrls] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const initial = row.coverUrl ? [row.coverUrl] : [];
  const images = urls ?? initial;
  const count = urls?.length ?? Math.max(row.imageCount, initial.length);
  const current = images[index] ?? images[0];

  async function loadGallery() {
    if (urls) return urls;
    setLoading(true);
    setError(false);
    try {
      const detail = await api<Detail>(`/api/admin/catalog/items/${row.id}`);
      const gallery = detail.media.filter((m) => m.kind === "IMAGE" && m.url)
        .map((m) => m.url!);
      setUrls(gallery);
      return gallery;
    } catch {
      setError(true);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function move(direction: number) {
    const gallery = await loadGallery();
    if (gallery?.length) setIndex((i) => (i + direction + gallery.length) % gallery.length);
  }

  async function preview() {
    setOpen(true);
    await loadGallery();
  }

  const control = "inline-flex size-7 items-center justify-center rounded-md text-[var(--pd-admin-muted)] hover:bg-[var(--pd-admin-surface-hover,var(--pd-admin-border))] hover:text-[var(--pd-admin-app-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50";
  const navigation = count > 1 && (
    <div className="flex items-center justify-center gap-1" aria-label="ছবির স্লাইড">
      <button type="button" className={control} aria-label="আগের ছবি" disabled={loading} onClick={() => void move(-1)}><ChevronLeft className="size-4" /></button>
      <span className="min-w-8 text-center text-xs tabular-nums text-[var(--pd-admin-muted)]" aria-live="polite">
        {(index + 1).toLocaleString("bn-BD")}/{count.toLocaleString("bn-BD")}
      </span>
      <button type="button" className={control} aria-label="পরের ছবি" disabled={loading} onClick={() => void move(1)}><ChevronRight className="size-4" /></button>
    </div>
  );

  return (
    <div className={cn("min-w-0", compact ? "w-28" : "w-full")}>
      <div className={cn("relative flex items-center justify-center overflow-hidden rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-app-bg,var(--pd-admin-surface))]", compact ? "h-12" : "h-28 sm:h-32")}>
        {current && !failed.includes(current) ? (
          <button type="button" className="group flex size-full items-center justify-center bg-white p-1.5 focus-visible:outline-2" onClick={() => void preview()} aria-label={`${row.titleBn} ছবির প্রিভিউ`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current} alt="" loading="lazy" onError={() => setFailed((items) => [...items, current])} style={{ maxWidth: compact ? "100%" : "min(100%, 240px)" }} className="max-h-full object-contain" />
            {!compact && <Maximize2 className="absolute right-2 bottom-2 size-4 text-[var(--pd-admin-muted)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" />}
          </button>
        ) : (
          <div className="flex items-center gap-2 text-[var(--pd-admin-muted)]">
            <ImageOff className="size-4" aria-hidden />
            {!compact && <span className="text-xs">{current ? "ছবি লোড হয়নি" : "ডিফল্ট ছবি নেই"}</span>}
            {current && <button type="button" className="text-xs underline" onClick={() => setFailed((items) => items.filter((url) => url !== current))}>আবার চেষ্টা</button>}
          </div>
        )}
      </div>
      {navigation}
      {error && <button type="button" className="text-xs text-red-600 underline" onClick={() => void loadGallery()}>ছবি আবার লোড করুন</button>}
      {open && (
        <AdminModal title="সেবার ছবির প্রিভিউ" description={row.titleBn} onClose={() => setOpen(false)}>
          <div className="flex min-h-40 items-center justify-center rounded-lg bg-[var(--pd-admin-app-bg,var(--pd-admin-surface))]">
            {loading ? <LoaderCircle className="size-6 animate-spin" /> : current && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={current} alt={row.titleBn} className="max-h-[55vh] max-w-full rounded-lg object-contain" />
            )}
          </div>
          {navigation}
          {error && <button type="button" className="text-sm underline" onClick={() => void loadGallery()}>আবার চেষ্টা করুন</button>}
        </AdminModal>
      )}
    </div>
  );
}

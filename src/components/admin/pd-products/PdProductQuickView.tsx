"use client";

import { ChevronLeft, ChevronRight, FileText, ImageIcon, Pencil } from "lucide-react";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminDrawer } from "@/components/admin-ui/AdminDrawer";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";

import { StatusBadge, VetBadge } from "./PdProductsAdmin";
import { CATEGORY_BN, KIND_BN, LIST_HREF, doseSummary, fmt, usePdMedia, usePdProduct } from "./pd-shared";

function Row({ k, v }: Readonly<{ k: string; v: React.ReactNode }>) {
  return (
    <div className="flex justify-between gap-4 border-b border-[var(--pd-admin-border)] py-2 text-sm last:border-0">
      <span className="text-[var(--pd-admin-muted)]">{k}</span>
      <span className="text-right font-medium">{v}</span>
    </div>
  );
}

/** Read-only look at a product from the list: photo slider, key facts, dose, links to edit / media. */
export function PdProductQuickView({ code, onClose }: Readonly<{ code: string; onClose: () => void }>) {
  const { item } = usePdProduct(code);
  const { items: media } = usePdMedia(code);
  const [i, setI] = useState(0);
  const photos = (media ?? []).filter((m) => m.kind === "IMAGE");
  const videos = (media ?? []).filter((m) => m.kind === "VIDEO");
  const docs = (media ?? []).filter((m) => m.kind === "DOCUMENT");
  const cur = photos[Math.min(i, Math.max(0, photos.length - 1))];
  const href = `${LIST_HREF}/${encodeURIComponent(code)}`;

  return (
    <AdminDrawer
      title={item?.nameBn ?? "পণ্য"}
      description={item ? `${item.nameEn} · ${item.code}` : code}
      onClose={onClose}
      size="lg"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <AdminActionButton variant="secondary" href={`${href}#media`}>
            <ImageIcon className="mr-1 inline size-4" aria-hidden />ছবি ও ভিডিও
          </AdminActionButton>
          <AdminActionButton href={href}>
            <Pencil className="mr-1 inline size-4" aria-hidden />এডিট করুন
          </AdminActionButton>
        </div>
      }
    >
      {!item ? (
        <AdminLoadingState message="লোড হচ্ছে…" />
      ) : (
        <div className="space-y-5" lang="bn">
          <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-black/5">
            {cur ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cur.url} alt={cur.titleBn ?? item.nameBn} className="size-full object-cover" />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-2 text-[var(--pd-admin-muted)]">
                <ImageIcon className="size-10" aria-hidden />
                <span className="text-sm">এখনো কোনো ছবি নেই</span>
              </div>
            )}
            {photos.length > 1 ? (
              <>
                <button type="button" aria-label="আগের ছবি" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-1.5 text-white" onClick={() => setI((i - 1 + photos.length) % photos.length)}><ChevronLeft className="size-5" aria-hidden /></button>
                <button type="button" aria-label="পরের ছবি" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-1.5 text-white" onClick={() => setI((i + 1) % photos.length)}><ChevronRight className="size-5" aria-hidden /></button>
                <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">{fmt(Math.min(i, photos.length - 1) + 1)} / {fmt(photos.length)}</span>
              </>
            ) : null}
          </div>
          {photos.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {photos.map((m, k) => (
                <button key={m.id} type="button" onClick={() => setI(k)} aria-label={`ছবি ${fmt(k + 1)}`} className={`size-14 shrink-0 overflow-hidden rounded-lg border-2 ${k === i ? "border-[#ff6c2f]" : "border-transparent"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-1.5">
            {item.archived ? null : <StatusBadge p={item} />}
            <VetBadge p={item} />
          </div>
          {item.taglineBn ? <p className="text-sm">{item.taglineBn}</p> : null}

          <div className="rounded-xl border border-[var(--pd-admin-border)] px-4">
            <Row k="ক্যাটাগরি" v={CATEGORY_BN[item.category] ?? item.category} />
            <Row k="ধরন" v={KIND_BN[item.kind]} />
            <Row k="ডোজ" v={doseSummary(item)} />
            <Row k="পুষ্টিমান (Ca / P)" v={`${fmt(item.caPercentAsFed, 1)}% / ${fmt(item.pPercentAsFed, 1)}%`} />
            <Row k="প্যাক সাইজ" v={item.packSizesKg.length > 0 ? item.packSizesKg.map((n) => `${fmt(n)} কেজি`).join(", ") : "—"} />
            <Row k="বিক্রয় দাম" v={`৳${fmt(item.price.sellTkPerKg)}/কেজি${item.price.estimated ? " (আনুমানিক)" : ""}`} />
            <Row k="উৎপাদন খরচ" v={`৳${fmt(item.economics.landedCostTkPerKg, 1)}/কেজি`} />
            <Row k="মার্জিন" v={`${fmt(item.economics.marginPercent, 1)}%`} />
          </div>

          {videos.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">ভিডিও</h3>
              {videos.map((v) => (
                <video key={v.id} src={v.url} controls preload="metadata" className="w-full rounded-xl bg-black" />
              ))}
            </div>
          ) : null}
          {docs.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">ডকুমেন্ট</h3>
              {docs.map((d) => (
                <a key={d.id} href={d.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] px-3 py-2 text-sm hover:bg-[var(--pd-admin-primary-soft)]">
                  <FileText className="size-4 text-[#ff6c2f]" aria-hidden />{d.titleBn ?? "ডকুমেন্ট"}
                </a>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </AdminDrawer>
  );
}

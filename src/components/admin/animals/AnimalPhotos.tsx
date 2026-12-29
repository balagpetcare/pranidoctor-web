"use client";

import { ImageOff } from "lucide-react";
import { useState } from "react";

import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { LoadingRows, MoreButton, useRecordPages } from "@/components/admin/customers/CustomerRecords";
import { useCustomerFormat } from "@/components/admin/customers/customer-ui";

import type { PhotoRow } from "./animal-api";

export function PhotoTile({ url, angle, at }: Readonly<{ url: string | null; angle: string; at: string }>) {
  const f = useCustomerFormat();
  const [broken, setBroken] = useState(false);
  const label = f.code(angle);
  return (
    <figure className="min-w-0">
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-[var(--pd-admin-app-bg)] text-[var(--pd-admin-muted)]">
        {url && !broken ? (
          <a href={url} target="_blank" rel="noreferrer" className="block h-full w-full focus-visible:outline-2 focus-visible:outline-[#ff6c2f]">
            {/* Authenticated same-origin file endpoint; next/image cannot fetch it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={f.pick(`প্রাণীর ছবি: ${label}`, `Animal photo: ${label}`)} loading="lazy" className="h-full w-full object-cover" onError={() => setBroken(true)} />
          </a>
        ) : (
          <span className="flex flex-col items-center gap-1 text-xs"><ImageOff className="size-5" aria-hidden />{f.pick("ছবি পাওয়া যায়নি", "Photo not found")}</span>
        )}
      </div>
      <figcaption className="mt-1.5 flex flex-wrap justify-between gap-x-2 text-xs text-[var(--pd-admin-muted)]">
        <span className="font-medium text-[var(--pd-admin-app-fg)]">{label}</span>
        <time dateTime={at}>{f.date(at)}</time>
      </figcaption>
    </figure>
  );
}

export function AnimalPhotos({ animalId }: Readonly<{ animalId: string }>) {
  const { pick } = useCustomerFormat();
  const { data, error, busy, more, retry } = useRecordPages<{ rows: PhotoRow[]; next: string | null }>(`animals/${animalId}/records/photos`);
  return (
    <AdminCard flush title={pick("সব ছবি", "All photos")} subtitle={pick("নতুন থেকে পুরোনো। বড় করে দেখতে ছবিতে চাপুন।", "Newest first. Select a photo to open it in full.")}>
      {error && !data ? (
        <div className="p-5"><AdminErrorState message={error} onRetry={retry} /></div>
      ) : !data ? (
        <LoadingRows />
      ) : data.rows.length === 0 ? (
        <p className="px-6 py-8 text-center text-sm text-[var(--pd-admin-muted)]">{pick("কোনো ছবি নেই", "No photos")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 xl:grid-cols-4">
          {data.rows.map((p) => <PhotoTile key={p.id} url={p.url} angle={p.angle} at={p.at} />)}
        </div>
      )}
      {data && error ? <AdminErrorState message={error} /> : null}
      {data?.next ? <MoreButton busy={busy} onClick={() => void more()} /> : null}
    </AdminCard>
  );
}

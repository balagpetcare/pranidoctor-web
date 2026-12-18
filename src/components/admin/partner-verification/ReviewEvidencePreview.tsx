"use client";

import { useId, useRef, useState } from "react";
import { ExternalLink, FileText, Maximize2, X } from "lucide-react";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

export function ReviewEvidencePreview({ fileId, mime, name }: {
  fileId: string; mime: string | null; name: string;
}) {
  const { pick } = useAdminI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const url = `/api/admin/uploads/${encodeURIComponent(fileId)}`;
  const isImage = mime?.startsWith("image/");
  const isPdf = mime === "application/pdf";
  return <>
    <button ref={trigger} type="button" onClick={() => {
      setFailed(false);
      setOpen(true);
      dialog.current?.showModal();
    }} aria-label={pick("প্রমাণপত্র বড় করে দেখুন", "Enlarge evidence") + " · " + name}
      className="group relative flex h-32 w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-app-bg)] focus-visible:outline-2 focus-visible:outline-offset-2">
      {isImage && !failed ? (
        // Authenticated same-origin file endpoint.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" onError={() => setFailed(true)} className="h-full w-full object-contain" />
      ) : <span className="flex items-center gap-2 text-sm text-[var(--pd-admin-muted)]">
        <FileText size={20} aria-hidden />{isPdf ? "PDF" : pick("ফাইল", "File")}
      </span>}
      <span className="absolute bottom-2 right-2 rounded-md bg-[var(--pd-admin-surface)] p-1.5 text-[var(--pd-admin-app-fg)]">
        <Maximize2 size={16} aria-hidden />
      </span>
    </button>
    <dialog ref={dialog} aria-labelledby={titleId} onClose={() => { setOpen(false); trigger.current?.focus(); }}
      className="m-auto max-h-[90vh] w-[min(94vw,72rem)] max-w-none overflow-auto rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4 text-[var(--pd-admin-app-fg)] shadow-xl backdrop:bg-black/60">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 id={titleId} className="min-w-0 break-all text-base font-semibold">{name}</h2>
        <button type="button" aria-label={pick("বন্ধ করুন", "Close preview")} onClick={() => dialog.current?.close()}
          className="rounded-lg border border-[var(--pd-admin-border)] p-2"><X size={20} /></button>
      </div>
      {open && (failed ? <p role="alert" className="py-8">{pick("প্রিভিউ লোড করা যায়নি।", "Preview could not be loaded.")}</p>
        : isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={name} onError={() => setFailed(true)} className="mx-auto max-h-[68vh] max-w-full object-contain" />
        ) : isPdf ? <iframe src={url} title={name} className="h-[65vh] w-full rounded-lg border border-[var(--pd-admin-border)]" />
          : <p>{pick("ফাইলটি আলাদাভাবে খুলুন।", "Open this file separately.")}</p>)}
      <a href={url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[var(--pd-admin-primary)]">
        <ExternalLink size={16} />{pick("নতুন ট্যাবে খুলুন", "Open in new tab")}
      </a>
    </dialog>
  </>;
}

"use client";

import { useRef, useState } from "react";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { translateDoctorCopy } from "@/components/admin/doctors/doctor-copy";

export function PartnerDocumentUpload({ role, id, types, fixedType, onUploaded }: {
  role: string; id: string; types: { type: string; labelBn: string }[];
  /** Uploads this type only, without asking for it. */
  fixedType?: string; onUploaded: () => Promise<boolean>;
}) {
  const { pick, lang } = useAdminI18n();
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState(false);
  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    const file = body.get("file");
    if (!(file instanceof File) || !file.size || file.size > 8 * 1024 * 1024) {
      setError(true); setMessage(pick("৮ এমবির মধ্যে একটি ফাইল দিন।", "Choose a file up to 8 MB.")); return;
    }
    setBusy(true); setMessage(null);
    try {
      await readAdminJson(await adminFetch(`/api/admin/partner-verifications/${encodeURIComponent(role)}/${encodeURIComponent(id)}/documents`, {
        method: "POST", body,
      }));
      form.current?.reset();
      setError(false); setMessage(pick("নথি যোগ হয়েছে। যাচাই করে অনুমোদন দিন।", "Document added. Review it before approval."));
      await onUploaded();
    } catch (e) { setError(true); setMessage(e instanceof Error ? e.message : pick("আপলোড হয়নি।", "Upload failed.")); }
    finally { setBusy(false); }
  }
  const field = "block w-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm";
  return <form ref={form} onSubmit={e => void upload(e)} className="space-y-3 rounded-[var(--pd-admin-radius)] bg-[var(--pd-admin-surface)] p-6 shadow-[var(--pd-admin-card-shadow)]">
    <h3 className="font-semibold">{fixedType ? pick("এই নথির ফাইল আপলোড", "Upload a file for this document") : pick("নথি যোগ করুন", "Add document")}</h3>
    {fixedType ? <input type="hidden" name="type" value={fixedType} /> : <label className="block space-y-1 text-sm">{pick("নথির ধরন", "Document type")}
      <select className={field} name="type" required defaultValue="">
        <option value="">{pick("বেছে নিন", "Select")}</option>
        {types.map(t => <option key={t.type} value={t.type}>{translateDoctorCopy(t.labelBn, lang)}</option>)}
      </select></label>}
    <label className="block space-y-1 text-sm">{pick("ফাইল (JPG, PNG, WebP বা PDF; সর্বোচ্চ ৮ এমবি)", "File (JPG, PNG, WebP or PDF; up to 8 MB)")}
      <input className={field} name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required /></label>
    <AdminActionButton type="submit" disabled={busy || !types.length}>{busy ? pick("আপলোড হচ্ছে…", "Uploading…") : pick("আপলোড", "Upload")}</AdminActionButton>
    {message && <p role={error ? "alert" : "status"} className={error ? "text-sm text-red-600 dark:text-red-400" : "text-sm"}>{message}</p>}
  </form>;
}

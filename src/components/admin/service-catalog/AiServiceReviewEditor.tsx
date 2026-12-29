"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export type AiServiceDraft = {
  title?: string; animalType?: string; breedOrSemenType?: string | null; description?: string | null;
  basePrice?: string; semenPrice?: string | null; aiServiceCharge?: string | null; visitFee?: string | null;
  emergencyFee?: string | null; offerPrice?: string | null; discountPercent?: string | null;
  repeatServicePolicy?: string | null; technicianServiceNote?: string | null; followUpIncluded?: boolean; isAvailable?: boolean;
};
const field = "block w-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm";
const amounts = [
  ["basePrice", "মূল ফি", "Base price"], ["semenPrice", "সিমেন মূল্য", "Semen price"],
  ["aiServiceCharge", "সেবা চার্জ", "Service charge"], ["visitFee", "ভিজিট ফি", "Visit fee"],
  ["emergencyFee", "জরুরি ফি", "Emergency fee"], ["offerPrice", "অফার মূল্য", "Offer price"],
  ["discountPercent", "ছাড় (%)", "Discount (%)"],
] as const;
const texts = [
  ["description", "বিবরণ", "Description"], ["repeatServicePolicy", "পুনরায় সেবার নিয়ম", "Repeat service policy"],
  ["technicianServiceNote", "টেকনিশিয়ানের মন্তব্য", "Technician note"],
] as const;
const animals = [["CATTLE", "গবাদিপশু"], ["GOAT", "ছাগল"], ["POULTRY", "পোল্ট্রি"], ["DOG", "কুকুর"], ["CAT", "বিড়াল"], ["OTHER", "অন্যান্য"]] as const;

export function AiServiceReviewEditor({ id, revision, initial, onSaved, endpoint, updatedAt, templateLocked }: {
  id: string; revision: number | null; initial: AiServiceDraft; onSaved: () => Promise<void>; endpoint?: string; updatedAt?: string; templateLocked?: boolean;
}) {
  const { pick } = useAdminI18n();
  const details = useRef<HTMLDetailsElement>(null);
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(null);
    const value = (v: string | null | undefined) => v?.trim() || null;
    try {
      const payload = {
        title: draft.title?.trim(), animalType: draft.animalType, breedOrSemenType: value(draft.breedOrSemenType),
        description: value(draft.description), basePrice: draft.basePrice?.trim(), semenPrice: value(draft.semenPrice),
        aiServiceCharge: value(draft.aiServiceCharge), visitFee: value(draft.visitFee), emergencyFee: value(draft.emergencyFee),
        offerPrice: value(draft.offerPrice), discountPercent: value(draft.discountPercent),
        repeatServicePolicy: value(draft.repeatServicePolicy), technicianServiceNote: value(draft.technicianServiceNote),
        followUpIncluded: !!draft.followUpIncluded, isAvailable: !!draft.isAvailable,
      };
      await readAdminJson(await adminFetch(endpoint ?? `/api/admin/legacy-service-reviews/${encodeURIComponent(id)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(endpoint ? { serviceId: id, updatedAt, revision, payload } : { revision, payload }),
      }));
      if (details.current) details.current.open = false;
      await onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : pick("সংরক্ষণ করা যায়নি।", "Could not save.")); }
    finally { setBusy(false); }
  }
  return <details ref={details} className="rounded-lg border border-[var(--pd-admin-border)] p-3">
    <summary className="cursor-pointer text-sm font-medium text-[var(--pd-admin-primary)]">{pick("সেবার তথ্য সম্পাদনা", "Edit service details")}</summary>
    <form className="mt-3 space-y-3" onSubmit={e => void save(e)}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">{pick("সেবার নাম", "Service title")}<input className={field} required disabled={templateLocked} maxLength={200}
          value={draft.title ?? ""} onChange={e => setDraft(d => ({ ...d, title: e.target.value }))} /></label>
        <label className="space-y-1 text-sm">{pick("প্রাণীর ধরন", "Animal type")}<select className={field} required disabled={templateLocked} value={draft.animalType ?? ""}
          onChange={e => setDraft(d => ({ ...d, animalType: e.target.value }))}>
          <option value="">—</option>{animals.map(([v, bn]) => <option key={v} value={v}>{pick(bn, v)}</option>)}
        </select></label>
        <label className="space-y-1 text-sm">{pick("জাত বা সিমেনের ধরন", "Breed or semen type")}<input className={field} disabled={templateLocked} maxLength={200}
          value={draft.breedOrSemenType ?? ""} onChange={e => setDraft(d => ({ ...d, breedOrSemenType: e.target.value }))} /></label>
        {amounts.map(([key, bn, en]) => <label key={key} className="space-y-1 text-sm">{pick(bn, en)}<input className={field}
          inputMode="decimal" required={key === "basePrice"} pattern={key === "discountPercent" ? "[0-9]{1,3}(\\.[0-9]{1,2})?" : "[0-9]{1,10}(\\.[0-9]{1,2})?"}
          value={draft[key] ?? ""} onChange={e => setDraft(d => ({ ...d, [key]: e.target.value }))} /></label>)}
      </div>
      {texts.map(([key, bn, en]) => <label key={key} className="block space-y-1 text-sm">{pick(bn, en)}<textarea className={field} disabled={templateLocked && key === "description"} maxLength={2000}
        value={draft[key] ?? ""} onChange={e => setDraft(d => ({ ...d, [key]: e.target.value }))} /></label>)}
      {([["isAvailable", "সেবা দৃশ্যমান", "Listing available"], ["followUpIncluded", "ফলো-আপ অন্তর্ভুক্ত", "Follow-up included"]] as const)
        .map(([key, bn, en]) => <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!draft[key]}
          onChange={e => setDraft(d => ({ ...d, [key]: e.target.checked }))} />{pick(bn, en)}</label>)}
      <p className="text-sm text-[var(--pd-admin-muted)]">{pick("সংরক্ষণ করলে পরিবর্তন অনুমোদনের জন্য যাবে।", "Saving sends the changes for approval.")}</p>
      {templateLocked && <p className="text-sm">{pick("নাম ও বিবরণ সিমেন সার্ভিস টেমপ্লেট থেকে আসে।", "Title and description are managed by the semen service template.")} {" "}
        <Link className="text-[var(--pd-admin-primary)] underline" href="/admin/semen-service-templates">{pick("টেমপ্লেট দেখুন", "View templates")}</Link></p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <AdminActionButton type="submit" disabled={busy}>{pick("পরিবর্তন সংরক্ষণ", "Save changes")}</AdminActionButton>
    </form>
  </details>;
}

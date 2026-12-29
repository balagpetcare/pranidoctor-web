"use client";

import { useRef, useState } from "react";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Kind = "CATTLE_GOAT" | "POULTRY_DUCK" | "PET";
export type PracticeValues = {
  practiceName: string | null; practiceType: string | null; practiceAddress: string | null;
  practiceLicenseNo: string | null; yearsPracticing: number | null; monthlyCases: number | null;
  experienceSummary?: string | null; evidenceDocumentIds?: string[];
};
export type PracticeDocument = { id: string; type: string; originalName: string; reviewStatus: string };

const input = "block w-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm text-[var(--pd-admin-app-fg)] focus-visible:outline-2 focus-visible:outline-[var(--pd-admin-primary)]";
const types = ["CLINIC", "HOSPITAL", "HOME_BASED", "OTHER"] as const;
export const practiceKinds = ["CATTLE_GOAT", "POULTRY_DUCK", "PET"] as const;
export const petSpecies = ["cat", "dog", "rabbit", "bird", "reptile", "other_pet"] as const;
export const kindLabel: Record<Kind, [string, string]> = {
  CATTLE_GOAT: ["গরু-ছাগল", "Cattle and goats"], POULTRY_DUCK: ["হাঁস-মুরগি", "Poultry and ducks"], PET: ["পোষা প্রাণী", "Pets"],
};
export const speciesLabel: Record<string, [string, string]> = {
  cat: ["বিড়াল", "Cat"], dog: ["কুকুর", "Dog"], rabbit: ["খরগোশ", "Rabbit"],
  bird: ["পাখি", "Bird"], reptile: ["সরীসৃপ", "Reptile"], other_pet: ["অন্যান্য পোষা প্রাণী", "Other pet"],
};
export type PetSpeciesOption = { code: string; labelBn: string; labelEn: string };

export function DoctorPracticeEditor({ doctorId, kind, species, initial, documents, onSaved }: {
  doctorId: string; kind: Kind; species?: string; initial?: PracticeValues;
  documents: PracticeDocument[]; onSaved: () => Promise<boolean>;
}) {
  const { pick } = useAdminI18n();
  const details = useRef<HTMLDetailsElement>(null);
  const [name, setName] = useState(initial?.practiceName ?? "");
  const [type, setType] = useState(initial?.practiceType ?? "");
  const [address, setAddress] = useState(initial?.practiceAddress ?? "");
  const [license, setLicense] = useState(initial?.practiceLicenseNo ?? "");
  const [years, setYears] = useState(initial?.yearsPracticing?.toString() ?? "");
  const [cases, setCases] = useState(initial?.monthlyCases?.toString() ?? "");
  const [summary, setSummary] = useState(initial?.experienceSummary ?? "");
  const [ids, setIds] = useState(initial?.evidenceDocumentIds ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setBusy(true); setSaved(false);
    try {
      await readAdminJson(await adminFetch(`/api/admin/partner-verifications/DOCTOR/${encodeURIComponent(doctorId)}/practice`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, ...(species ? { species } : {}), practiceName: name, practiceType: type,
          practiceAddress: address, practiceLicenseNo: license.trim() || null,
          yearsPracticing: years === "" ? null : Number(years), monthlyCases: cases === "" ? null : Number(cases),
          ...(kind === "PET" ? { experienceSummary: summary, evidenceDocumentIds: ids } : {}) }),
      }));
      setSaved(true);
      if (details.current) details.current.open = false;
      await onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : pick("সংরক্ষণ করা যায়নি।", "Could not save.")); }
    finally { setBusy(false); }
  }
  return <div className="mt-3">
    <details ref={details}>
      <summary className="cursor-pointer text-sm font-medium text-[var(--pd-admin-primary)]">
        {initial ? pick("প্র্যাকটিসের তথ্য সম্পাদনা", "Edit practice details") : pick("প্র্যাকটিসের তথ্য যোগ", "Add practice details")}
      </summary>
      <form onSubmit={e => void save(e)} className="mt-3 space-y-4 rounded-lg border border-[var(--pd-admin-border)] p-4">
        <p className="text-sm text-[var(--pd-admin-muted)]">{pick("সংরক্ষণ করলে তথ্য আবার যাচাইয়ের জন্য যাবে।", "Saving sends these details for review again.")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm">{pick("প্র্যাকটিসের নাম", "Practice name")}
            <input className={input} required minLength={2} maxLength={160} value={name} onChange={e => setName(e.target.value)} /></label>
          <label className="space-y-1 text-sm">{pick("প্র্যাকটিসের ধরন", "Practice type")}
            <select className={input} required value={type} onChange={e => setType(e.target.value)}>
              <option value="">{pick("বেছে নিন", "Select")}</option>
              {types.map((t, i) => <option key={t} value={t}>{pick(
                ["ক্লিনিক", "হাসপাতাল", "বাসা/চেম্বার", "অন্যান্য"][i]!, ["Clinic", "Hospital", "Home/office", "Other"][i]!)}</option>)}
            </select></label>
          <label className="space-y-1 text-sm sm:col-span-2">{pick("ঠিকানা", "Address")}
            <textarea className={input} required minLength={5} maxLength={300} value={address} onChange={e => setAddress(e.target.value)} /></label>
          <label className="space-y-1 text-sm">{pick("প্র্যাকটিস লাইসেন্স", "Practice license")}
            <input className={input} maxLength={80} value={license} onChange={e => setLicense(e.target.value)} /></label>
          <label className="space-y-1 text-sm">{pick("অভিজ্ঞতা (বছর)", "Experience (years)")}
            <input className={input} type="number" min="0" max="70" step="1" value={years} onChange={e => setYears(e.target.value)} /></label>
          <label className="space-y-1 text-sm">{pick("মাসিক কেস", "Monthly cases")}
            <input className={input} type="number" min="0" max="100000" step="1" value={cases} onChange={e => setCases(e.target.value)} /></label>
        </div>
        {kind === "PET" && <>
          <label className="block space-y-1 text-sm">{pick("প্রজাতির অভিজ্ঞতার বিবরণ", "Species experience summary")}
            <textarea className={input} required minLength={20} maxLength={2000} rows={3} value={summary} onChange={e => setSummary(e.target.value)} /></label>
          <fieldset className="space-y-2 text-sm"><legend className="font-medium">{pick("সংযুক্ত প্রমাণপত্র", "Linked evidence")}</legend>
            {documents.filter(d => ["PET_EXPERIENCE_CERTIFICATE", "PET_PRACTICE_PROOF", "PET_CLINIC_PHOTO"].includes(d.type) && d.reviewStatus !== "REJECTED").map(d =>
              <label key={d.id} className="flex items-start gap-2"><input type="checkbox" checked={ids.includes(d.id)}
                onChange={e => setIds(prev => e.target.checked ? [...prev, d.id] : prev.filter(id => id !== d.id))} />
                <span className="break-all">{d.originalName} · {d.type}</span></label>)}
            {!documents.some(d => ["PET_EXPERIENCE_CERTIFICATE", "PET_PRACTICE_PROOF", "PET_CLINIC_PHOTO"].includes(d.type) && d.reviewStatus !== "REJECTED") &&
              <p className="text-[var(--pd-admin-muted)]">{pick("ডকুমেন্ট বিভাগে আগে প্রমাণপত্র আপলোড করুন।", "Upload evidence in the Documents section first.")}</p>}
          </fieldset>
        </>}
        {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <AdminActionButton type="submit" disabled={busy}>{busy ? pick("সংরক্ষণ হচ্ছে…", "Saving…") : pick("সংরক্ষণ", "Save")}</AdminActionButton>
      </form>
    </details>
    {saved && <p role="status" className="mt-2 text-sm text-[var(--pd-admin-muted)]">{pick("প্র্যাকটিসের তথ্য সংরক্ষিত হয়েছে।", "Practice details saved.")}</p>}
  </div>;
}

export function AddDoctorPractice({ doctorId, tracks, speciesOptions, documents, onSaved }: {
  doctorId: string; tracks: { kind: Kind; petReviews?: Record<string, unknown> }[];
  speciesOptions: PetSpeciesOption[];
  documents: PracticeDocument[]; onSaved: () => Promise<boolean>;
}) {
  const { pick } = useAdminI18n();
  const [selection, setSelection] = useState("");
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const options = [
    ...practiceKinds.filter(k => k !== "PET" && !tracks.some(t => t.kind === k)).map(k => ({ key: k, kind: k, label: pick(...kindLabel[k]) })),
    ...speciesOptions.filter(s => !tracks.find(t => t.kind === "PET")?.petReviews?.[s.code]).map(s => ({
      key: "PET:" + s.code, kind: "PET" as const, species: s.code, label: pick(...kindLabel.PET) + " · " + pick(s.labelBn, s.labelEn),
    })),
  ];
  const chosen = options.find(o => o.key === selection);
  if (!options.length) return null;
  return <div className="space-y-3 rounded-lg border border-[var(--pd-admin-border)] p-4">
    <label className="block space-y-1 text-sm font-medium">{pick("প্রজাতি খুঁজুন", "Search species")}
      <input className={input} value={search} onChange={e => { setSearch(e.target.value); setSelection(""); }} />
    </label>
    <label className="block space-y-1 text-sm font-medium">{pick("কাজের ক্ষেত্র বা প্রজাতি যোগ করুন", "Add a practice area or species")}
      <select className={input} value={selection} onChange={e => setSelection(e.target.value)}>
        <option value="">{pick("বেছে নিন", "Select")}</option>
        {options.filter(o => !query || (o.label + " " + o.key + " " +
          (speciesOptions.find(s => o.key === "PET:" + s.code)?.labelBn ?? "") + " " +
          (speciesOptions.find(s => o.key === "PET:" + s.code)?.labelEn ?? "")).toLocaleLowerCase().includes(query))
          .map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
      </select>
    </label>
    {chosen && <DoctorPracticeEditor key={chosen.key} doctorId={doctorId} kind={chosen.kind}
      {...("species" in chosen ? { species: chosen.species } : {})} documents={documents}
      onSaved={async () => { const result = await onSaved(); if (result) setSelection(""); return result; }} />}
  </div>;
}

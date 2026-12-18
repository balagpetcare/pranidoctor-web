"use client";

import { useEffect, useState } from "react";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import type { AdminAreaRow } from "@/types/admin-areas";

type Address = { districtId: string | null; districtName: string | null; upazilaId: string | null; upazilaName: string | null; text: string | null };
type Experience = { title: string; organization: string; from: string | null; to: string | null; description: string | null };
type Education = { degree: string; institute: string; year: number | null };
type Profile = {
  workplaceName: string | null; workplaceAddress: string | null; permanentAddress: Address; presentAddress: Address;
  languages: string[]; specialities: string[]; experiences: Experience[]; education: Education[];
  links: Record<string, string | null>; visibility: Record<string, boolean>;
};
const field = "block w-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm text-[var(--pd-admin-app-fg)] focus-visible:outline-2 focus-visible:outline-[var(--pd-admin-primary)]";
const links = ["facebook", "youtube", "instagram", "whatsapp", "tiktok", "linkedin", "telegram", "website"];
const visibility = [
  ["workplace", "কর্মস্থল", "Workplace"], ["experience", "অভিজ্ঞতা", "Experience"], ["education", "শিক্ষা", "Education"],
  ["address", "ঠিকানা", "Address"], ["languages", "ভাষা ও বিশেষত্ব", "Languages and specialties"],
] as const;

function AddressFields({ value, onChange, districts }: {
  value: Address; onChange: (v: Address) => void; districts: AdminAreaRow[];
}) {
  const { pick, lang } = useAdminI18n();
  const [children, setChildren] = useState<AdminAreaRow[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    setChildren([]); setError(false);
    if (value.districtId) {
      void awaitable(value.districtId).then(r => readAdminJson<{ areas: AdminAreaRow[] }>(r)).then(d => {
        if (active) setChildren(d.areas);
      }).catch(() => { if (active) setError(true); });
    }
    return () => { active = false; };
  }, [value.districtId]);
  function awaitable(id: string) {
    return adminFetch(`/api/admin/areas?type=UPAZILA&parentId=${encodeURIComponent(id)}&limit=500`);
  }
  const label = (a: AdminAreaRow) => lang === "bn" ? a.nameBn ?? a.name : a.name;
  return <div className="grid gap-3 sm:grid-cols-2">
    <label className="space-y-1 text-sm">{pick("জেলা", "District")}
      <select className={field} value={value.districtId ?? ""} onChange={e => onChange({ ...value, districtId: e.target.value || null, upazilaId: null, upazilaName: null })}>
        <option value="">{pick("বেছে নিন", "Select")}</option>
        {value.districtId && !districts.some(d => d.id === value.districtId) && <option value={value.districtId}>{value.districtName ?? value.districtId}</option>}
        {districts.map(d => <option key={d.id} value={d.id}>{label(d)}</option>)}
      </select></label>
    <label className="space-y-1 text-sm">{pick("উপজেলা", "Upazila")}
      <select className={field} value={value.upazilaId ?? ""} disabled={!value.districtId}
        onChange={e => onChange({ ...value, upazilaId: e.target.value || null })}>
        <option value="">{pick("বেছে নিন", "Select")}</option>
        {value.upazilaId && !children.some(d => d.id === value.upazilaId) && <option value={value.upazilaId}>{value.upazilaName ?? value.upazilaId}</option>}
        {children.map(d => <option key={d.id} value={d.id}>{label(d)}</option>)}
      </select></label>
    {error && <p role="alert" className="text-sm text-red-600">{pick("উপজেলা লোড করা যায়নি। জেলা আবার বাছুন।", "Could not load upazilas. Select the district again.")}</p>}
    <label className="space-y-1 text-sm sm:col-span-2">{pick("বিস্তারিত ঠিকানা", "Address details")}
      <input className={field} maxLength={200} value={value.text ?? ""} onChange={e => onChange({ ...value, text: e.target.value })} /></label>
  </div>;
}

function ProfileFields({ userId, onSaved }: { userId: string; onSaved: () => Promise<boolean> }) {
  const { pick } = useAdminI18n();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [districts, setDistricts] = useState<AdminAreaRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([
      adminFetch(`/api/admin/partner-media/${encodeURIComponent(userId)}`).then(r => readAdminJson<Profile>(r)),
      adminFetch("/api/admin/areas?type=DISTRICT&limit=500").then(r => readAdminJson<{ areas: AdminAreaRow[] }>(r)),
    ]).then(([p, a]) => { if (active) { setProfile(p); setDistricts(a.areas); } })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : pick("লোড করা যায়নি।", "Could not load.")); });
    return () => { active = false; };
  }, [userId, retry, pick]);
  if (error && !profile) return <div role="alert" className="space-y-2 text-sm"><p>{error}</p>
    <AdminActionButton variant="secondary" onClick={() => { setError(null); setRetry(k => k + 1); }}>{pick("আবার চেষ্টা", "Retry")}</AdminActionButton></div>;
  if (!profile) return <AdminLoadingState message={pick("প্রোফাইল লোড হচ্ছে…", "Loading profile…")} />;
  const update = <K extends keyof Profile>(k: K, v: Profile[K]) => setProfile(p => p ? { ...p, [k]: v } : p);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setBusy(true); setError(null); setSaved(false);
    try {
      const { workplaceName, workplaceAddress, permanentAddress, presentAddress, languages, specialities, experiences, education } = profile;
      const address = (a: Address) => ({ districtId: a.districtId, upazilaId: a.upazilaId, text: a.text });
      const data = await readAdminJson<Profile>(await adminFetch(`/api/admin/partner-media/${encodeURIComponent(userId)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workplaceName, workplaceAddress, permanentAddress: address(permanentAddress),
          presentAddress: address(presentAddress), languages, specialities, experiences, education,
          links: profile.links, visibility: profile.visibility }),
      }));
      setProfile(data); setSaved(true); await onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : pick("সংরক্ষণ করা যায়নি।", "Could not save.")); }
    finally { setBusy(false); }
  }
  return <form onSubmit={e => void save(e)} className="space-y-5 rounded-lg border border-[var(--pd-admin-border)] p-4">
    <p className="text-sm text-[var(--pd-admin-muted)]">{pick("ডাক্তারের প্রোফাইল বদলালে আবার যাচাই লাগতে পারে।", "Doctor profile changes may require another review.")}</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1 text-sm">{pick("কর্মস্থল", "Workplace")}<input className={field} maxLength={120} value={profile.workplaceName ?? ""} onChange={e => update("workplaceName", e.target.value)} /></label>
      <label className="space-y-1 text-sm">{pick("কর্মস্থলের ঠিকানা", "Workplace address")}<input className={field} maxLength={200} value={profile.workplaceAddress ?? ""} onChange={e => update("workplaceAddress", e.target.value)} /></label>
      {(["languages", "specialities"] as const).map(k => <label key={k} className="space-y-1 text-sm">
        {k === "languages" ? pick("ভাষা (কমা দিয়ে)", "Languages (comma separated)") : pick("বিশেষত্ব (কমা দিয়ে)", "Specialties (comma separated)")}
        <input className={field} value={profile[k].join(", ")} onChange={e => update(k, e.target.value.split(/[,،]/).map(s => s.trimStart()))} />
      </label>)}
    </div>
    {(["permanentAddress", "presentAddress"] as const).map(k => <fieldset key={k} className="space-y-2">
      <legend className="font-semibold">{k === "permanentAddress" ? pick("স্থায়ী ঠিকানা", "Permanent address") : pick("বর্তমান ঠিকানা", "Present address")}</legend>
      <AddressFields value={profile[k]} districts={districts} onChange={v => update(k, v)} />
    </fieldset>)}
    <fieldset className="space-y-3"><legend className="font-semibold">{pick("শিক্ষা", "Education")}</legend>
      {profile.education.map((v, i) => <div key={i} className="grid gap-2 sm:grid-cols-3">
        <input className={field} aria-label={pick("ডিগ্রি", "Degree")} placeholder={pick("ডিগ্রি", "Degree")} required maxLength={80} value={v.degree}
          onChange={e => update("education", profile.education.map((x, j) => j === i ? { ...x, degree: e.target.value } : x))} />
        <input className={field} aria-label={pick("প্রতিষ্ঠান", "Institute")} placeholder={pick("প্রতিষ্ঠান", "Institute")} required maxLength={120} value={v.institute}
          onChange={e => update("education", profile.education.map((x, j) => j === i ? { ...x, institute: e.target.value } : x))} />
        <input className={field} aria-label={pick("সাল", "Year")} type="number" min="1950" max={new Date().getFullYear() + 1} placeholder={pick("সাল", "Year")} value={v.year ?? ""}
          onChange={e => update("education", profile.education.map((x, j) => j === i ? { ...x, year: e.target.value ? Number(e.target.value) : null } : x))} />
        <AdminActionButton variant="secondary" onClick={() => update("education", profile.education.filter((_, j) => j !== i))}>{pick("সরান", "Remove")}</AdminActionButton>
      </div>)}
      <AdminActionButton variant="secondary" disabled={profile.education.length >= 8} onClick={() => update("education", [...profile.education, { degree: "", institute: "", year: null }])}>{pick("শিক্ষা যোগ", "Add education")}</AdminActionButton>
    </fieldset>
    <fieldset className="space-y-3"><legend className="font-semibold">{pick("কাজের অভিজ্ঞতা", "Work experience")}</legend>
      {profile.experiences.map((v, i) => <div key={i} className="space-y-2 rounded-lg border border-[var(--pd-admin-border)] p-3">
        {([["title", "পদবি", "Title"], ["organization", "প্রতিষ্ঠান", "Organization"], ["from", "শুরু", "From"],
          ["to", "শেষ", "To"], ["description", "বিবরণ", "Description"]] as const).map(([k, bn, en]) =>
          <label key={k} className="block space-y-1 text-sm">{pick(bn, en)}
            <input className={field} type={k === "from" || k === "to" ? "month" : "text"} required={k === "title" || k === "organization"}
              maxLength={k === "title" ? 80 : k === "organization" ? 120 : 400} value={v[k] ?? ""}
              onChange={e => update("experiences", profile.experiences.map((x, j) => j === i ? { ...x, [k]: e.target.value || null } as Experience : x))} />
          </label>)}
        <AdminActionButton variant="secondary" onClick={() => update("experiences", profile.experiences.filter((_, j) => j !== i))}>{pick("সরান", "Remove")}</AdminActionButton>
      </div>)}
      <AdminActionButton variant="secondary" disabled={profile.experiences.length >= 10} onClick={() => update("experiences", [...profile.experiences, { title: "", organization: "", from: null, to: null, description: null }])}>{pick("অভিজ্ঞতা যোগ", "Add experience")}</AdminActionButton>
    </fieldset>
    <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="font-semibold">{pick("ব্যক্তিগত যাচাই লিংক", "Private verification links")}</legend>
      {links.map(k => <label key={k} className="space-y-1 text-sm">{k}
        <input className={field} maxLength={300} value={profile.links[k] ?? ""} onChange={e => update("links", { ...profile.links, [k]: e.target.value || null })} /></label>)}
    </fieldset>
    <fieldset className="space-y-2"><legend className="font-semibold">{pick("গ্রাহকের কাছে দৃশ্যমান", "Visible to customers")}</legend>
      {visibility.map(([k, bn, en]) => <label key={k} className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={profile.visibility[k] ?? true} onChange={e => update("visibility", { ...profile.visibility, [k]: e.target.checked })} />{pick(bn, en)}</label>)}
    </fieldset>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {saved && <p role="status" className="text-sm">{pick("প্রোফাইল সংরক্ষিত হয়েছে।", "Profile saved.")}</p>}
    <AdminActionButton type="submit" disabled={busy}>{busy ? pick("সংরক্ষণ হচ্ছে…", "Saving…") : pick("প্রোফাইল সংরক্ষণ", "Save profile details")}</AdminActionButton>
  </form>;
}

export function PartnerProfileDetailsEditor({ userId, onSaved }: { userId: string; onSaved: () => Promise<boolean> }) {
  const { pick } = useAdminI18n();
  const [open, setOpen] = useState(false);
  return <details onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer text-sm font-medium text-[var(--pd-admin-primary)]">{pick("কর্মস্থল, শিক্ষা ও অন্যান্য তথ্য সম্পাদনা", "Edit workplace, education and other details")}</summary>
    {open && <div className="mt-3"><ProfileFields userId={userId} onSaved={onSaved} /></div>}
  </details>;
}

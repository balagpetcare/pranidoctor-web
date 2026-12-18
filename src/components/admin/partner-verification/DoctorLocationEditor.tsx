"use client";

import { useEffect, useRef, useState } from "react";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Location = { id: string; areaId: string | null; latitude: number; longitude: number; radiusKm: number };
type Area = { id: string; name: string; nameBn: string | null };
const field = "block w-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm";

export function DoctorLocationEditor({ doctorId, initial, onSaved }: {
  doctorId: string; initial?: Location; onSaved: () => Promise<boolean>;
}) {
  const { pick, lang } = useAdminI18n();
  const details = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  const [areas, setAreas] = useState<Area[] | null>(null);
  const [area, setArea] = useState(initial?.areaId ?? "");
  const [lat, setLat] = useState(initial?.latitude.toString() ?? "");
  const [lng, setLng] = useState(initial?.longitude.toString() ?? "");
  const [radius, setRadius] = useState(initial?.radiusKm.toString() ?? "");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = `/api/admin/partner-verifications/DOCTOR/${encodeURIComponent(doctorId)}/service-bases`;
  useEffect(() => {
    if (!open) return;
    let active = true;
    adminFetch(url).then(r => readAdminJson<{ areas: Area[] }>(r)).then(v => { if (active) setAreas(v.areas); })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Could not load areas."); });
    return () => { active = false; };
  }, [open, url]);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      await readAdminJson(await adminFetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(initial ? { baseId: initial.id } : {}), areaId: area || null,
          latitude: Number(lat), longitude: Number(lng), radiusKm: Number(radius), consent }) }));
      if (details.current) details.current.open = false;
      setConsent(false);
      if (!initial) { setArea(""); setLat(""); setLng(""); setRadius(""); }
      await onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : pick("সংরক্ষণ করা যায়নি।", "Could not save.")); }
    finally { setBusy(false); }
  }

  return <details ref={details} className="mt-3" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer text-sm font-medium text-[var(--pd-admin-primary)]">{initial
      ? pick("অবস্থান সংশোধন", "Edit location") : pick("হোম ভিজিটের অবস্থান যোগ", "Add home visit location")}</summary>
    {open && <form onSubmit={e => void save(e)} className="mt-3 space-y-3">
      {!areas && !error && <p role="status">{pick("এলাকা লোড হচ্ছে…", "Loading areas…")}</p>}
      {areas && !initial && !areas.length && <p>{pick("আগে ডাক্তারের সেবা এলাকায় জেলা যোগ করুন।", "Add a district to the doctor's service areas first.")}</p>}
      {areas && <label className="block space-y-1 text-sm">{pick("জেলা", "District")}
        <select className={field} required={!initial} disabled={!!initial} value={area} onChange={e => setArea(e.target.value)}>
          <option value="">{initial ? pick("পুরোনো অবস্থান", "Legacy location") : pick("জেলা বাছুন", "Select district")}</option>
          {areas.map(a => <option key={a.id} value={a.id}>{lang === "bn" ? a.nameBn || a.name : a.name}</option>)}
          {initial?.areaId && !areas.some(a => a.id === initial.areaId) && <option value={initial.areaId}>{initial.areaId}</option>}
        </select></label>}
      <div className="grid gap-3 sm:grid-cols-3">
        {([ [pick("অক্ষাংশ", "Latitude"), lat, setLat, -90, 90], [pick("দ্রাঘিমাংশ", "Longitude"), lng, setLng, -180, 180],
          [pick("ব্যাসার্ধ (কিমি)", "Radius (km)"), radius, setRadius, 0.01, 50] ] as const).map(([label, value, update, min, max]) =>
          <label key={label} className="space-y-1 text-sm">{label}<input className={field} type="number" required step="any" min={min} max={max}
            value={value} onChange={e => update(e.target.value)} /></label>)}
      </div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" required checked={consent} onChange={e => setConsent(e.target.checked)} />
        {pick("ডাক্তারের অবস্থান ব্যবহারের সম্মতি নিশ্চিত করেছি।", "I have confirmed the doctor's consent to use this location.")}</label>
      <p className="text-sm text-[var(--pd-admin-muted)]">{pick("পরিবর্তন অনুমোদনের জন্য যাবে।", "Changes are sent for approval.")}</p>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <AdminActionButton type="submit" disabled={busy || !areas}>{busy ? pick("সংরক্ষণ হচ্ছে…", "Saving…") : pick("সংরক্ষণ", "Save")}</AdminActionButton>
    </form>}
  </details>;
}

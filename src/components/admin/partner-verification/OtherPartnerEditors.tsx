"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { AiServiceReviewEditor, type AiServiceDraft } from "@/components/admin/service-catalog/AiServiceReviewEditor";

type Role = "AI_TECHNICIAN" | "HEALTH_WORKER";
type Profile = {
  displayName: string | null; email: string | null; phone: string | null; bio: string | null;
  experienceYears: number | null; serviceFeeBdt: string | null; certification: string | null;
  trainingProvider?: string | null; certificateNumber?: string | null; acceptsEmergency?: boolean;
  acceptsHomeVisit?: boolean; providerStatus: string;
};
type Service = { code: string; name: string; feeBdt: number | null; active: boolean; description?: string };
const field = "block w-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm text-[var(--pd-admin-app-fg)] focus-visible:outline-2 focus-visible:outline-[var(--pd-admin-primary)]";
const box = "mt-3 space-y-4 rounded-lg border border-[var(--pd-admin-border)] p-4";

function ProviderFields({ role, id, onSaved }: { role: Role; id: string; onSaved: () => Promise<boolean> }) {
  const { pick } = useAdminI18n();
  const [p, setP] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const url = `/api/admin/partner-verifications/${role}/${encodeURIComponent(id)}/profile`;
  useEffect(() => {
    let active = true;
    adminFetch(url).then(r => readAdminJson<Profile>(r)).then(v => { if (active) setP(v); })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : pick("লোড করা যায়নি।", "Could not load.")); });
    return () => { active = false; };
  }, [url, pick]);
  if (!p) return error ? <p role="alert">{error}</p> : <AdminLoadingState message={pick("প্রোফাইল লোড হচ্ছে…", "Loading profile…")} />;
  const update = <K extends keyof Profile>(k: K, v: Profile[K]) => setP(prev => prev ? { ...prev, [k]: v } : prev);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!p) return;
    setBusy(true); setError(null); setSaved(false);
    const f = new FormData(e.currentTarget);
    const years = String(f.get("years") ?? "").trim();
    const fee = String(f.get("fee") ?? "").trim();
    try {
      const result = await readAdminJson<Profile>(await adminFetch(url, { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: p.displayName?.trim(), email: p.email?.trim() || null, phone: p.phone?.trim() || null,
          bio: p.bio?.trim() || null, experienceYears: years ? Number(years) : null, serviceFeeBdt: fee ? Number(fee) : null,
          certification: p.certification?.trim() || null,
          ...(role === "AI_TECHNICIAN" ? { trainingProvider: p.trainingProvider?.trim() || null,
            certificateNumber: p.certificateNumber?.trim() || null, acceptsEmergency: !!p.acceptsEmergency } :
            { acceptsHomeVisit: !!p.acceptsHomeVisit }) }),
      }));
      setP(result); setSaved(true); await onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : pick("সংরক্ষণ করা যায়নি।", "Could not save.")); }
    finally { setBusy(false); }
  }
  const fields: [keyof Pick<Profile, "displayName" | "email" | "phone" | "certification" | "trainingProvider" | "certificateNumber">, string, string][] = [
    ["displayName", "নাম", "Name"], ["email", "ইমেইল", "Email"], ["phone", "ফোন", "Phone"], ["certification", "সনদ", "Certification"],
    ...(role === "AI_TECHNICIAN" ? [["trainingProvider", "প্রশিক্ষণ প্রতিষ্ঠান", "Training provider"], ["certificateNumber", "সনদ নম্বর", "Certificate number"]] as typeof fields : []),
  ];
  return <form className={box} onSubmit={e => void save(e)} key={p.providerStatus}>
    <p className="text-sm text-[var(--pd-admin-muted)]">{pick("সনদের তথ্য বদলালে সক্রিয় প্রোফাইল আবার যাচাইয়ের জন্য যাবে।", "Changing credentials sends an active profile for review again.")}</p>
    <div className="grid gap-3 sm:grid-cols-2">{fields.map(([k, bn, en]) => <label key={k} className="space-y-1 text-sm">{pick(bn, en)}
      <input className={field} type={k === "email" ? "email" : "text"} required={k === "displayName"}
        value={p[k] ?? ""} onChange={e => update(k, e.target.value)} /></label>)}
      <label className="space-y-1 text-sm">{pick("অভিজ্ঞতা (বছর)", "Experience (years)")}
        <input className={field} name="years" type="number" min="0" max="70" step="1" defaultValue={p.experienceYears ?? ""} /></label>
      <label className="space-y-1 text-sm">{pick("সেবা ফি (৳)", "Service fee (BDT)")}
        <input className={field} name="fee" type="number" min="0" max="9999999999" step="0.01" defaultValue={p.serviceFeeBdt ?? ""} /></label>
    </div>
    <label className="block space-y-1 text-sm">{pick("পরিচিতি", "Biography")}<textarea className={field} rows={3} maxLength={8000}
      value={p.bio ?? ""} onChange={e => update("bio", e.target.value)} /></label>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox"
      checked={role === "AI_TECHNICIAN" ? !!p.acceptsEmergency : !!p.acceptsHomeVisit}
      onChange={e => update(role === "AI_TECHNICIAN" ? "acceptsEmergency" : "acceptsHomeVisit", e.target.checked)} />
      {role === "AI_TECHNICIAN" ? pick("জরুরি সেবা", "Emergency service") : pick("হোম ভিজিট", "Home visits")}</label>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {saved && <p role="status" className="text-sm">{pick("প্রোফাইল সংরক্ষিত হয়েছে।", "Profile saved.")}</p>}
    <AdminActionButton type="submit" disabled={busy}>{busy ? pick("সংরক্ষণ হচ্ছে…", "Saving…") : pick("প্রোফাইল সংরক্ষণ", "Save profile")}</AdminActionButton>
  </form>;
}

function HealthServicesFields({ id }: { id: string }) {
  const { pick } = useAdminI18n();
  const [services, setServices] = useState<Service[] | null>(null);
  const [canPublish, setCanPublish] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const url = `/api/admin/partner-verifications/HEALTH_WORKER/${encodeURIComponent(id)}/services`;
  useEffect(() => {
    let active = true;
    adminFetch(url).then(r => readAdminJson<{ services: Service[]; canPublish: boolean }>(r))
      .then(v => { if (active) { setServices(v.services); setCanPublish(v.canPublish); } })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : pick("লোড করা যায়নি।", "Could not load.")); });
    return () => { active = false; };
  }, [url, pick]);
  if (!services) return error ? <p role="alert">{error}</p> : <AdminLoadingState message={pick("সেবা লোড হচ্ছে…", "Loading services…")} />;
  const update = (i: number, patch: Partial<Service>) => setServices(s => s?.map((v, j) => i === j ? { ...v, ...patch } : v) ?? null);
  async function save(publish: boolean) {
    if (!services) return;
    setBusy(true); setError(null); setMessage(null);
    try {
      await readAdminJson(await adminFetch(url, { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ services, publish }) }));
      setMessage(publish ? pick("সেবা প্রকাশিত হয়েছে।", "Services published.") : pick("খসড়া সংরক্ষিত হয়েছে।", "Draft saved."));
    } catch (e) { setError(e instanceof Error ? e.message : pick("সংরক্ষণ করা যায়নি।", "Could not save.")); }
    finally { setBusy(false); }
  }
  return <form className={box} onSubmit={e => { e.preventDefault(); void save(false); }}>
    {services.map((s, i) => <fieldset key={s.code} className="space-y-2 rounded-lg border border-[var(--pd-admin-border)] p-3">
      <legend className="font-medium">{pick("সেবা", "Service")} {i + 1}</legend>
      <label className="block space-y-1 text-sm">{pick("নাম", "Name")}<input className={field} required maxLength={60} value={s.name} onChange={e => update(i, { name: e.target.value })} /></label>
      <label className="block space-y-1 text-sm">{pick("ফি (৳)", "Fee (BDT)")}<input className={field} type="number" min="0" max="100000" step="0.01"
        value={s.feeBdt ?? ""} onChange={e => update(i, { feeBdt: e.target.value ? Number(e.target.value) : null })} /></label>
      <label className="block space-y-1 text-sm">{pick("বিবরণ", "Description")}<textarea className={field} maxLength={1000}
        value={s.description ?? ""} onChange={e => update(i, { description: e.target.value })} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.active} onChange={e => update(i, { active: e.target.checked })} />{pick("চালু", "Enabled")}</label>
      <AdminActionButton variant="secondary" onClick={() => setServices(v => v?.filter((_, j) => j !== i) ?? null)}>{pick("সরান", "Remove")}</AdminActionButton>
    </fieldset>)}
    <AdminActionButton variant="secondary" disabled={services.length >= 20}
      onClick={() => setServices(v => [...(v ?? []), { code: crypto.randomUUID(), name: "", feeBdt: null, active: true }])}>{pick("সেবা যোগ", "Add service")}</AdminActionButton>
    <div className="flex flex-wrap gap-2">
      <AdminActionButton type="submit" variant="secondary" disabled={busy}>{pick("খসড়া সংরক্ষণ", "Save draft")}</AdminActionButton>
      {canPublish && <AdminActionButton disabled={busy} onClick={e => {
        const form = e.currentTarget.form;
        if (form?.reportValidity()) void save(true);
      }}>{pick("সংরক্ষণ ও প্রকাশ", "Save and publish")}</AdminActionButton>}
    </div>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </form>;
}

type AiService = { id: string; revision: number | null; updatedAt: string; status: string; templateLocked: boolean; payload: AiServiceDraft };

function AiServicesFields({ id }: { id: string }) {
  const { pick } = useAdminI18n();
  const [services, setServices] = useState<AiService[] | null>(null);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = `/api/admin/partner-verifications/AI_TECHNICIAN/${encodeURIComponent(id)}/services`;
  const load = useCallback(async (offset = 0) => {
    setBusy(true); setError(null);
    try {
      const data = await readAdminJson<{ services: AiService[]; total: number }>(await adminFetch(`${url}?offset=${offset}`));
      setServices(s => offset ? [...(s ?? []), ...data.services] : data.services); setTotal(data.total);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load services."); }
    finally { setBusy(false); }
  }, [url]);
  useEffect(() => { void load(); }, [load]);
  return <div className={box}>
    {!services && !error && <AdminLoadingState message={pick("সেবা লোড হচ্ছে…", "Loading services…")} />}
    {error && <div role="alert"><p>{error}</p><AdminActionButton variant="secondary" onClick={() => void load()}>{pick("আবার চেষ্টা", "Retry")}</AdminActionButton></div>}
    {services?.length === 0 && <p>{pick("কোনো সেবা নেই।", "No services.")}</p>}
    {services?.map(s => <div key={s.id} className="space-y-2 rounded-lg border border-[var(--pd-admin-border)] p-3">
      <p className="font-medium">{s.payload.title}</p>
      {s.status !== "INACTIVE" && <AiServiceReviewEditor key={`${s.id}:${s.revision}:${s.updatedAt}`} id={s.id}
        revision={s.revision} updatedAt={s.updatedAt} endpoint={url} initial={s.payload} templateLocked={s.templateLocked} onSaved={() => load()} />}
      {s.status === "INACTIVE" && <p className="text-sm">{pick("নিষ্ক্রিয় সেবা", "Inactive service")}</p>}
    </div>)}
    {services && services.length < total && <AdminActionButton variant="secondary" disabled={busy} onClick={() => void load(services.length)}>
      {pick("আরও দেখুন", "Load more")}</AdminActionButton>}
  </div>;
}

export function OtherPartnerEditors({ role, id, onSaved }: { role: Role; id: string; onSaved: () => Promise<boolean> }) {
  const { pick } = useAdminI18n();
  const [profileOpen, setProfileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  return <div className="space-y-3">
    <details onToggle={e => setProfileOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-sm font-medium text-[var(--pd-admin-primary)]">{pick("প্রোফাইল ও ফি সম্পাদনা", "Edit profile and fees")}</summary>
      {profileOpen && <ProviderFields role={role} id={id} onSaved={onSaved} />}
    </details>
    <details onToggle={e => setServicesOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-sm font-medium text-[var(--pd-admin-primary)]">{pick("সেবা সম্পাদনা", "Edit services")}</summary>
      {servicesOpen && (role === "HEALTH_WORKER" ? <HealthServicesFields id={id} /> : <AiServicesFields id={id} />)}
    </details>
  </div>;
}

"use client";

import { useState } from "react";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminInputClass } from "@/components/admin-ui/form-styles";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { UnionCoveragePicker, type CoverageArea } from "@/components/admin/coverage/UnionCoveragePicker";
import { EditorDisclosure } from "./EditorDisclosure";

type Area = CoverageArea;
type Role = "DOCTOR" | "AI_TECHNICIAN" | "HEALTH_WORKER";
const field = adminInputClass();

export function PartnerCoverageEditor({ role, id, selectedIds, areas, onSaved }: {
  role: Role; id: string; selectedIds: string[]; areas: Area[]; onSaved: () => Promise<boolean>;
}) {
  const { pick, lang } = useAdminI18n();
  const [selected, setSelected] = useState<Area[]>(selectedIds.map(id => areas.find(a => a.id === id) ?? { id, name: id, nameBn: null, type: "" }));
  const [type, setType] = useState("DISTRICT");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Area[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const name = (a: Area) => lang === "bn" ? a.nameBn || a.name : a.name;

  async function search(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      const params = new URLSearchParams({ type, isActive: "true", limit: "100", q: query.trim() });
      const data = await readAdminJson<{ areas: Area[] }>(await adminFetch(`/api/admin/areas?${params}`));
      setResults(data.areas);
    } catch (e) { setError(e instanceof Error ? e.message : pick("এলাকা লোড করা যায়নি।", "Could not load areas.")); }
    finally { setBusy(false); }
  }
  async function save() {
    setBusy(true); setError(null); setSaved(false);
    try {
      await readAdminJson(await adminFetch(`/api/admin/partner-verifications/${role}/${encodeURIComponent(id)}/service-coverage`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ areaIds: selected.map(a => a.id) }),
      }));
      setSaved(true); await onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : pick("সংরক্ষণ করা যায়নি।", "Could not save.")); }
    finally { setBusy(false); }
  }
  return <EditorDisclosure title={pick("সেবা এলাকা সম্পাদনা", "Edit service coverage")}>
    <div className="space-y-3">
      <p className="text-sm text-[var(--pd-admin-muted)]">{pick("এখানে সংরক্ষণ করলে অনুমোদিত এলাকা বদলাবে এবং অপেক্ষমাণ পরিবর্তন বাতিল হতে পারে।", "Saving updates approved coverage and may supersede a pending request.")}</p>
      {role !== "DOCTOR" ? <UnionCoveragePicker role={role} saved={areas.filter(a => selectedIds.includes(a.id))}
        selected={selected.map(a => a.id)} onChange={ids => { setSaved(false); setSelected(ids.map(id => ({ id, name: id, nameBn: null, type: "UNION" }))); }} /> : <>
      <ul className="space-y-1">{selected.map(a => <li key={a.id} className="flex items-center justify-between gap-2 text-sm">
        <span>{name(a)}</span><AdminActionButton variant="secondary" disabled={busy} onClick={() => { setSaved(false); setSelected(s => s.filter(v => v.id !== a.id)); }}>
          {pick("সরান", "Remove")}</AdminActionButton></li>)}</ul>
      <form onSubmit={e => void search(e)} className="grid gap-2 sm:grid-cols-[auto_1fr_auto]">
        <select aria-label={pick("এলাকার ধরন", "Area type")} className={field} value={type} onChange={e => { setType(e.target.value); setResults(null); }}>
          <option value="DISTRICT">{pick("জেলা", "District")}</option>
        </select>
        <input className={field} aria-label={pick("এলাকার নাম", "Area name")} placeholder={pick("এলাকার নাম", "Area name")} value={query} onChange={e => setQuery(e.target.value)} />
        <AdminActionButton type="submit" variant="secondary" disabled={busy}>{pick("খুঁজুন", "Search")}</AdminActionButton>
      </form>
      {results && <div className="flex flex-wrap gap-2">{results.length ? results.map(a => <AdminActionButton key={a.id} variant="secondary"
        disabled={busy || selected.some(s => s.id === a.id)} onClick={() => { setSaved(false); setSelected(s => [...s, a]); }}>{name(a)}</AdminActionButton>)
        : <p className="text-sm">{pick("এলাকা পাওয়া যায়নি।", "No areas found.")}</p>}</div>}
      </>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {saved && <p role="status" className="text-sm">{pick("এলাকা সংরক্ষিত হয়েছে।", "Coverage saved.")}</p>}
      <AdminActionButton disabled={busy} onClick={() => void save()}>{pick("এলাকা সংরক্ষণ", "Save coverage")}</AdminActionButton>
    </div>
  </EditorDisclosure>;
}

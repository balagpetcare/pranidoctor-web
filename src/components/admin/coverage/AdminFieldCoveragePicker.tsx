"use client";

import { useEffect, useState } from "react";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminInputClass } from "@/components/admin-ui/form-styles";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import type { AdminAreaRow } from "@/types/admin-areas";

type Area = Pick<AdminAreaRow, "id" | "name" | "nameBn" | "isActive"> & { type: string };

export function AdminFieldCoveragePicker({ selected, initialAreas, onChange }: {
  selected: string[]; initialAreas: Area[]; onChange: (ids: string[]) => void;
}) {
  const { pick, lang } = useAdminI18n();
  const [type, setType] = useState("DISTRICT");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Area[]>([]);
  const [known, setKnown] = useState<Record<string, Area>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    setKnown(old => ({ ...old, ...Object.fromEntries(initialAreas.map(a => [a.id, a])) }));
  }, [initialAreas]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(false);
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ type, q: query.trim(), isActive: "true", limit: "100" });
        const data = await readAdminJson<{ areas: Area[] }>(await adminFetch("/api/admin/areas?" + params));
        if (!cancelled) {
          setResults(data.areas);
          setKnown(old => ({ ...old, ...Object.fromEntries(data.areas.map(a => [a.id, a])) }));
        }
      } catch { if (!cancelled) { setError(true); setResults([]); } }
      finally { if (!cancelled) setLoading(false); }
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [type, query, retry]);
  const name = (a: Area) => lang === "bn" ? a.nameBn ?? a.name : a.name;
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]);
  return <div className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-2">
      <select className={adminInputClass()} value={type} onChange={e => setType(e.target.value)}
        aria-label={pick("এলাকার ধরন", "Area type")}>
        <option value="DISTRICT">{pick("জেলা", "District")}</option>
        <option value="UPAZILA">{pick("উপজেলা", "Upazila")}</option>
        <option value="UNION">{pick("ইউনিয়ন", "Union")}</option>
      </select>
      <input className={adminInputClass()} value={query} onChange={e => setQuery(e.target.value)}
        placeholder={pick("এলাকার নাম খুঁজুন", "Search areas")} aria-label={pick("এলাকার নাম খুঁজুন", "Search areas")} />
    </div>
    {!!selected.length && <div className="flex flex-wrap gap-2">
      {selected.map(id => <button key={id} type="button" onClick={() => toggle(id)}
        className="rounded-lg bg-[#ff6c2f]/10 px-3 py-1.5 text-sm font-medium text-orange-700 hover:bg-[#ff6c2f]/20 dark:text-orange-300"
        aria-label={pick("সরান", "Remove") + " " + (known[id] ? name(known[id]) : id)}>
        {known[id] ? name(known[id]) : id} ×
      </button>)}
    </div>}
    {loading ? <p className="text-sm">{pick("লোড হচ্ছে…", "Loading…")}</p> : error ?
      <button type="button" onClick={() => setRetry(x => x + 1)}>{pick("আবার চেষ্টা করুন", "Retry")}</button> :
      <div className="max-h-52 overflow-y-auto rounded-lg border border-[var(--pd-admin-border)] p-2">
        {results.length ? results.map(a => <label key={a.id} className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-[var(--pd-admin-app-bg)]">
          <input type="checkbox" className="size-4 shrink-0 accent-[#ff6c2f]" checked={selected.includes(a.id)} onChange={() => toggle(a.id)} />{name(a)}
        </label>) : <p className="p-2 text-sm">{pick("কোনো এলাকা পাওয়া যায়নি।", "No areas found.")}</p>}
      </div>}
    <p className="text-sm text-[var(--pd-admin-muted)]">{pick("বড় এলাকা বাছলে তার অধীন এলাকা আলাদা করে বাছবেন না।", "Avoid selecting a subarea of an already selected area.")}</p>
  </div>;
}


"use client";

import { useEffect, useState } from "react";

import { portalFetch } from "@/lib/portal/api";

import { PortalStepUpDialog } from "./PortalStepUpDialog";
import { usePortalLang } from "./usePortalLang";

type Row = { key: Record<string, string>; count: number | null; suppressed: boolean; extra?: Record<string, number | null> };
type Result = { dimensions: string[]; minCell: number; rows: Row[]; total: number | null };

function thisMonth(offset = 0): string {
  const d = new Date();
  d.setMonth(d.getMonth() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function UsageView({
  endpoint,
  title,
  dimensions,
  withPregnancy,
}: Readonly<{ endpoint: string; title: string; dimensions: { value: string; label: string }[]; withPregnancy?: boolean }>) {
  const { t } = usePortalLang();
  const [from, setFrom] = useState(thisMonth(-5));
  const [to, setTo] = useState(thisMonth());
  const [first, setFirst] = useState("month");
  const [second, setSecond] = useState("");
  const [data, setData] = useState<Result | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [stepUp, setStepUp] = useState(false);
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    setMsg(null);
    const groupBy = [first, second].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(",");
    const r = await portalFetch<Result>(`${endpoint}?from=${from}&to=${to}&groupBy=${groupBy}`);
    setBusy(false);
    if (r.ok) setData(r.data);
    else {
      setData(null);
      setMsg(r.code === "NO_GRANT" ? t.noGrant : r.message);
    }
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, []);

  useEffect(() => {
    const open = () => setStepUp(true);
    window.addEventListener("portal-step-up-required", open);
    return () => window.removeEventListener("portal-step-up-required", open);
  }, []);

  const canExport = true;
  const select = "mt-1 rounded-md border border-zinc-300 px-2 py-1.5 text-sm";
  const dimLabel = (v: string) => dimensions.find((d) => d.value === v)?.label ?? v;


  return (
    <section className="space-y-4">
      <PortalStepUpDialog open={stepUp} onClose={() => setStepUp(false)} onVerified={() => { window.location.href = `/api/portal/${endpoint.replace("/usage", "/export")}?from=${from}&to=${to}&groupBy=${[first, second].filter(Boolean).join(",")}`; }} />
      <h1 className="text-xl font-semibold">{title}</h1>
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-zinc-200 bg-white p-4">
        <label className="text-sm">{t.from}<input type="month" value={from} onChange={(e) => setFrom(e.target.value)} className={`block ${select}`} /></label>
        <label className="text-sm">{t.to}<input type="month" value={to} onChange={(e) => setTo(e.target.value)} className={`block ${select}`} /></label>
        <label className="text-sm">{t.groupBy}
          <select value={first} onChange={(e) => setFirst(e.target.value)} className={`block ${select}`}>
            {dimensions.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </label>
        <label className="text-sm">+
          <select value={second} onChange={(e) => setSecond(e.target.value)} className={`block ${select}`}>
            <option value="">—</option>
            {dimensions.filter((d) => d.value !== first).map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => void load()} disabled={busy} className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">{busy ? "…" : t.load}</button>
        {canExport ? <button type="button" onClick={() => setStepUp(true)} className="rounded-md border border-emerald-700 px-4 py-2 text-sm font-medium text-emerald-800">{t.export}</button> : null}
      </div>
      <p className="text-xs text-zinc-500">{t.privacyNote}</p>
      {msg ? <p role="alert" className="text-sm text-red-600">{msg}</p> : null}
      {data ? (
        data.rows.length === 0 ? (
          <p className="text-sm text-zinc-600">{t.noData}</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-zinc-50 text-zinc-600">
                <tr>
                  {data.dimensions.map((d) => <th key={d} className="px-3 py-2">{dimLabel(d)}</th>)}
                  <th className="px-3 py-2 text-right">{t.count}</th>
                  {withPregnancy ? (<><th className="px-3 py-2 text-right">{t.pregConfirmed}</th><th className="px-3 py-2 text-right">{t.pregNot}</th><th className="px-3 py-2 text-right">{t.pregUnknown}</th></>) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.rows.map((r, i) => (
                  <tr key={i}>
                    {data.dimensions.map((d) => <td key={d} className="px-3 py-2">{r.key[d]}</td>)}
                    <td className="px-3 py-2 text-right">{r.suppressed || r.count === null ? <span className="text-zinc-400">{t.hidden}</span> : r.count}</td>
                    {withPregnancy ? (<><td className="px-3 py-2 text-right">{r.extra?.confirmed ?? "—"}</td><td className="px-3 py-2 text-right">{r.extra?.notPregnant ?? "—"}</td><td className="px-3 py-2 text-right">{r.extra?.unknown ?? "—"}</td></>) : null}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-zinc-50 font-medium">
                  <td className="px-3 py-2" colSpan={data.dimensions.length}>{t.total}</td>
                  <td className="px-3 py-2 text-right">{data.total ?? "—"}</td>
                  {withPregnancy ? <td colSpan={3} /> : null}
                </tr>
              </tfoot>
            </table>
          </div>
        )
      ) : null}
    </section>
  );
}

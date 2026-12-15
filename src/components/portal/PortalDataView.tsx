"use client";
import { useCallback, useEffect, useState } from "react";
import { portalFetch, post } from "@/lib/portal/api";

export function PortalDataView({ endpoint, title, submit }: { endpoint: string; title: string; submit?: { label: string; body: Record<string, unknown> } }) {
  const [data, setData] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [sent, setSent] = useState(false);
  const load = useCallback(async () => { setBusy(true); setError(null); const r = await portalFetch<unknown>(endpoint); setBusy(false); if (r.ok) setData(r.data); else setError(r.message); }, [endpoint]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);
  async function submitForm() { if (!submit) return; const r = await post(endpoint, submit.body); if (r.ok) { setSent(true); void load(); } else setError(r.message); }
  return <section><header className="portal-page-header"><div><h2 className="portal-page-title text-xl">{title}</h2><p className="portal-page-description">Secure portal records and aggregate data.</p></div>{submit ? <button type="button" onClick={() => void submitForm()} className="portal-button">{submit.label}</button> : null}</header>{sent ? <p className="mb-3 text-sm text-green-700">Action completed.</p> : null}{busy ? <div className="portal-card portal-card-body text-sm text-slate-500">Loading records...</div> : null}{error ? <div role="alert" className="portal-card portal-card-body text-sm text-red-600">{error} <button type="button" onClick={() => void load()} className="underline">Try again</button></div> : null}{!busy && !error && !data ? <div className="portal-card portal-card-body text-sm text-slate-600">No records available.</div> : null}{data ? <pre className="portal-card overflow-x-auto p-5 text-xs leading-6">{JSON.stringify(data, null, 2)}</pre> : null}</section>;
}

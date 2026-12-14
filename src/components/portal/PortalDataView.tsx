"use client";

import { useEffect, useState } from "react";
import { portalFetch, post } from "@/lib/portal/api";
import { usePortalLang } from "./usePortalLang";

type Props = { endpoint: string; title: string; submit?: { label: string; body: Record<string, unknown> } };
export function PortalDataView({ endpoint, title, submit }: Props) {
  const { t } = usePortalLang();
  const [data, setData] = useState<unknown>(null); const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(true); const [sent, setSent] = useState(false);
  async function load() { setBusy(true); const r = await portalFetch<unknown>(endpoint); setBusy(false); if (r.ok) setData(r.data); else setError(r.message); }
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, [endpoint]);
  async function submitForm() { if (!submit) return; const r = await post(endpoint, submit.body); if (r.ok) { setSent(true); void load(); } else setError(r.message); }
  return <section className="space-y-4"><h1 className="text-xl font-semibold">{title}</h1>{submit ? <button type="button" onClick={() => void submitForm()} className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white">{submit.label}</button> : null}{sent ? <p className="text-sm text-emerald-700">{t.accepted}</p> : null}{busy ? <p className="text-sm text-zinc-500">লোড হচ্ছে…</p> : null}{error ? <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}<button type="button" onClick={() => void load()} className="ml-3 underline">আবার চেষ্টা</button></div> : null}{!busy && !error && !data ? <p className="text-sm text-zinc-600">{t.noData}</p> : null}{data ? <pre className="overflow-x-auto rounded-lg border border-zinc-200 bg-white p-4 text-xs leading-6">{JSON.stringify(data, null, 2)}</pre> : null}</section>;
}

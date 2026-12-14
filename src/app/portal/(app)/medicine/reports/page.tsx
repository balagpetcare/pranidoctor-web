"use client";

import { useEffect, useState } from "react";
import { portalFetch, post } from "@/lib/portal/api";

type Report = { id: string; category: string; severity: string; description: string; status: string; companyResponse?: string | null; createdAt: string };
export default function Page() {
  const [rows, setRows] = useState<Report[]>([]); const [error, setError] = useState(""); const [response, setResponse] = useState<Record<string, string>>({}); const [busy, setBusy] = useState("");
  async function load() { setError(""); const r = await portalFetch<Report[]>("medicine/reports"); if (r.ok) setRows(r.data); else setError(r.message); }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, []);
  async function respond(id: string) { setBusy(id); const r = await post(`medicine/reports/${id}/respond`, { response: response[id] ?? "" }); setBusy(""); if (r.ok) { setResponse(v => ({ ...v, [id]: "" })); void load(); } else setError(r.message); }
  return <section className="space-y-5"><h1 className="text-xl font-semibold">ওষুধের মান ও অভিযোগ</h1>{error ? <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}<button className="ml-3 underline" onClick={() => void load()}>আবার চেষ্টা</button></div> : null}{!rows.length ? <p className="text-sm text-zinc-600">কোনো রিপোর্ট নেই।</p> : rows.map(r => <article key={r.id} className="rounded-lg border border-zinc-200 bg-white p-4"><div className="flex flex-wrap justify-between gap-2"><h2 className="font-medium">{r.category} · {r.severity}</h2><span className="text-sm text-zinc-500">{r.status}</span></div><p className="mt-3 whitespace-pre-wrap text-sm text-zinc-700">{r.description}</p>{r.companyResponse ? <p className="mt-3 border-l-2 border-emerald-600 pl-3 text-sm">উত্তর: {r.companyResponse}</p> : <div className="mt-4 space-y-2"><label className="block text-sm font-medium">আপনার উত্তর<textarea value={response[r.id] ?? ""} onChange={e => setResponse(v => ({ ...v, [r.id]: e.target.value }))} className="mt-1 min-h-24 w-full rounded-md border p-2" /></label><button disabled={busy === r.id} onClick={() => void respond(r.id)} className="rounded-md bg-emerald-700 px-3 py-2 text-sm text-white disabled:opacity-50">উত্তর জমা দিন</button></div>}</article>)}</section>;
}

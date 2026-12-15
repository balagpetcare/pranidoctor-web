"use client";
import { useState } from "react";
import { PortalDataView } from "@/components/portal/PortalDataView";
import { post } from "@/lib/portal/api";
export default function Page() {
  const [subject, setSubject] = useState(""); const [description, setDescription] = useState(""); const [sent, setSent] = useState(false); const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) { e.preventDefault(); setError(null); const r = await post("semen/tickets", { subject, description, priority: "MEDIUM" }); if (!r.ok) setError(r.message); else { setSent(true); setSubject(""); setDescription(""); } }
  return <div className="space-y-6"><PortalDataView endpoint="semen/tickets" title="Support tickets" /><section className="rounded-lg border border-zinc-200 bg-white p-5"><h2 className="text-lg font-semibold">Open a ticket</h2><form onSubmit={submit} className="mt-4 grid gap-3"><input required minLength={3} value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject" className="rounded-md border p-2" /><textarea required minLength={5} value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe the issue" className="min-h-28 rounded-md border p-2" /><button className="w-fit rounded-md bg-emerald-700 px-4 py-2 text-white">Submit ticket</button>{sent ? <p className="text-sm text-emerald-700">Ticket submitted.</p> : null}{error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}</form></section></div>;
}

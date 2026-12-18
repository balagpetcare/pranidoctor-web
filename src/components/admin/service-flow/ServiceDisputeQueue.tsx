"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Item = {
  requestId: string;
  disputeId: string;
  status: string;
  serviceTitle: string | null;
  amountBdt: number;
  providerClaim: string | null;
  customerClaim: string | null;
  createdAt: string;
  proofCount: number;
};
type Overview = {
  requestId: string;
  status: string;
  deliveryMode: string | null;
  serviceTitle: string | null;
  prepaidBdt: number;
  servicePin: { lat: number; lng: number } | null;
  providerTrail: { lat: number; lng: number; at: string }[];
  location: unknown;
  proofs: { id: string; kind: string; mediaUrl: string; lat: number | null; lng: number | null; takenAt: string }[];
  dispute: { id: string; status: string; providerClaim: string | null; customerClaim: string | null; decision: string | null } | null;
  payments: { id: string; amountBdt: number; status: string; providerNetBdt: number }[];
  canRelease: boolean;
};

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";

function osmEmbed(lat: number, lng: number): string {
  const d = 0.004;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d},${lat - d},${lng + d},${lat + d}&layer=mapnik&marker=${lat},${lng}`;
}
const osmLink = (lat: number, lng: number) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;

export function ServiceDisputeQueue() {
  const [status, setStatus] = useState<"OPEN" | "RESOLVED">("OPEN");
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sel, setSel] = useState<Overview | null>(null);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const d = await readAdminJson<{ items: Item[] }>(await adminFetch(`/api/admin/service-disputes?status=${status}`));
      setItems(d.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [status]);
  useEffect(() => {
    void load();
  }, [load]);

  async function open(id: string) {
    setMsg(null);
    setNote("");
    try {
      setSel(await readAdminJson<Overview>(await adminFetch(`/api/admin/service-disputes/${id}`)));
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }

  async function decide(decision: "RELEASE_TO_PROVIDER" | "REFUND_TO_CUSTOMER") {
    if (!sel) return;
    setBusy(true);
    setMsg(null);
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/service-disputes/${sel.requestId}/decide`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, note }),
        }),
      );
      setMsg("সিদ্ধান্ত কার্যকর হয়েছে");
      setSel(null);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "সিদ্ধান্ত কার্যকর হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!items) return <AdminLoadingState message="লোড হচ্ছে…" />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="সেবা যাচাই ও বিরোধ"
        description="OTP ছাড়া সম্পন্ন দাবি বা গ্রাহকের আপত্তি। সার্ভিস পিন ও ডাক্তারের লোকেশন ট্রেইল, প্রমাণ দেখে টাকা ছাড় বা ফেরতের সিদ্ধান্ত নিন।"
      />
      <div className="flex gap-2 text-sm">
        {(["OPEN", "RESOLVED"] as const).map((s) => (
          <button key={s} type="button" onClick={() => { setStatus(s); setSel(null); }} className={`rounded-lg border px-3 py-1 ${status === s ? "bg-emerald-600 text-white" : ""}`}>
            {s === "OPEN" ? "অপেক্ষমাণ" : "নিষ্পত্তি হয়েছে"}
          </button>
        ))}
      </div>

      <AdminFormSection title={`তালিকা (${items.length})`} description="">
        {items.length === 0 ? <p className="text-sm">কিছু নেই।</p> : (
          <ul className="divide-y divide-zinc-200 text-sm dark:divide-zinc-700">
            {items.map((i) => (
              <li key={i.disputeId} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <div className="font-medium">{i.serviceTitle ?? "সেবা"} — ৳{i.amountBdt}</div>
                  <div className="text-xs opacity-70">{new Date(i.createdAt).toLocaleString("bn-BD")} · প্রমাণ {i.proofCount}টি</div>
                </div>
                <button type="button" className="rounded-lg border px-3 py-1" onClick={() => void open(i.requestId)}>খুলুন</button>
              </li>
            ))}
          </ul>
        )}
      </AdminFormSection>

      <AdminToastNotice message={msg} kind="info" />

      {sel ? (
        <AdminFormSection title={`${sel.serviceTitle ?? "সেবা"} — ${sel.status}`} description={`প্রিপেইড ৳${sel.prepaidBdt}`}>
          <div className="space-y-4 text-sm">
            <div className="grid gap-2 sm:grid-cols-2">
              <div><b>ডাক্তারের দাবি:</b> {sel.dispute?.providerClaim ?? "—"}</div>
              <div><b>গ্রাহকের দাবি:</b> {sel.dispute?.customerClaim ?? "—"}</div>
            </div>
            {sel.servicePin ? (
              <div>
                <div className="mb-1"><b>সার্ভিস পিন</b> · <a className="underline" target="_blank" rel="noreferrer" href={osmLink(sel.servicePin.lat, sel.servicePin.lng)}>OpenStreetMap-এ খুলুন</a></div>
                <iframe title="service-pin" className="h-64 w-full rounded-lg border" src={osmEmbed(sel.servicePin.lat, sel.servicePin.lng)} />
              </div>
            ) : <p>সার্ভিস পিন নেই।</p>}
            <div>
              <b>ডাক্তারের ট্রেইল ({sel.providerTrail.length} পয়েন্ট)</b>
              {sel.providerTrail.length === 0 ? <span> — নেই</span> : (
                <ul className="mt-1 max-h-40 overflow-auto text-xs">
                  {sel.providerTrail.slice(-30).map((t) => (
                    <li key={t.at}>
                      {new Date(t.at).toLocaleTimeString("bn-BD")} — <a className="underline" target="_blank" rel="noreferrer" href={osmLink(t.lat, t.lng)}>{t.lat.toFixed(5)}, {t.lng.toFixed(5)}</a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <b>প্রমাণ ({sel.proofs.length})</b>
              <ul className="mt-1 space-y-1">
                {sel.proofs.map((p) => (
                  <li key={p.id}>
                    {p.kind} — <a className="underline" target="_blank" rel="noreferrer" href={p.mediaUrl}>দেখুন</a>
                    {p.lat != null && p.lng != null ? <> · <a className="underline" target="_blank" rel="noreferrer" href={osmLink(p.lat, p.lng)}>লোকেশন</a></> : null}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <b>পেমেন্ট</b>
              <ul>{sel.payments.map((p) => <li key={p.id}>৳{p.amountBdt} ({p.status}) — ডাক্তারের নেট ৳{p.providerNetBdt}</li>)}</ul>
            </div>
            {status === "OPEN" ? (
              <div className="grid max-w-xl gap-2">
                <textarea className={input} rows={3} placeholder="সিদ্ধান্তের কারণ (কমপক্ষে ৩ অক্ষর)" value={note} onChange={(e) => setNote(e.target.value)} />
                {!sel.canRelease ? <p className="text-xs text-amber-600">ডাক্তারকে টাকা ছাড় করতে পর্যাপ্ত প্রমাণ (ছবি/লোকেশন) লাগবে; না থাকলে শুধু ফেরত দেওয়া যাবে।</p> : null}
                <div className="flex gap-2">
                  <button type="button" disabled={busy || note.trim().length < 3 || !sel.canRelease} onClick={() => void decide("RELEASE_TO_PROVIDER")} className="rounded-lg bg-emerald-600 px-4 py-2 text-white disabled:opacity-50">ডাক্তারকে ছাড় করুন</button>
                  <button type="button" disabled={busy || note.trim().length < 3} onClick={() => void decide("REFUND_TO_CUSTOMER")} className="rounded-lg bg-rose-600 px-4 py-2 text-white disabled:opacity-50">গ্রাহককে ফেরত দিন</button>
                </div>
              </div>
            ) : <p>সিদ্ধান্ত: {sel.dispute?.decision ?? "—"}</p>}
          </div>
        </AdminFormSection>
      ) : null}
    </div>
  );
}

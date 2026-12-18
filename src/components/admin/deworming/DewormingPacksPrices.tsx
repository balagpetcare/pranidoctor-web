"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { Field } from "../vaccination/ui";

import { apiSend, inputCls, smallBtn, dangerBtn, useFlash } from "./api";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

export type PriceRow = { id: string; priceKind: string; amountBdt: string | number; effectiveFrom: string; source: string | null };
export type PackRow = { id: string; packType: string; quantity: string | number; unit: string; packLabel: string | null; isActive: boolean; prices: PriceRow[] };

const PACK_TYPES: [string, string][] = [["VIAL", "ভায়াল"], ["BOTTLE", "বোতল"], ["PACK", "প্যাকেট"], ["SACHET", "স্যাশে"], ["BLISTER", "ব্লিস্টার/স্ট্রিপ"], ["BOX", "বক্স"], ["UNIT", "একক"], ["TUBE", "টিউব"], ["JAR", "জার"], ["OTHER", "অন্যান্য"]];
const UNITS: [string, string][] = [["ML", "মি.লি."], ["L", "লিটার"], ["G", "গ্রাম"], ["KG", "কেজি"], ["BOLUS", "বোলাস"], ["TABLET", "ট্যাবলেট"], ["SACHET", "স্যাশে"], ["DOSE", "ডোজ"], ["PIECE", "পিস"]];
const bnType = (v: string) => PACK_TYPES.find((x) => x[0] === v)?.[1] ?? v;
const bnUnit = (v: string) => UNITS.find((x) => x[0] === v)?.[1] ?? v;
const day = (s: string) => s.slice(0, 10);

/** Current MRP = latest effectiveFrom not in the future. */
export function currentMrp(prices: PriceRow[], today = new Date().toISOString().slice(0, 10)): PriceRow | null {
  let best: PriceRow | null = null;
  for (const p of prices) if (p.priceKind === "MRP" && day(p.effectiveFrom) <= today && (!best || day(p.effectiveFrom) > day(best.effectiveFrom))) best = p;
  return best;
}
export const packText = (k: PackRow) => `${Number(k.quantity)} ${bnUnit(k.unit)} ${bnType(k.packType)}`;

export function PacksEditor({ productId, packs, onChanged }: Readonly<{ productId: string; packs: PackRow[]; onChanged: () => Promise<void> | void }>) {
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const [np, setNp] = useState({ packType: "VIAL", quantity: "", unit: "ML" });
  const [price, setPrice] = useState<{ packId: string; amount: string; date: string; source: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  function addPack() {
    const q = Number(np.quantity);
    if (!(q > 0)) { setErr("পরিমাণ ০-এর বেশি লিখুন।"); return; }
    setErr(null);
    void run(() => apiSend(`/products/${productId}/packs`, "POST", { packType: np.packType, quantity: q, unit: np.unit }), "প্যাক যোগ হয়েছে", async () => { await onChanged(); setNp({ ...np, quantity: "" }); });
  }
  function addPrice() {
    if (!price) return;
    const a = Number(price.amount);
    if (!(a > 0)) { setErr("দাম ০-এর বেশি লিখুন।"); return; }
    if (!price.date) { setErr("কার্যকরের তারিখ দিন।"); return; }
    setErr(null);
    void run(() => apiSend(`/products/${productId}/packs/${price.packId}/prices`, "POST", { amountBdt: a, effectiveFromKey: price.date, priceKind: "MRP", source: price.source.trim() || null }), "দাম যোগ হয়েছে (পুরনো দাম ইতিহাসে থাকবে)", async () => { await onChanged(); setPrice(null); });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />
        <AdminToastNotice message={err} kind="error" />
        {packs.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">এখনো কোনো প্যাক নেই।</p> : null}
        {packs.map((k) => {
          const cur = currentMrp(k.prices);
          return (
            <div key={k.id} className="rounded-lg border border-[var(--pd-admin-border)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><span className="font-medium">{packText(k)}</span> <span className="text-sm text-[var(--pd-admin-muted)]">{cur ? `— ৳${Number(cur.amountBdt)} (${day(cur.effectiveFrom)} থেকে)` : "— দাম নেই"}</span></div>
                <div className="flex gap-1">
                  <button className={smallBtn} onClick={() => setPrice({ packId: k.id, amount: "", date: new Date().toISOString().slice(0, 10), source: "" })}>+ দাম</button>
                  <button className={dangerBtn} disabled={busy} onClick={async () => { if (await adminConfirm("প্যাক ও এর দামের ইতিহাস মুছবেন?")) void run(() => apiSend(`/products/${productId}/packs/${k.id}`, "DELETE"), "প্যাক মুছেছে", onChanged); }}>মুছুন</button>
                </div>
              </div>
              {k.prices.length ? (
                <ul className="mt-2 space-y-0.5 text-xs text-[var(--pd-admin-muted)]">
                  {[...k.prices].sort((a, b) => (day(a.effectiveFrom) < day(b.effectiveFrom) ? 1 : -1)).map((p) => <li key={p.id}>{day(p.effectiveFrom)} · {p.priceKind} ৳{Number(p.amountBdt)}{p.source ? ` · ${p.source}` : ""}</li>)}
                </ul>
              ) : null}
              {price?.packId === k.id ? (
                <div className="mt-3 grid gap-2 sm:grid-cols-4">
                  <Field label="দাম (৳)"><input className={inputCls} inputMode="decimal" value={price.amount} onChange={(e) => setPrice({ ...price, amount: e.target.value })} /></Field>
                  <Field label="কার্যকরের তারিখ"><input type="date" className={inputCls} value={price.date} onChange={(e) => setPrice({ ...price, date: e.target.value })} /></Field>
                  <Field label="সূত্র"><input className={inputCls} placeholder="কোম্পানির তালিকা…" value={price.source} onChange={(e) => setPrice({ ...price, source: e.target.value })} /></Field>
                  <div className="flex items-end gap-1"><AdminActionButton disabled={busy} onClick={addPrice}>যোগ</AdminActionButton><AdminActionButton variant="secondary" onClick={() => setPrice(null)}>বাতিল</AdminActionButton></div>
                </div>
              ) : null}
            </div>
          );
        })}
        <fieldset className="grid gap-2 rounded-lg border border-dashed border-[var(--pd-admin-border)] p-3 sm:grid-cols-4">
          <legend className="px-1 text-sm font-semibold">নতুন প্যাক</legend>
          <Field label="ধরন"><select className={inputCls} value={np.packType} onChange={(e) => setNp({ ...np, packType: e.target.value })}>{PACK_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="পরিমাণ"><input className={inputCls} inputMode="decimal" value={np.quantity} onChange={(e) => setNp({ ...np, quantity: e.target.value })} /></Field>
          <Field label="একক"><select className={inputCls} value={np.unit} onChange={(e) => setNp({ ...np, unit: e.target.value })}>{UNITS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <div className="flex items-end"><AdminActionButton disabled={busy} onClick={addPack}>প্যাক যোগ</AdminActionButton></div>
        </fieldset>
      </div>
    </div>
  );
}

type Report = { dryRun: boolean; parsed: number; parseErrors: { line: number; message: string }[]; counts: Record<string, number>; applied: number; rows: { line: number; productCode: string; action: string; message: string | null }[] };
const ACTION_BN: Record<string, string> = { ADD_PRICE: "নতুন দাম যোগ হবে", NEW_PACK_AND_PRICE: "নতুন প্যাক + দাম", UNCHANGED: "অপরিবর্তিত", UNKNOWN_PRODUCT: "প্রোডাক্ট কোড নেই", PRICE_EXISTS_DIFFERENT: "একই তারিখে অন্য দাম", ERROR: "ত্রুটি" };

export function BulkPricesModal({ onClose, onDone }: Readonly<{ onClose: () => void; onDone: () => Promise<void> | void }>) {
  const [csv, setCsv] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function go(dryRun: boolean) {
    if (!csv.trim()) { setErr("CSV ফাইল বা লেখা দিন।"); return; }
    setBusy(true); setErr(null);
    try {
      const r = await apiSend<Report>("/bulk-prices", "POST", { csv, dryRun });
      setReport(r);
      if (!dryRun) await onDone();
    } catch (e) { setErr(e instanceof Error ? e.message : "ব্যর্থ"); } finally { setBusy(false); }
  }
  const actionable = (report?.counts.ADD_PRICE ?? 0) + (report?.counts.NEW_PACK_AND_PRICE ?? 0);

  return (
    <AdminModal title="বাল্ক দাম হালনাগাদ (CSV)" description="হেডার: productCode,packType,quantity,unit,amountBdt,effectiveFrom[,priceKind][,source]। আগে প্রিভিউ দেখুন, তারপর প্রয়োগ করুন।" onClose={onClose} footer={<div className="flex justify-end gap-2"><AdminActionButton variant="secondary" onClick={onClose}>বন্ধ</AdminActionButton><AdminActionButton disabled={busy} onClick={() => void go(true)}>প্রিভিউ</AdminActionButton><AdminActionButton disabled={busy || !report?.dryRun || actionable === 0} onClick={() => void go(false)}>প্রয়োগ ({actionable})</AdminActionButton></div>}>
      <div className="space-y-3">
        <AdminToastNotice message={err} kind="error" />
        <input type="file" accept=".csv,text/csv" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setCsv(await f.text()); setReport(null); } }} />
        <textarea className={inputCls} rows={6} placeholder="অথবা CSV এখানে পেস্ট করুন" value={csv} onChange={(e) => { setCsv(e.target.value); setReport(null); }} />
        {report ? (
          <div className="space-y-2 text-sm">
            <p className="font-medium">{report.dryRun ? "প্রিভিউ (কিছু লেখা হয়নি)" : `প্রয়োগ হয়েছে: ${report.applied}টি`} — পড়া গেছে {report.parsed}টি সারি</p>
            <ul className="text-xs">{Object.entries(report.counts).map(([k, v]) => <li key={k}>{ACTION_BN[k] ?? k}: {v}</li>)}</ul>
            <AdminToastNotice kind="error" duration={12000} message={report.parseErrors.length
              ? `CSV পড়তে ${report.parseErrors.length}টি ত্রুটি হয়েছে। প্রিভিউতে বিস্তারিত দেখুন।` : null} />
            {report.parseErrors.length ? <details className="text-xs"><summary className="cursor-pointer">CSV ত্রুটির বিস্তারিত ({report.parseErrors.length})</summary><ul className="max-h-32 overflow-auto p-2">{report.parseErrors.map((e) => <li key={e.line}>সারি {e.line}: {e.message}</li>)}</ul></details> : null}
            {report.rows.some((r) => r.message) ? <ul className="max-h-32 overflow-auto rounded bg-amber-50 p-2 text-xs text-amber-800">{report.rows.filter((r) => r.message).map((r) => <li key={r.line}>সারি {r.line} ({r.productCode}): {r.message}</li>)}</ul> : null}
          </div>
        ) : null}
      </div>
    </AdminModal>
  );
}

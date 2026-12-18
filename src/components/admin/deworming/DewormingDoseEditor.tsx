"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useEffect, useState } from "react";

import { Field } from "../vaccination/ui";

import { apiSend, inputCls, smallBtn } from "./api";
import { FAMILIES, PREVIEW_WEIGHTS, draftToEntry, newDraft, type DoseBasis, type DoseUnitKind, type EntryDraft } from "./dose-shared";

type PreviewRow = { weightKg: number; ok: boolean; amountBn?: string; basisBn?: string; messageBn?: string };
type Preview = { issues: string[]; rows: PreviewRow[] };

/** One dose entry: edit on the left, live server-side preview for typical weights below. */
function EntryCard({ d, onChange, onRemove }: Readonly<{ d: EntryDraft; onChange: (d: EntryDraft) => void; onRemove: () => void }>) {
  const [pv, setPv] = useState<Preview | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const set = <K extends keyof EntryDraft>(k: K, v: EntryDraft[K]) => onChange({ ...d, [k]: v });
  const weights = [...PREVIEW_WEIGHTS, ...(Number(custom) > 0 ? [Number(custom)] : [])];

  useEffect(() => {
    const t = setTimeout(() => {
      apiSend<Preview>("/dose-preview", "POST", { spec: draftToEntry(d).spec, weights })
        .then((r) => { setPv(r); setErr(null); })
        .catch(() => { setPv(null); setErr("প্রিভিউ আনা যায়নি — তথ্য অসম্পূর্ণ হতে পারে।"); });
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(d), custom]);

  const num = (label: string, k: keyof EntryDraft, hint?: string) => (
    <Field label={label} hint={hint}><input className={inputCls} inputMode="decimal" value={String(d[k])} onChange={(e) => set(k, e.target.value as never)} /></Field>
  );

  return (
    <div className="space-y-3 rounded-lg border border-[var(--pd-admin-border)] p-3">
      <div className="flex flex-wrap items-center gap-3">
        {FAMILIES.map((f) => (
          <label key={f.value} className="flex items-center gap-1 text-sm">
            <input type="checkbox" checked={d.families.includes(f.value)} onChange={(e) => set("families", e.target.checked ? [...d.families, f.value] : d.families.filter((x) => x !== f.value))} />
            {f.label}
          </label>
        ))}
        <button type="button" className={`${smallBtn} ml-auto`} onClick={onRemove}>সারি মুছুন</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="কৃমির ধরন (কোড, কমা দিয়ে)" hint="ফাঁকা = সব ধরন"><input className={inputCls} value={d.targets} onChange={(e) => set("targets", e.target.value)} placeholder="FLUKES" /></Field>
        <Field label="ডোজের ধরন">
          <select className={inputCls} value={d.basis} onChange={(e) => set("basis", e.target.value as DoseBasis)}>
            <option value="PER_KG">কেজি প্রতি</option><option value="WEIGHT_BANDS">ওজন-তালিকা (লেবেলের টেবিল)</option><option value="FIXED">প্রাণীপ্রতি নির্দিষ্ট</option>
          </select>
        </Field>
        <Field label="ইউনিট">
          <select className={inputCls} value={d.unitKind} onChange={(e) => set("unitKind", e.target.value as DoseUnitKind)}>
            <option value="WHOLE_HALF">বোলাস/ট্যাবলেট (পূর্ণ বা অর্ধেক)</option><option value="WHOLE">পূর্ণ সংখ্যা</option><option value="VOLUME">মি.লি. (ইনজেকশন/সিরাপ)</option>
          </select>
        </Field>
        <Field label="ইউনিটের নাম"><input className={inputCls} value={d.unitLabelBn} onChange={(e) => set("unitLabelBn", e.target.value)} /></Field>
      </div>

      {d.basis === "PER_KG" ? (
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d.direct} onChange={(e) => set("direct", e.target.checked)} /> সরাসরি ইউনিট/কেজি (যেমন ইনজেকশন: ১ মি.লি. প্রতি ৫০ কেজি = ০.০২)</label>
          {d.direct ? num("ইউনিট প্রতি কেজি", "unitsPerKg") : (
            <div className="space-y-2">
              {d.ingredients.map((i, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-4">
                  <input className={inputCls} placeholder="উপাদান" value={i.name} onChange={(e) => set("ingredients", d.ingredients.map((x, j) => (j === idx ? { ...x, name: e.target.value } : x)))} />
                  <input className={inputCls} inputMode="decimal" placeholder="মি.গ্রা./কেজি" value={i.mgPerKg} onChange={(e) => set("ingredients", d.ingredients.map((x, j) => (j === idx ? { ...x, mgPerKg: e.target.value } : x)))} />
                  <input className={inputCls} inputMode="decimal" placeholder="প্রতি ইউনিটে মি.গ্রা." value={i.mgPerUnit} onChange={(e) => set("ingredients", d.ingredients.map((x, j) => (j === idx ? { ...x, mgPerUnit: e.target.value } : x)))} />
                  {d.ingredients.length > 1 ? <button type="button" className={smallBtn} onClick={() => set("ingredients", d.ingredients.filter((_, j) => j !== idx))}>বাদ</button> : null}
                </div>
              ))}
              <button type="button" className={smallBtn} onClick={() => set("ingredients", [...d.ingredients, { name: "", mgPerKg: "", mgPerUnit: "" }])}>+ উপাদান (কম্বিনেশন)</button>
            </div>
          )}
        </div>
      ) : null}
      {d.basis === "FIXED" ? num("নির্দিষ্ট ইউনিট (প্রাণীপ্রতি)", "fixedUnits") : null}
      {d.basis === "WEIGHT_BANDS" ? (
        <div className="space-y-2">
          {d.bands.map((b, idx) => (
            <div key={idx} className="grid gap-2 sm:grid-cols-4">
              <input className={inputCls} inputMode="decimal" placeholder="থেকে (কেজি)" value={b.fromKg} onChange={(e) => set("bands", d.bands.map((x, j) => (j === idx ? { ...x, fromKg: e.target.value } : x)))} />
              <input className={inputCls} inputMode="decimal" placeholder="পর্যন্ত (ফাঁকা = সীমাহীন)" value={b.toKg} onChange={(e) => set("bands", d.bands.map((x, j) => (j === idx ? { ...x, toKg: e.target.value } : x)))} />
              <input className={inputCls} inputMode="decimal" placeholder="ইউনিট" value={b.units} onChange={(e) => set("bands", d.bands.map((x, j) => (j === idx ? { ...x, units: e.target.value } : x)))} />
              {d.bands.length > 1 ? <button type="button" className={smallBtn} onClick={() => set("bands", d.bands.filter((_, j) => j !== idx))}>বাদ</button> : null}
            </div>
          ))}
          <p className="text-xs text-[var(--pd-admin-muted)]">লেবেলে &quot;২১–৪০, ৪১–৭৫&quot; লেখা থাকলে ২১–৪১, ৪১–৭৬ দিন (পরের সারির শুরু পর্যন্ত)।</p>
          <button type="button" className={smallBtn} onClick={() => set("bands", [...d.bands, { fromKg: "", toKg: "", units: "" }])}>+ ওজন-সারি</button>
          {num("টেবিলের ওপরের ওজনে: ইউনিট প্রতি কেজি", "extendUnitsPerKg", "লেবেলে '১ বোলাস প্রতি ৭৫ কেজি' থাকলে ১/৭৫ = ০.০১৩৩। ফাঁকা = টেবিলের বাইরে সংখ্যা দেখাবে না।")}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-5">
        {num("সর্বোচ্চ ইউনিট", "maxUnits")}
        {num("সর্বনিম্ন ওজন (কেজি)", "minWeightKg")}
        {num("সর্বোচ্চ ওজন (কেজি)", "maxWeightKg")}
        {num("কম ডোজ সীমা %", "tolerancePct", "ফাঁকা = ১০")}
        {num("বেশি ডোজ সীমা %", "toleranceOverPct", "ফাঁকা = কম-ডোজের সমান; লেবেলে পরিসর থাকলে বাড়ান")}
      </div>

      <div className="rounded-md bg-[var(--pd-admin-surface-muted,rgba(0,0,0,0.03))] p-2 text-sm">
        <div className="mb-1 flex items-center gap-2"><b>প্রিভিউ (সার্ভারের হিসাব)</b><input className={`${inputCls} !w-28`} inputMode="decimal" placeholder="অন্য ওজন" value={custom} onChange={(e) => setCustom(e.target.value)} /></div>
        <AdminToastNotice message={err} kind="error" />
        {pv?.issues.length ? <ul className="list-disc pl-5 text-red-600">{pv.issues.map((m) => <li key={m}>{m}</li>)}</ul> : null}
        {pv && pv.issues.length === 0 ? (
          <table className="w-full text-left text-xs">
            <tbody>
              {pv.rows.map((r) => (
                <tr key={r.weightKg} className="border-t border-[var(--pd-admin-border)]">
                  <td className="w-20 py-1">{r.weightKg} কেজি</td>
                  <td className={r.ok ? "font-semibold" : "text-amber-700"}>{r.ok ? r.amountBn : r.messageBn}</td>
                  <td className="text-[var(--pd-admin-muted)]">{r.ok ? r.basisBn : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>
    </div>
  );
}

export function DewormingDoseEditor({ drafts, onChange }: Readonly<{ drafts: EntryDraft[]; onChange: (d: EntryDraft[]) => void }>) {
  return (
    <div className="space-y-3">
      {drafts.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">ডোজ সেট নেই — অ্যাপ শুধু লেবেলের লেখা দেখাবে, নিজে হিসাব করবে না।</p> : null}
      {drafts.map((d, idx) => (
        <EntryCard key={idx} d={d} onChange={(x) => onChange(drafts.map((y, j) => (j === idx ? x : y)))} onRemove={() => onChange(drafts.filter((_, j) => j !== idx))} />
      ))}
      <button type="button" className={smallBtn} onClick={() => onChange([...drafts, newDraft()])}>+ ডোজের সারি (প্রজাতি/কৃমির ধরন অনুযায়ী)</button>
    </div>
  );
}

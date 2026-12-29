"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import Link from "next/link";
import { useMemo, useState } from "react";

import { KLASS_BN, KLASS_ORDER, LIST_HREF, limitSummary, show, type IngredientRow, type Limits } from "./ingredient-shared";

export type MandatoryItem = { code: string; minPercentDm: number };

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-zinc-600 dark:bg-zinc-950";
const btnPrimary =
  "inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";
const btnGhost =
  "inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-200";

/** Highest share of the ration's dry matter this feed may take for fattening (feed-list limit), if any. */
export function maxPercentDmFor(limits: Limits | null): number | undefined {
  if (!limits) return undefined;
  const p = limits.byPurpose?.FATTENING?.maxPercentDm;
  return p ?? limits.maxPercentDm;
}

function limitLines(l: Limits | null): string[] {
  const out = limitSummary(l);
  const f = l?.byPurpose?.FATTENING;
  if (f) {
    if (f.maxPercentDm !== undefined) out.unshift(`মোটাতাজাকরণে সর্বোচ্চ ${f.maxPercentDm}% DM`);
    if (f.maxKgPer100kgBw !== undefined) out.unshift(`মোটাতাজাকরণে সর্বোচ্চ ${f.maxKgPer100kgBw} কেজি/১০০ কেজি ওজন`);
  }
  return out;
}

function PriceChip({ r }: Readonly<{ r: IngredientRow }>) {
  if (!r.price) return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">দাম নেই</span>;
  if (r.price.stale) return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">৳{r.price.priceBdtPerKg}/কেজি · পুরোনো</span>;
  return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">৳{r.price.priceBdtPerKg}/কেজি</span>;
}

function AddDialog({
  rows,
  taken,
  onAdd,
  onClose,
}: Readonly<{ rows: IngredientRow[] | null; taken: string[]; onAdd: (i: MandatoryItem) => void; onClose: () => void }>) {
  const [q, setQ] = useState("");
  const [klass, setKlass] = useState<string>("ALL");
  const [code, setCode] = useState("");
  const [pct, setPct] = useState("5");

  const available = useMemo(() => (rows ?? []).filter((r) => !taken.includes(r.code)), [rows, taken]);
  const classes = useMemo(() => KLASS_ORDER.filter((k) => available.some((r) => r.effectiveKlass === k)), [available]);
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return available
      .filter((r) => (klass === "ALL" || r.effectiveKlass === klass) && (!n || `${r.nameBn} ${r.nameEn ?? ""} ${r.code}`.toLowerCase().includes(n)))
      .sort((a, b) => a.nameBn.localeCompare(b.nameBn, "bn"));
  }, [available, q, klass]);
  const sel = available.find((r) => r.code === code) ?? null;
  const max = sel ? maxPercentDmFor(sel.limits) : undefined;
  const n = Number(pct);
  const err =
    sel === null
      ? null
      : !Number.isFinite(n) || n < 1 || n > 40
        ? "১ থেকে ৪০ এর মধ্যে লিখুন"
        : max !== undefined && n > max
          ? `এই খাবারের সর্বোচ্চ সীমা ${max}% DM — এর বেশি দেওয়া যাবে না`
          : null;
  const unusable = sel ? !sel.engineUsable || sel.status === "DISABLED" : false;

  return (
    <div className="fixed inset-0 z-[1090] flex items-center justify-center bg-slate-900/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="বাধ্যতামূলক খাবার যোগ" lang="bn" className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-zinc-950">
        <div className="border-b border-zinc-200 px-6 py-4 dark:border-zinc-700">
          <h2 className="text-lg font-semibold">বাধ্যতামূলক খাবার যোগ করুন</h2>
          <p className="text-sm text-zinc-500">খাদ্য তালিকা থেকে একটি খাবার বাছুন, তারপর কমপক্ষে কত % দেবেন লিখুন। যে খাবার আগে যোগ হয়েছে তা এখানে দেখাবে না।</p>
        </div>

        <div className="grid min-h-0 flex-1 gap-0 md:grid-cols-[1.15fr_1fr]">
          <div className="flex min-h-0 flex-col border-b border-zinc-200 md:border-b-0 md:border-r dark:border-zinc-700">
            <div className="space-y-2 p-4">
              <input className={input} placeholder="🔍 বাংলা বা ইংরেজি নামে খুঁজুন" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
              <div className="flex flex-wrap gap-1.5">
                {["ALL", ...classes].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKlass(k)}
                    className={`rounded-full border px-3 py-1 text-xs transition ${klass === k ? "border-blue-600 bg-blue-600 font-semibold text-white" : "border-zinc-300 bg-white hover:bg-blue-50 dark:border-zinc-600 dark:bg-zinc-900"}`}
                  >
                    {k === "ALL" ? "সব" : (KLASS_BN[k] ?? k)}
                  </button>
                ))}
              </div>
            </div>
            <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-4 pb-4" role="listbox" aria-label="খাবারের তালিকা">
              {rows === null ? <li className="p-6 text-center text-sm text-zinc-500">তালিকা লোড হচ্ছে…</li> : null}
              {rows !== null && list.length === 0 ? (
                <li className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500">
                  {available.length === 0 ? "যোগ করার মতো আর কোনো খাবার নেই।" : "এই নামে কোনো খাবার পাওয়া গেল না।"}
                </li>
              ) : null}
              {list.map((r) => {
                const off = !r.engineUsable || r.status === "DISABLED";
                const on = r.code === code;
                return (
                  <li key={r.code}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={on}
                      disabled={off}
                      onClick={() => setCode(r.code)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition ${on ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40" : "border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-900"} ${off ? "cursor-not-allowed opacity-50" : ""}`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{r.nameBn}</span>
                        <span className="block truncate text-xs text-zinc-500">
                          {r.nameEn ?? r.code} · {KLASS_BN[r.effectiveKlass] ?? r.effectiveKlass}
                          {off ? " · ইঞ্জিনে ব্যবহারযোগ্য নয়" : ""}
                        </span>
                      </span>
                      <PriceChip r={r} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="overflow-y-auto bg-zinc-50/70 p-5 dark:bg-zinc-900/40">
            {sel === null ? (
              <div className="flex h-full min-h-40 flex-col items-center justify-center text-center text-sm text-zinc-500">
                <span className="text-3xl">🌾</span>
                <p className="mt-2">বাঁ পাশের তালিকা থেকে একটি খাবার বাছুন।</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="text-base font-semibold">{sel.nameBn}</p>
                  <p className="text-sm text-zinc-500">{sel.nameEn ?? sel.code}</p>
                  <p className="mt-1 font-mono text-xs text-zinc-400">{sel.code}</p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  {[
                    ["শুষ্ক পদার্থ", `${show(sel.composition.dmPercent)}%`],
                    ["প্রোটিন (CP)", `${show(sel.composition.cpPercent)}%`],
                    ["শ্রেণি", KLASS_BN[sel.effectiveKlass] ?? sel.effectiveKlass],
                  ].map(([t, v]) => (
                    <div key={t} className="rounded-lg border border-zinc-200 bg-white p-2 dark:border-zinc-700 dark:bg-zinc-950">
                      <p className="text-zinc-500">{t}</p>
                      <p className="mt-0.5 font-semibold">{v}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 dark:border-blue-900 dark:bg-blue-950/30">
                  <p className="text-xs font-semibold text-blue-900 dark:text-blue-200">ব্যবহারের সীমা (খাদ্য তালিকা থেকে)</p>
                  {limitLines(sel.limits).length === 0 ? (
                    <p className="mt-1 text-sm text-blue-900/80 dark:text-blue-200">এই খাবারের কোনো সর্বোচ্চ সীমা দেওয়া নেই।</p>
                  ) : (
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-blue-900 dark:text-blue-100">
                      {limitLines(sel.limits).map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <label className="grid gap-1 text-sm">
                  <span className="font-medium">রেশনে কমপক্ষে কত % (শুকনো অংশের)</span>
                  <span className="flex items-center gap-2">
                    <input className={`${input} w-28`} type="number" min={1} max={max ?? 40} value={pct} onChange={(e) => setPct(e.target.value)} />
                    <span>%</span>
                    {max !== undefined ? <span className="text-xs text-zinc-500">সর্বোচ্চ {max}% পর্যন্ত</span> : null}
                  </span>
                </label>
                <AdminToastNotice message={err} kind="error" />
                {!sel.price ? <p className="text-xs text-amber-700">এই খাবারের অনুমোদিত দাম নেই — কৃষকের হিসাবে এটি বাদ পড়তে পারে।</p> : null}
                {unusable ? <p className="text-xs text-rose-700">এই খাবার ইঞ্জিনে ব্যবহারযোগ্য নয়।</p> : null}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 px-6 py-3 dark:border-zinc-700">
          <Link href={LIST_HREF} target="_blank" className="text-sm font-medium text-blue-700 hover:underline">
            তালিকায় খাবার নেই? নতুন খাবার সংযুক্ত করুন ↗
          </Link>
          <div className="flex gap-2">
            <button type="button" className={btnGhost} onClick={onClose}>
              বাতিল
            </button>
            <button
              type="button"
              className={btnPrimary}
              disabled={sel === null || err !== null || unusable}
              onClick={() => {
                if (sel) {
                  onAdd({ code: sel.code, minPercentDm: n });
                  onClose();
                }
              }}
            >
              ＋ যোগ করুন
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Compulsory feeds of one package: a clean list plus an "add" dialog that only offers feeds from the main feed list. */
export function MandatoryFeeds({
  items,
  rows,
  onChange,
}: Readonly<{ items: MandatoryItem[]; rows: IngredientRow[] | null; onChange: (items: MandatoryItem[]) => void }>) {
  const [open, setOpen] = useState(false);
  const byCode = (c: string) => rows?.find((r) => r.code === c) ?? null;
  const set = (i: number, v: number) => onChange(items.map((x, j) => (j === i ? { ...x, minPercentDm: v } : x)));

  return (
    <div>
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500">
          এখনো কোনো বাধ্যতামূলক খাবার নেই। &quot;খাবার যোগ করুন&quot; চেপে তালিকা থেকে বাছুন।
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-700">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-50 text-left text-xs text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th className="px-4 py-2 font-medium">খাবার</th>
                <th className="px-4 py-2 font-medium">দাম</th>
                <th className="px-4 py-2 font-medium">সীমা</th>
                <th className="px-4 py-2 font-medium">কমপক্ষে (% DM)</th>
                <th className="w-10 px-2 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {items.map((m, i) => {
                const r = byCode(m.code);
                const max = r ? maxPercentDmFor(r.limits) : undefined;
                const over = max !== undefined && m.minPercentDm > max;
                return (
                  <tr key={m.code || i} className={r === null && rows !== null ? "bg-amber-50" : undefined}>
                    <td className="px-4 py-3">
                      {r ? (
                        <>
                          <p className="font-medium">{r.nameBn}</p>
                          <p className="text-xs text-zinc-500">{r.nameEn ?? r.code} · {KLASS_BN[r.effectiveKlass] ?? r.effectiveKlass}</p>
                        </>
                      ) : (
                        <>
                          <p className="font-medium text-amber-800">{m.code || "—"}</p>
                          <p className="text-xs text-amber-700">এই খাবার তালিকায় নেই — বাদ দিয়ে তালিকা থেকে নতুন যোগ করুন, না হলে সংরক্ষণ হবে না।</p>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3">{r ? <PriceChip r={r} /> : "—"}</td>
                    <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-300">{max !== undefined ? `সর্বোচ্চ ${max}% DM` : r ? "সীমা নেই" : "—"}</td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1">
                        <input
                          className={`${input} w-20 ${over ? "!border-rose-400 !ring-rose-100" : ""}`}
                          type="number"
                          min={1}
                          max={max ?? 40}
                          value={m.minPercentDm}
                          onChange={(e) => set(i, Number(e.target.value))}
                          aria-label={`${r?.nameBn ?? m.code} কমপক্ষে %`}
                        />
                        <span>%</span>
                      </span>
                      {over ? <p className="mt-1 text-xs text-rose-700">সীমার বেশি</p> : null}
                    </td>
                    <td className="px-2 py-3 text-right">
                      <button type="button" aria-label="বাদ দিন" title="বাদ দিন" className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800" onClick={() => onChange(items.filter((_, j) => j !== i))}>
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-3">
        <button type="button" className={btnPrimary} onClick={() => setOpen(true)}>
          ＋ খাবার যোগ করুন
        </button>
      </div>
      {open ? <AddDialog rows={rows} taken={items.map((x) => x.code)} onAdd={(it) => onChange([...items, it])} onClose={() => setOpen(false)} /> : null}
    </div>
  );
}

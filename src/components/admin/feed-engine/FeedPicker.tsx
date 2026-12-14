"use client";

import { useMemo, useState } from "react";

import { KLASS_BN, KLASS_ORDER, show, type IngredientRow } from "./ingredient-shared";

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";

export function feedLabel(r: IngredientRow): string {
  return `${r.nameBn}${r.nameEn ? ` · ${r.nameEn}` : ""}`;
}

/**
 * Pick one feed by its Bangla / English name (not by typing a code). Options are grouped by feed class, and a
 * small search box narrows the list. Shows price / usability / nutrition of the chosen feed underneath.
 */
export function FeedPicker({
  value,
  rows,
  onChange,
  takenCodes = [],
}: Readonly<{
  value: string;
  rows: IngredientRow[] | null;
  onChange: (code: string) => void;
  /** Codes already used elsewhere in the same list (shown as taken, still selectable for this row). */
  takenCodes?: string[];
}>) {
  const [q, setQ] = useState("");
  const selected = rows?.find((r) => r.code === value) ?? null;

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = (rows ?? []).filter((r) => {
      if (r.code === value) return true;
      if (!needle) return true;
      return `${r.nameBn} ${r.nameEn ?? ""} ${r.code}`.toLowerCase().includes(needle);
    });
    return KLASS_ORDER.map((k) => ({ klass: k, items: list.filter((r) => r.effectiveKlass === k).sort((a, b) => a.nameBn.localeCompare(b.nameBn, "bn")) })).filter((g) => g.items.length > 0);
  }, [rows, q, value]);

  return (
    <div className="grid min-w-0 flex-1 gap-1">
      <div className="flex gap-2">
        <input className={`${input} max-w-44 shrink-0`} placeholder="🔍 নাম লিখে খুঁজুন" value={q} onChange={(e) => setQ(e.target.value)} aria-label="খাবার খুঁজুন" />
        <select className={input} value={value} onChange={(e) => onChange(e.target.value)} aria-label="খাবার বাছাই">
          <option value="">— তালিকা থেকে খাবার বাছুন —</option>
          {value && !selected ? <option value={value}>{value} (তালিকায় নেই)</option> : null}
          {groups.map((g) => (
            <optgroup key={g.klass} label={KLASS_BN[g.klass] ?? g.klass}>
              {g.items.map((r) => (
                <option key={r.code} value={r.code}>
                  {feedLabel(r)}
                  {!r.price ? " — দাম নেই" : r.price.stale ? " — দাম পুরোনো" : ""}
                  {r.status === "DISABLED" ? " — বন্ধ" : ""}
                  {takenCodes.includes(r.code) && r.code !== value ? " — তালিকায় আছে" : ""}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      {selected ? (
        <p className="text-xs text-zinc-500">
          <span className="font-mono">{selected.code}</span> · {KLASS_BN[selected.effectiveKlass] ?? selected.effectiveKlass} · DM {show(selected.composition.dmPercent)}% · CP {show(selected.composition.cpPercent)}% ·{" "}
          {selected.price ? (
            <span className={selected.price.stale ? "text-amber-700" : "text-emerald-700"}>
              ৳{selected.price.priceBdtPerKg}/কেজি{selected.price.stale ? " (পুরোনো)" : ""}
            </span>
          ) : (
            <span className="text-red-700">অনুমোদিত দাম নেই — কৃষকের হিসাবে বাদ পড়তে পারে</span>
          )}
          {selected.status === "DISABLED" || !selected.engineUsable ? <span className="text-red-700"> · ইঞ্জিনে ব্যবহারযোগ্য নয়</span> : null}
        </p>
      ) : null}
    </div>
  );
}

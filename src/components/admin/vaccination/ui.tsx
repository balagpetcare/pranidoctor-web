"use client";

import { useMemo, useState, type ReactNode } from "react";

import { inputCls, useApi } from "./shared";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";

export type Company = { id: string; companyCode: string; nameBn: string; nameEn: string; isVerified: boolean };

/** Label + optional hint + optional validation message, so admins never guess what a field means. */
export function Field({ label, hint, required, error, children }: Readonly<{ label: string; hint?: string; required?: boolean; error?: string | null; children: ReactNode }>) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">
        {label}
        {required ? <span className="text-red-600"> *</span> : null}
      </span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-[var(--pd-admin-muted)]">{hint}</span> : null}
      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : null}
    </label>
  );
}

/** Company pick-list from the dedicated company registry. Nothing is typed; no IDs are shown. */
export function CompanySelect({ value, onChange, placeholder = "কোম্পানি বাছুন" }: Readonly<{ value: string; onChange: (id: string) => void; placeholder?: string }>) {
  const { data, error } = useApi<{ companies: Company[] }>("/companies");
  if (error) return <AdminToastNotice message={`কোম্পানির তালিকা লোড হয়নি: ${error}`} kind="error" />;
  const list = data?.companies ?? [];
  return (
    <div>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{data ? placeholder : "লোড হচ্ছে…"}</option>
        {list.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nameBn || c.nameEn}
            {c.nameBn && c.nameEn ? ` (${c.nameEn})` : ""}
            {c.isVerified ? "" : " — অযাচাইকৃত"}
          </option>
        ))}
      </select>
      {data && list.length === 0 ? <p className="mt-1 text-xs text-amber-700">কোম্পানি রেজিস্ট্রিতে কোনো সক্রিয় কোম্পানি নেই। আগে সেখানে কোম্পানি যোগ করুন।</p> : null}
    </div>
  );
}

/** Searchable multi-select shown as chips (replaces long checkbox walls). */
export function MultiPick({ options, value, onChange, placeholder = "খুঁজুন…", emptyText = "কিছু পাওয়া যায়নি" }: Readonly<{ options: { value: string; label: string; hint?: string }[]; value: string[]; onChange: (v: string[]) => void; placeholder?: string; emptyText?: string }>) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => options.filter((o) => !value.includes(o.value) && o.label.toLowerCase().includes(q.trim().toLowerCase())), [options, value, q]);
  const label = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  return (
    <div className="rounded-lg border border-[var(--pd-admin-border)] p-2">
      <div className="mb-2 flex flex-wrap gap-1">
        {value.length === 0 ? <span className="text-xs text-[var(--pd-admin-muted)]">কিছু বাছা হয়নি</span> : null}
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-[var(--pd-admin-primary-soft)] px-2 py-0.5 text-xs">
            {label(v)}
            <button type="button" aria-label="সরান" className="text-red-600" onClick={() => onChange(value.filter((x) => x !== v))}>×</button>
          </span>
        ))}
      </div>
      <input className={inputCls} placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-2 flex max-h-32 flex-wrap gap-1 overflow-y-auto">
        {shown.length === 0 ? <span className="text-xs text-[var(--pd-admin-muted)]">{emptyText}</span> : null}
        {shown.map((o) => (
          <button key={o.value} type="button" title={o.hint} className="rounded-full border border-[var(--pd-admin-border)] px-2 py-0.5 text-xs hover:border-[#ff6c2f] hover:text-[#ff6c2f]" onClick={() => onChange([...value, o.value])}>
            + {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Auto-generated internal code so admins never type one. */
export function autoCode(prefix: string, name: string): string {
  const slug = name.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 28);
  return `${prefix}_${slug || "ITEM"}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

export function Toolbar({ children }: Readonly<{ children: ReactNode }>) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}

const bn = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)] ?? d);

/** 45 → "৪৫ দিন (≈ ১ মাস ২২ দিন)" so admins can sanity-check day values. */
export function humanDays(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  if (n < 30) return `${bn(n)} দিন`;
  const m = Math.floor(n / 30);
  const d = n % 30;
  return `${bn(n)} দিন (≈ ${bn(m)} মাস${d ? ` ${bn(d)} দিন` : ""})`;
}

"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export const API = "/api/admin/feed-engine/oversight";
export const PAGE = "/admin/feed-engine/oversight";

export type LockState = "LOCKED" | "RELEASED" | "OPEN";

export type ReleaseInfo = {
  byUserId: string | null;
  byLabel: string | null;
  noteBn: string;
  reasonCode: string | null;
  at: string | null;
  until: string | null;
  active?: boolean;
};

export type RationRow = {
  planId: string;
  animalId: string;
  animalName: string;
  tagNumber: string | null;
  sex: string | null;
  purpose: string | null;
  weightKg: number | null;
  customerId: string;
  ownerName: string;
  phone: string | null;
  email: string;
  planKind: string | null;
  packageKey: string | null;
  tier: string;
  recommendedTier: string | null;
  costBdtPerDay: number;
  source: string;
  startedAt: string;
  state: LockState;
  locked: boolean;
  daysLeft: number;
  lockedUntil: string | null;
  release: ReleaseInfo | null;
  emergency: boolean;
  versions: number;
};

export type EventRow = {
  id: string;
  at: string;
  action: string;
  actionBn: string;
  actorKind: string;
  actorUserId: string | null;
  actorLabel: string | null;
  customerId: string | null;
  customerName: string | null;
  animalId: string | null;
  animalName: string | null;
  planId: string | null;
  reasonCode: string | null;
  reasonBn: string | null;
  noteBn: string | null;
  detail: unknown;
};

export type HealthCheck = {
  code: string;
  severity: "OK" | "WARN" | "ERROR";
  titleBn: string;
  detailBn: string;
  count: number;
  items: { animalId?: string; customerId?: string; label: string }[];
};

export const RELEASE_REASONS: Record<string, string> = {
  ANIMAL_SICK: "পশু অসুস্থ",
  FEED_UNAVAILABLE: "খাবার পাওয়া যাচ্ছে না",
  BLOAT_OR_LOOSE_DUNG: "পেট ফোলা বা গোবর পাতলা",
  PRICE_OR_BUDGET: "দাম / বাজেটের সমস্যা",
  SPECIALIST_PLAN: "বিশেষজ্ঞের নতুন পরিকল্পনা",
  OTHER: "অন্য কারণ",
};

export const ACTIONS: Record<string, string> = {
  LOCK_RELEASED: "বন্ধ খোলা হয়েছে",
  LOCK_REINSTATED: "আবার বন্ধ করা হয়েছে",
  NOTE_ADDED: "নোট যোগ",
  FARMER_EMERGENCY_CHANGE: "কৃষকের জরুরি বদল",
  RATION_CHANGED: "রেশন বদলেছে",
};

export const TIER_BN: Record<string, string> = { ECONOMY: "সাশ্রয়ী", BALANCED: "সুষম", HIGH: "উচ্চমান" };

export const PURPOSE_BN: Record<string, string> = {
  DAIRY: "দুগ্ধবতী",
  DRY_PREGNANT: "গর্ভবতী (দুধ বন্ধ)",
  DRY_OPEN: "দুধ বন্ধ",
  HEIFER: "বকনা",
  GROWING: "বাড়ন্ত",
  FATTENING: "মোটাতাজাকরণ",
  CALF: "বাছুর",
};

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  return readAdminJson<T>(await adminFetch(`${API}${path}`, init));
}

export async function post<T>(path: string, body: unknown): Promise<T> {
  return api<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

export const dt = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" }) : "—";
export const day = (iso: string | null | undefined): string => (iso ? new Date(iso).toLocaleDateString("bn-BD", { dateStyle: "medium" }) : "—");
export const tk = (n: number): string => `৳${Math.round(n * 10) / 10}`;
export const kg = (n: number): string => `${Math.round(n * 100) / 100} কেজি`;

export const inputCls =
  "rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-950";
export const btnPrimary =
  "inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800";

const TONES: Record<string, string> = {
  red: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  blue: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  gray: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
};

export function Badge({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function StateBadge({ row }: { row: Pick<RationRow, "state" | "daysLeft" | "emergency"> }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {row.state === "LOCKED" ? <Badge tone="amber">বন্ধ — আর {row.daysLeft} দিন</Badge> : null}
      {row.state === "RELEASED" ? <Badge tone="blue">খোলা</Badge> : null}
      {row.state === "OPEN" ? <Badge tone="gray">বদলানো যায়</Badge> : null}
      {row.emergency ? <Badge tone="red">জরুরি বদল</Badge> : null}
    </span>
  );
}

export function SeverityBadge({ s }: { s: "OK" | "WARN" | "ERROR" }) {
  return s === "OK" ? <Badge tone="green">ঠিক আছে</Badge> : s === "WARN" ? <Badge tone="amber">সতর্কতা</Badge> : <Badge tone="red">ত্রুটি</Badge>;
}

export function AnimalLink({ id, name, tag }: { id: string; name: string; tag?: string | null }) {
  return (
    <Link href={`${PAGE}/animals/${id}`} className="font-medium text-blue-700 hover:underline dark:text-blue-300">
      {name || "—"}
      {tag ? <span className="ml-1 text-xs text-zinc-500">({tag})</span> : null}
    </Link>
  );
}

export function FarmerLink({ id, name }: { id: string; name: string }) {
  return (
    <Link href={`${PAGE}/farmers/${id}`} className="text-blue-700 hover:underline dark:text-blue-300">
      {name || "—"}
    </Link>
  );
}

export function Stat({ label, value, tone = "gray", hint }: { label: string; value: ReactNode; tone?: "gray" | "red" | "amber" | "green" | "blue"; hint?: string }) {
  const ring = tone === "red" ? "border-red-300" : tone === "amber" ? "border-amber-300" : tone === "green" ? "border-emerald-300" : tone === "blue" ? "border-blue-300" : "border-zinc-200 dark:border-zinc-700";
  return (
    <div className={`rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 ${ring}`}>
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {hint ? <div className="mt-1 text-xs text-zinc-500">{hint}</div> : null}
    </div>
  );
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="mt-3 flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-300">
      <span>
        মোট {total}টি · পাতা {page}/{pages}
      </span>
      <span className="flex gap-2">
        <button type="button" className={btnGhost} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          আগের
        </button>
        <button type="button" className={btnGhost} disabled={page >= pages} onClick={() => onPage(page + 1)}>
          পরের
        </button>
      </span>
    </div>
  );
}

export function EventTable({ rows, showWho = true }: { rows: EventRow[]; showWho?: boolean }) {
  if (rows.length === 0) return <p className="text-sm text-zinc-500">কোনো লগ নেই।</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-zinc-500">
            <th className="py-2 pr-3">সময়</th>
            <th className="py-2 pr-3">কাজ</th>
            {showWho ? <th className="py-2 pr-3">কার জন্য</th> : null}
            <th className="py-2 pr-3">কে</th>
            <th className="py-2 pr-3">কারণ / নোট</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id} className="border-b align-top">
              <td className="py-2 pr-3 whitespace-nowrap">{dt(e.at)}</td>
              <td className="py-2 pr-3">
                <Badge tone={e.action === "FARMER_EMERGENCY_CHANGE" ? "red" : e.action === "LOCK_RELEASED" ? "blue" : "gray"}>{e.actionBn || ACTIONS[e.action] || e.action}</Badge>
              </td>
              {showWho ? (
                <td className="py-2 pr-3">
                  {e.animalId ? <AnimalLink id={e.animalId} name={e.animalName ?? ""} /> : "—"}
                  {e.customerId ? (
                    <div className="text-xs">
                      <FarmerLink id={e.customerId} name={e.customerName ?? ""} />
                    </div>
                  ) : null}
                </td>
              ) : null}
              <td className="py-2 pr-3">
                {e.actorLabel || e.actorUserId || "—"}
                <div className="text-xs text-zinc-500">{e.actorKind === "FARMER" ? "খামারি" : e.actorKind === "SYSTEM" ? "সিস্টেম" : "বিশেষজ্ঞ"}</div>
              </td>
              <td className="py-2 pr-3">
                {e.reasonBn ? <div className="font-medium">{e.reasonBn}</div> : null}
                {e.noteBn ? <div className="text-zinc-600 dark:text-zinc-300">{e.noteBn}</div> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function OversightNav({ current }: { current: "home" | "rations" | "log" }) {
  const item = (href: string, label: string, key: string) => (
    <Link
      key={key}
      href={href}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium ${current === key ? "bg-blue-600 text-white" : "border border-zinc-300 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800"}`}
    >
      {label}
    </Link>
  );
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {item(PAGE, "সারসংক্ষেপ ও স্বাস্থ্য-পরীক্ষা", "home")}
      {item(`${PAGE}/rations`, "সব রেশন (সার্চ)", "rations")}
      {item(`${PAGE}/log`, "অডিট লগ", "log")}
    </div>
  );
}

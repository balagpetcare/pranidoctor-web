"use client";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";

import {
  api,
  Badge,
  btnGhost,
  btnPrimary,
  day,
  dt,
  EventTable,
  FarmerLink,
  inputCls,
  kg,
  OversightNav,
  PAGE,
  post,
  PURPOSE_BN,
  RELEASE_REASONS,
  TIER_BN,
  tk,
  type EventRow,
  type ReleaseInfo,
} from "./oversight-shared";

type Line = { code: string; nameBn: string; asFedKg: number; klass?: string };
type Change = { code: string; nameBn: string; kind: "ADDED" | "REMOVED" | "CHANGED"; beforeKg: number; afterKg: number };
type Version = {
  planId: string;
  number: number;
  status: string;
  startedAt: string;
  endedAt: string | null;
  source: string;
  createdBy: string | null;
  planKind: string | null;
  packageKey: string | null;
  tier: string;
  recommendedTier: string | null;
  costBdtPerDay: number;
  purpose: string | null;
  weightKg: number | null;
  lines: Line[];
  changes: Change[];
  emergency: { reason?: string; noteBn?: string; at?: string } | null;
  release: (ReleaseInfo & { active: boolean }) | null;
};
type Detail = {
  animal: { id: string; name: string; tagNumber: string | null; kind: string; species: string; breedBn: string | null; sex: string; dateOfBirth: string | null; stage: string | null; status: string; deleted: boolean; registeredAt: string };
  owner: { customerId: string; userId: string; name: string; phone: string | null; email: string; accountStatus: string; village: string | null; joinedAt: string };
  lock: { planId: string; state: "LOCKED" | "RELEASED" | "OPEN"; locked: boolean; daysLeft: number; lockedUntil: string | null; lockDays: number; release: (ReleaseInfo & { active: boolean }) | null } | null;
  versions: Version[];
  events: EventRow[];
};

const CHANGE_TONE = { ADDED: "green", CHANGED: "blue", REMOVED: "red" } as const;
const CHANGE_BN = { ADDED: "যোগ", CHANGED: "বদল", REMOVED: "বাদ" } as const;

function LockPanel({ d, onDone }: { d: Detail; onDone: () => void }) {
  const [reasonCode, setReasonCode] = useState("ANIMAL_SICK");
  const [noteBn, setNoteBn] = useState("");
  const [hours, setHours] = useState(72);
  const [busy, setBusy] = useState(false);
  const lock = d.lock;

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      setNoteBn("");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ব্যর্থ");
    } finally {
      setBusy(false);
    }
  }

  if (!lock) return <p className="text-sm text-zinc-500">এই পশুর চালু রেশন নেই।</p>;
  const rel = lock.release;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {lock.state === "LOCKED" ? <Badge tone="amber">বন্ধ — আর {lock.daysLeft} দিন ({day(lock.lockedUntil)} পর্যন্ত)</Badge> : null}
        {lock.state === "RELEASED" ? <Badge tone="blue">বিশেষজ্ঞ খুলেছেন{rel?.until ? ` — ${dt(rel.until)} পর্যন্ত` : ""}</Badge> : null}
        {lock.state === "OPEN" ? <Badge tone="gray">দানাদার বদলানো যায় ({lock.lockDays} দিনের বন্ধ শেষ)</Badge> : null}
      </div>
      {rel ? (
        <div className="rounded-lg bg-zinc-50 p-3 text-sm dark:bg-zinc-800">
          <div>
            <b>খোলার কারণ:</b> {rel.reasonCode ? (RELEASE_REASONS[rel.reasonCode] ?? rel.reasonCode) : "—"} {rel.noteBn ? `— ${rel.noteBn}` : ""}
          </div>
          <div className="text-xs text-zinc-500">
            {rel.byLabel ?? rel.byUserId ?? "—"} · {dt(rel.at)} {rel.until ? `· মেয়াদ ${dt(rel.until)}` : "· মেয়াদ নেই"}
          </div>
        </div>
      ) : null}

      {lock.state !== "OPEN" || !rel?.active ? (
        lock.state === "LOCKED" ? (
          <div className="grid gap-2 md:grid-cols-[14rem_1fr_7rem_auto]">
            <select className={inputCls} value={reasonCode} onChange={(e) => setReasonCode(e.target.value)}>
              {Object.entries(RELEASE_REASONS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <input className={inputCls} placeholder="কেন খুলছেন — বিস্তারিত (অন্তত ৫ অক্ষর)" value={noteBn} onChange={(e) => setNoteBn(e.target.value)} />
            <label className="flex items-center gap-1 text-xs text-zinc-500">
              <input className={`${inputCls} w-16`} type="number" min={1} max={360} value={hours} onChange={(e) => setHours(Number(e.target.value) || 72)} />ঘণ্টা
            </label>
            <button
              type="button"
              className={btnPrimary}
              disabled={busy || noteBn.trim().length < 5}
              onClick={() => void run(() => post("/release", { animalId: d.animal.id, reasonCode, noteBn: noteBn.trim(), hours }), "বন্ধ খুলে দেওয়া হয়েছে — খামারিকে জানানো হয়েছে")}
            >
              বন্ধ খুলুন
            </button>
          </div>
        ) : null
      ) : null}

      {rel?.active ? (
        <div className="flex flex-wrap items-center gap-2">
          <input className={`${inputCls} w-80`} placeholder="কেন আবার বন্ধ করছেন" value={noteBn} onChange={(e) => setNoteBn(e.target.value)} />
          <button type="button" className={btnGhost} disabled={busy || noteBn.trim().length < 3} onClick={() => void run(() => post("/reinstate", { animalId: d.animal.id, noteBn: noteBn.trim() }), "আবার বন্ধ করা হয়েছে")}>
            আবার বন্ধ করুন
          </button>
        </div>
      ) : null}
    </div>
  );
}

function VersionCard({ v, open, onToggle }: { v: Version; open: boolean; onToggle: () => void }) {
  return (
    <li className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
      <button type="button" className="flex w-full flex-wrap items-center gap-2 text-left" onClick={onToggle}>
        <span className="font-semibold">সংস্করণ {v.number}</span>
        <Badge tone={v.status === "ACTIVE" ? "green" : "gray"}>{v.status === "ACTIVE" ? "চালু" : v.status === "SUPERSEDED" ? "বদলে গেছে" : "বাতিল"}</Badge>
        <span className="text-sm text-zinc-600 dark:text-zinc-300">
          {day(v.startedAt)}
          {v.endedAt ? ` → ${day(v.endedAt)}` : ""} · {TIER_BN[v.tier] ?? v.tier} · {tk(v.costBdtPerDay)}/দিন
        </span>
        <span className="text-xs text-zinc-500">{v.source === "SPECIALIST" ? "বিশেষজ্ঞ বানিয়েছেন" : "খামারি বানিয়েছেন"}{v.createdBy ? ` (${v.createdBy})` : ""}</span>
        {v.planKind ? <Badge tone="amber">{v.planKind === "QURBANI" ? `কোরবানি${v.packageKey ? ` · ${v.packageKey}` : ""}` : v.planKind}</Badge> : null}
        {v.emergency ? <Badge tone="red">জরুরি বদল</Badge> : null}
        {v.release ? <Badge tone="blue">বন্ধ খোলা</Badge> : null}
        <span className="ml-auto text-xs text-blue-700">{open ? "লুকান" : "বিস্তারিত"}</span>
      </button>
      {v.changes.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {v.changes.map((c) => (
            <Badge key={c.code} tone={CHANGE_TONE[c.kind]}>
              {CHANGE_BN[c.kind]}: {c.nameBn}
              {c.kind === "CHANGED" ? ` ${kg(c.beforeKg)} → ${kg(c.afterKg)}` : c.kind === "ADDED" ? ` ${kg(c.afterKg)}` : ` (ছিল ${kg(c.beforeKg)})`}
            </Badge>
          ))}
        </div>
      ) : v.number > 1 ? (
        <p className="mt-2 text-xs text-zinc-500">আগের সংস্করণের সাথে খাবারে কোনো পার্থক্য নেই।</p>
      ) : null}
      {open ? (
        <div className="mt-3 space-y-2">
          <div className="text-xs text-zinc-500">
            উদ্দেশ্য: {v.purpose ? (PURPOSE_BN[v.purpose] ?? v.purpose) : "—"} · ওজন: {v.weightKg ? `${v.weightKg} কেজি` : "—"} · প্রস্তাবিত স্তর: {v.recommendedTier ? (TIER_BN[v.recommendedTier] ?? v.recommendedTier) : "—"}
          </div>
          {v.emergency ? (
            <div className="rounded-md bg-red-50 p-2 text-sm dark:bg-red-950">
              <b>জরুরি বদল:</b> {v.emergency.reason ?? ""} {v.emergency.noteBn ? `— ${v.emergency.noteBn}` : ""} <span className="text-xs text-zinc-500">{v.emergency.at ? dt(v.emergency.at) : ""}</span>
            </div>
          ) : null}
          {v.release ? (
            <div className="rounded-md bg-blue-50 p-2 text-sm dark:bg-blue-950">
              <b>বন্ধ খোলা:</b> {v.release.reasonCode ? (RELEASE_REASONS[v.release.reasonCode] ?? v.release.reasonCode) : ""} {v.release.noteBn ? `— ${v.release.noteBn}` : ""}{" "}
              <span className="text-xs text-zinc-500">
                {v.release.byLabel ?? v.release.byUserId ?? ""} · {dt(v.release.at)}
              </span>
            </div>
          ) : null}
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-zinc-500">
                <th className="py-1 pr-3">খাবার</th>
                <th className="py-1 pr-3">ধরন</th>
                <th className="py-1">দৈনিক (যেমন আছে)</th>
              </tr>
            </thead>
            <tbody>
              {v.lines.map((l) => (
                <tr key={l.code} className="border-b">
                  <td className="py-1 pr-3">{l.nameBn}</td>
                  <td className="py-1 pr-3 text-xs text-zinc-500">{l.klass ?? "—"}</td>
                  <td className="py-1">{kg(l.asFedKg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </li>
  );
}

export function OversightAnimal({ animalId }: { animalId: string }) {
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [openV, setOpenV] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api<Detail>(`/animals/${encodeURIComponent(animalId)}`);
      setD(r);
      setErr(null);
      setOpenV((cur) => cur ?? r.versions[r.versions.length - 1]?.planId ?? null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [animalId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addNote() {
    setBusy(true);
    try {
      await post("/note", { animalId, noteBn: note.trim() });
      setNote("");
      toast.success("নোট যোগ হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ব্যর্থ");
    } finally {
      setBusy(false);
    }
  }

  if (err) return <AdminErrorState message={err} />;
  if (!d) return <p className="text-sm">লোড হচ্ছে…</p>;
  const versions = [...d.versions].reverse();

  return (
    <div className="space-y-4">
      <OversightNav current="rations" />
      <div className="text-sm">
        <Link className="text-blue-700 hover:underline" href={`${PAGE}/rations`}>← সব রেশন</Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminFormSection title={`${d.animal.name || "নামহীন পশু"}${d.animal.tagNumber ? ` (${d.animal.tagNumber})` : ""}`} description="পশুর পরিচয়">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-zinc-500">ধরন</dt><dd>{d.animal.species} · {d.animal.kind}</dd>
            <dt className="text-zinc-500">জাত</dt><dd>{d.animal.breedBn ?? "—"}</dd>
            <dt className="text-zinc-500">লিঙ্গ</dt><dd>{d.animal.sex}</dd>
            <dt className="text-zinc-500">জন্ম</dt><dd>{d.animal.dateOfBirth ?? "—"}</dd>
            <dt className="text-zinc-500">পর্যায়</dt><dd>{d.animal.stage ?? "—"}</dd>
            <dt className="text-zinc-500">অবস্থা</dt><dd>{d.animal.status}{d.animal.deleted ? " (মুছে ফেলা)" : ""}</dd>
            <dt className="text-zinc-500">নিবন্ধন</dt><dd>{day(d.animal.registeredAt)}</dd>
            <dt className="text-zinc-500">পশু আইডি</dt><dd className="break-all text-xs">{d.animal.id}</dd>
          </dl>
        </AdminFormSection>

        <AdminFormSection title="মালিক (খামারি)" description="যোগাযোগ ও অ্যাকাউন্ট">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-zinc-500">নাম</dt><dd><FarmerLink id={d.owner.customerId} name={d.owner.name} /></dd>
            <dt className="text-zinc-500">ফোন</dt><dd>{d.owner.phone ?? "—"}</dd>
            <dt className="text-zinc-500">ইমেইল</dt><dd className="break-all">{d.owner.email}</dd>
            <dt className="text-zinc-500">গ্রাম</dt><dd>{d.owner.village ?? "—"}</dd>
            <dt className="text-zinc-500">অ্যাকাউন্ট</dt><dd>{d.owner.accountStatus}</dd>
            <dt className="text-zinc-500">যোগ দিয়েছেন</dt><dd>{day(d.owner.joinedAt)}</dd>
            <dt className="text-zinc-500">খামারি আইডি</dt><dd className="break-all text-xs">{d.owner.customerId}</dd>
            <dt className="text-zinc-500">ইউজার আইডি</dt><dd className="break-all text-xs">{d.owner.userId}</dd>
          </dl>
        </AdminFormSection>
      </div>

      <AdminFormSection title="দানাদারের বন্ধ" description="রেশন চালুর প্রথম ১৫ দিন দানাদার বদলানো যায় না। খুললে কারণ লাগে, মেয়াদ শেষে নিজে থেকে আবার বন্ধ হয়, আর খামারি নোটিফিকেশন পান।">
        <LockPanel d={d} onDone={() => void load()} />
      </AdminFormSection>

      <AdminFormSection title={`রেশনের ইতিহাস (${d.versions.length}টি সংস্করণ)`} description="নতুন থেকে পুরোনো। প্রতিটিতে আগের সংস্করণের সাথে কী বদলেছে, কে বানিয়েছে ও কোনো জরুরি বদল/বন্ধ খোলা ছিল কি না দেখা যায়।">
        {versions.length === 0 ? (
          <p className="text-sm text-zinc-500">এই পশুর কোনো রেশন সংরক্ষিত নেই।</p>
        ) : (
          <ul className="space-y-3">
            {versions.map((v) => (
              <VersionCard key={v.planId} v={v} open={openV === v.planId} onToggle={() => setOpenV(openV === v.planId ? null : v.planId)} />
            ))}
          </ul>
        )}
      </AdminFormSection>

      <AdminFormSection title="নোট ও লগ" description="এই পশুর ওপর করা সব কাজ। নোট যোগ করলে খামারির লগেও দেখা যায়।">
        <div className="mb-3 flex flex-wrap gap-2">
          <input className={`${inputCls} w-96`} placeholder="নোট লিখুন (যেমন: পরের সপ্তাহে ওজন দেখে রেশন বদলাতে হবে)" value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="button" className={btnPrimary} disabled={busy || note.trim().length < 3} onClick={() => void addNote()}>
            নোট যোগ করুন
          </button>
        </div>
        <EventTable rows={d.events} showWho={false} />
      </AdminFormSection>
    </div>
  );
}

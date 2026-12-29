"use client";

import { Activity, CheckCircle2, Clock, Hourglass, Stethoscope, UserX } from "lucide-react";
import { useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { fmt, useAdminData } from "./fz-shared";

const API = "/api/admin/free-zone-live";
const bn = (n: number) => n.toLocaleString("bn-BD");
const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";
const btn = "rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50";
const btnGhost = "rounded-lg border border-[var(--pd-admin-border)] px-3 py-1.5 text-xs font-medium disabled:opacity-50";
const card = "rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4";

type Doctor = { userId: string; name: string; photoUrl: string | null; ratingAvg: number; ratingCount: number };

type Overview = {
  last24h: Record<string, number>;
  sessions: { id: string; doctor: Doctor; startedAt: string; endsAt: string; durationMinutes: number; waiting: number; onCall: boolean }[];
  connected: {
    id: string;
    doctor: Doctor;
    customer: { name: string; village: string | null };
    onCall: boolean;
    connectedAt: string | null;
    expiresAt: string | null;
  }[];
};

function minutesLeft(iso: string | null): string {
  if (!iso) return "—";
  const m = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 60000));
  if (m < 60) return `${bn(m)} মিনিট`;
  const h = Math.floor(m / 60);
  return `${bn(h)} ঘণ্টা ${bn(m % 60)} মিনিট`;
}

async function send(path: string, method: string, body?: unknown) {
  return readAdminJson<unknown>(
    await adminFetch(`${API}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }),
  );
}

/** /admin/free-zone-live — who is live now, the queues, and treatments waiting for the doctor. */
export function FreeZoneLiveOverview() {
  const { data: d, error, reload } = useAdminData<Overview>(`${API}/overview`);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!d) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const waiting = d.sessions.reduce((a, s) => a + s.waiting, 0);
  const pending = d.connected.filter((c) => !c.onCall).length;

  async function end(id: string) {
    if (!window.confirm("এই ডাক্তারের ফ্রি জোন বন্ধ করবেন? লাইনে থাকা গ্রাহকরা ক্রেডিট ফেরত পাবেন।")) return;
    setBusy(id);
    try {
      await send(`/sessions/${id}/end`, "POST");
      setMsg("সেশন বন্ধ করা হয়েছে");
      await reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "বন্ধ করা যায়নি");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="ফ্রি জোন — লাইভ ওভারভিউ"
        description="ডাক্তাররা সময় ঠিক করে ফ্রি জোন চালু করেন; গ্রাহকরা লাইনে দাঁড়িয়ে ভিডিও কল ও চ্যাটে ফ্রি চিকিৎসা পান। কানেক্ট করা চিকিৎসা নির্দিষ্ট সময়ের মধ্যে শেষ না হলে গ্রাহকের ক্রেডিট ফেরত যায়।"
      />
      <AdminToastNotice message={msg} kind="info" onDismiss={() => setMsg(null)} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <AdminStatCard title="এখন লাইভ ডাক্তার" value={bn(d.sessions.length)} icon={Stethoscope} tone="green" />
        <AdminStatCard title="লাইনে অপেক্ষমাণ" value={bn(waiting)} icon={Hourglass} tone="yellow" />
        <AdminStatCard title="উত্তর বাকি (পেন্ডিং)" value={bn(pending)} description={`কলে আছেন ${bn(d.connected.length - pending)}`} icon={Clock} tone="orange" />
        <AdminStatCard title="গত ২৪ ঘণ্টায় সম্পন্ন" value={bn(d.last24h.COMPLETED ?? 0)} icon={CheckCircle2} tone="blue" />
        <AdminStatCard title="গত ২৪ ঘণ্টায় নো-শো" value={bn(d.last24h.NO_SHOW ?? 0)} icon={UserX} tone="red" />
        <AdminStatCard
          title="ক্রেডিট ফেরত (২৪ ঘণ্টা)"
          value={bn((d.last24h.EXPIRED ?? 0) + (d.last24h.EXPIRED_UNSERVED ?? 0) + (d.last24h.CANCELLED ?? 0))}
          description="সেশন শেষ, মেয়াদোত্তীর্ণ বা গ্রাহক নিজে বের হয়েছেন"
          icon={Activity}
          tone="purple"
        />
      </div>

      <section className={card}>
        <h2 className="mb-3 text-sm font-semibold">চলমান ফ্রি জোন সেশন</h2>
        {d.sessions.length === 0 ? (
          <p className="text-sm text-[var(--pd-admin-muted)]">এই মুহূর্তে কোনো ডাক্তার লাইভ নেই।</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[var(--pd-admin-muted)]">
                  <th className="py-2">ডাক্তার</th>
                  <th>শুরু</th>
                  <th>বাকি সময়</th>
                  <th>লাইনে</th>
                  <th>অবস্থা</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {d.sessions.map((s) => (
                  <tr key={s.id} className="border-t border-[var(--pd-admin-border)]">
                    <td className="py-2 font-medium">{s.doctor.name}</td>
                    <td>{fmt(s.startedAt)}</td>
                    <td>{minutesLeft(s.endsAt)}</td>
                    <td>{bn(s.waiting)} জন</td>
                    <td>{s.onCall ? <AdminBadge variant="info">কলে আছেন</AdminBadge> : <AdminBadge variant="success">লাইভ</AdminBadge>}</td>
                    <td className="text-right">
                      <button type="button" className={btnGhost} disabled={busy === s.id} onClick={() => void end(s.id)}>
                        সেশন বন্ধ করুন
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={card}>
        <h2 className="mb-1 text-sm font-semibold">কানেক্ট করা চিকিৎসা</h2>
        <p className="mb-3 text-xs text-[var(--pd-admin-muted)]">মেয়াদ শেষ হলে চিকিৎসাটি বন্ধ হয়ে গ্রাহকের ক্রেডিট ফেরত যায় (সময়সীমা নীতি পেজে)।</p>
        {d.connected.length === 0 ? (
          <p className="text-sm text-[var(--pd-admin-muted)]">কোনো চলমান বা পেন্ডিং চিকিৎসা নেই।</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[var(--pd-admin-muted)]">
                  <th className="py-2">ডাক্তার</th>
                  <th>গ্রাহক</th>
                  <th>কানেক্ট</th>
                  <th>মেয়াদ শেষ হতে</th>
                  <th>অবস্থা</th>
                </tr>
              </thead>
              <tbody>
                {d.connected.map((c) => (
                  <tr key={c.id} className="border-t border-[var(--pd-admin-border)]">
                    <td className="py-2 font-medium">{c.doctor.name}</td>
                    <td>
                      {c.customer.name}
                      {c.customer.village ? <span className="text-xs text-[var(--pd-admin-muted)]"> · {c.customer.village}</span> : null}
                    </td>
                    <td>{c.connectedAt ? fmt(c.connectedAt) : "—"}</td>
                    <td>{minutesLeft(c.expiresAt)}</td>
                    <td>{c.onCall ? <AdminBadge variant="info">কলে</AdminBadge> : <AdminBadge variant="warning">উত্তর বাকি</AdminBadge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

type DoctorRow = {
  userId: string;
  name: string;
  phone: string | null;
  specialization: string | null;
  ratingAvg: number;
  ratingCount: number;
  allowed: boolean;
  note: string | null;
  sessions: number;
  completed: number;
};

/** /admin/free-zone-live/doctors — which doctors may open a Free Zone. */
export function FreeZoneLiveDoctors() {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const { data, error, reload } = useAdminData<{ items: DoctorRow[] }>(`${API}/doctors${query ? `?q=${encodeURIComponent(query)}` : ""}`);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;

  async function toggle(row: DoctorRow) {
    setBusy(row.userId);
    try {
      await send(`/doctors/${row.userId}`, "PUT", { allowed: !row.allowed });
      setMsg(row.allowed ? `${row.name}: অনুমতি বাতিল করা হয়েছে` : `${row.name}: ফ্রি জোন চালুর অনুমতি দেওয়া হয়েছে`);
      await reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "সংরক্ষণ হয়নি");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="ফ্রি জোন — ডাক্তারের অনুমতি" description="যাচাইকৃত (সক্রিয়) ডাক্তারদের মধ্যে যাঁদের অনুমতি দেবেন, শুধু তাঁরাই ফ্রি জোন চালু করতে পারবেন। অনুমতি বাতিল করলে চলমান সেশন বন্ধ হবে।" />
      <AdminToastNotice message={msg} kind="info" onDismiss={() => setMsg(null)} />
      <form
        className="flex max-w-xl gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(q.trim());
        }}
      >
        <input className={input} placeholder="নাম বা ফোন নম্বর" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="submit" className={btn}>খুঁজুন</button>
      </form>
      {!data ? (
        <AdminLoadingState message="লোড হচ্ছে…" />
      ) : (
        <section className={card}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[var(--pd-admin-muted)]">
                  <th className="py-2">ডাক্তার</th>
                  <th>ফোন</th>
                  <th>রেটিং</th>
                  <th>সেশন</th>
                  <th>সম্পন্ন চিকিৎসা</th>
                  <th>অনুমতি</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.userId} className="border-t border-[var(--pd-admin-border)]">
                    <td className="py-2">
                      <div className="font-medium">{r.name}</div>
                      {r.specialization ? <div className="text-xs text-[var(--pd-admin-muted)]">{r.specialization}</div> : null}
                    </td>
                    <td>{r.phone ?? "—"}</td>
                    <td>{r.ratingCount > 0 ? `★ ${r.ratingAvg.toFixed(2)} (${bn(r.ratingCount)})` : "—"}</td>
                    <td>{bn(r.sessions)}</td>
                    <td>{bn(r.completed)}</td>
                    <td>{r.allowed ? <AdminBadge variant="success">অনুমোদিত</AdminBadge> : <AdminBadge variant="neutral">অনুমতি নেই</AdminBadge>}</td>
                    <td className="text-right">
                      <button type="button" className={btnGhost} disabled={busy === r.userId} onClick={() => void toggle(r)}>
                        {r.allowed ? "অনুমতি বাতিল" : "অনুমতি দিন"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.items.length === 0 ? <p className="py-4 text-sm text-[var(--pd-admin-muted)]">কোনো সক্রিয় ডাক্তার পাওয়া যায়নি।</p> : null}
          </div>
        </section>
      )}
    </div>
  );
}

type Policy = {
  enabled: boolean;
  requireDoctorAccess: boolean;
  weeklyBaseCredits: number;
  monthlyCap: number;
  durationOptions: number[];
  pendingMaxHours: number;
  reminderBeforeHours: number;
  avgMinutesPerPatient: number;
  noShowConsumesCredit: boolean;
  ratingWeight: number;
  activityBonus: { enabled: boolean; postsPerCredit: number; commentsPerCredit: number; followersPerCredit: number; maxPerMonth: number };
};

/** /admin/free-zone-live/policy — credits, session lengths, pending window, rating weight; manual credit grants. */
export function FreeZoneLivePolicy() {
  const { data, error, reload } = useAdminData<Policy>(`${API}/policy`);
  const [s, setS] = useState<Policy | null>(null);
  const [durations, setDurations] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [grant, setGrant] = useState({ phone: "", amount: 1, note: "" });
  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;
  const p = s ?? data;
  const durationText = s ? durations : data.durationOptions.join(", ");
  const edit = (next: Policy) => {
    if (!s) setDurations(data.durationOptions.join(", "));
    setS(next);
  };
  const num = (v: string) => (v === "" ? 0 : Number(v));
  const field = (label: string, value: number, onChange: (n: number) => void, step = 1) => (
    <label className="grid gap-1 text-sm">
      {label}
      <input className={input} type="number" step={step} min={0} value={value} onChange={(e) => onChange(num(e.target.value))} />
    </label>
  );

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const options = durationText
        .split(/[,\s]+/)
        .map((x) => Number(x))
        .filter((x) => Number.isInteger(x) && x > 0);
      const saved = (await send("/policy", "PUT", { ...p, durationOptions: options })) as Policy;
      setS(saved);
      setDurations(saved.durationOptions.join(", "));
      setMsg("সংরক্ষিত হয়েছে। অবৈধ মান থাকলে আগের/ডিফল্ট মান রাখা হয়েছে।");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "সংরক্ষণ হয়নি");
    } finally {
      setBusy(false);
    }
  }

  async function giveCredit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await send("/credits", "POST", { phone: grant.phone.trim(), amount: grant.amount, ...(grant.note.trim() ? { note: grant.note.trim() } : {}) });
      setMsg(`${grant.phone}: এই মাসের জন্য ${bn(grant.amount)}টি অতিরিক্ত ক্রেডিট দেওয়া হয়েছে`);
      setGrant({ phone: "", amount: 1, note: "" });
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "ক্রেডিট দেওয়া যায়নি");
    } finally {
      setBusy(false);
    }
  }

  async function recompute() {
    setBusy(true);
    try {
      const r = (await send("/recompute-ratings", "POST")) as { doctors: number };
      setMsg(`${bn(r.doctors)} জন ডাক্তারের রেটিং আবার হিসাব করা হয়েছে`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "হিসাব করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="ফ্রি জোন নীতি" description="ক্রেডিট, সেশনের সময়, পেন্ডিং চিকিৎসার সময়সীমা ও রেটিংয়ের গুরুত্ব। সপ্তাহ শনিবার থেকে ও মাস ঢাকা সময় অনুযায়ী গণনা হয়।" />
      <AdminToastNotice message={msg} kind="info" onDismiss={() => setMsg(null)} />
      <form onSubmit={save} className="space-y-6">
        <AdminFormSection title="চালু ও অনুমতি">
          <div className="grid max-w-xl gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={p.enabled} onChange={(e) => edit({ ...p, enabled: e.target.checked })} />
              ফ্রি জোন চালু (বন্ধ করলে নতুন সেশন ও লাইনে যোগ দেওয়া বন্ধ)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={p.requireDoctorAccess} onChange={(e) => edit({ ...p, requireDoctorAccess: e.target.checked })} />
              শুধু অনুমোদিত ডাক্তাররা ফ্রি জোন চালু করতে পারবেন
            </label>
          </div>
        </AdminFormSection>
        <AdminFormSection title="গ্রাহকের ক্রেডিট" description="একটি ক্রেডিটে একটি ফ্রি চিকিৎসা। সাপ্তাহিক ক্রেডিট জমা থাকে না।">
          <div className="grid max-w-xl gap-4 sm:grid-cols-2">
            {field("প্রতি সপ্তাহে ক্রেডিট", p.weeklyBaseCredits, (v) => edit({ ...p, weeklyBaseCredits: v }))}
            {field("মাসে সর্বোচ্চ (বোনাস ছাড়া)", p.monthlyCap, (v) => edit({ ...p, monthlyCap: v }))}
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={p.noShowConsumesCredit} onChange={(e) => edit({ ...p, noShowConsumesCredit: e.target.checked })} />
              পালা এলেও সাড়া না দিলে (নো-শো) ক্রেডিট খরচ ধরা হবে
            </label>
          </div>
        </AdminFormSection>
        <AdminFormSection title="সক্রিয়তার বোনাস" description="কমিউনিটিতে এই মাসের পোস্ট ও মন্তব্য এবং মোট ফলোয়ার অনুযায়ী বোনাস ক্রেডিট। ০ দিলে সেই মাপকাঠি বন্ধ।">
          <div className="grid max-w-xl gap-4 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={p.activityBonus.enabled} onChange={(e) => edit({ ...p, activityBonus: { ...p.activityBonus, enabled: e.target.checked } })} />
              সক্রিয়তার বোনাস চালু
            </label>
            {field("প্রতি এতগুলো পোস্টে ১ ক্রেডিট", p.activityBonus.postsPerCredit, (v) => edit({ ...p, activityBonus: { ...p.activityBonus, postsPerCredit: v } }))}
            {field("প্রতি এতগুলো মন্তব্যে ১ ক্রেডিট", p.activityBonus.commentsPerCredit, (v) => edit({ ...p, activityBonus: { ...p.activityBonus, commentsPerCredit: v } }))}
            {field("প্রতি এতজন ফলোয়ারে ১ ক্রেডিট", p.activityBonus.followersPerCredit, (v) => edit({ ...p, activityBonus: { ...p.activityBonus, followersPerCredit: v } }))}
            {field("মাসে সর্বোচ্চ বোনাস ক্রেডিট", p.activityBonus.maxPerMonth, (v) => edit({ ...p, activityBonus: { ...p.activityBonus, maxPerMonth: v } }))}
          </div>
        </AdminFormSection>
        <AdminFormSection title="সেশন ও পেন্ডিং চিকিৎসা">
          <div className="grid max-w-xl gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm sm:col-span-2">
              ডাক্তার যেসব সময়সীমা বেছে নিতে পারবেন (মিনিট, কমা দিয়ে; সর্বোচ্চ ৬টি)
              <input className={input} value={durationText} onChange={(e) => { edit({ ...p }); setDurations(e.target.value); }} />
            </label>
            {field("কানেক্টের পর সম্পন্ন করার সময়সীমা (ঘণ্টা)", p.pendingMaxHours, (v) => edit({ ...p, pendingMaxHours: v }))}
            {field("মেয়াদ শেষের কত ঘণ্টা আগে রিমাইন্ডার", p.reminderBeforeHours, (v) => edit({ ...p, reminderBeforeHours: v }))}
            {field("গড় চিকিৎসার সময় (মিনিট, অপেক্ষার হিসাবে)", p.avgMinutesPerPatient, (v) => edit({ ...p, avgMinutesPerPatient: v }))}
          </div>
        </AdminFormSection>
        <AdminFormSection title="রেটিং" description="ফ্রি জোনের একটি রিভিউ পেইড রিভিউয়ের তুলনায় কত গুণ গুরুত্ব পাবে (১ থেকে ৫)।">
          <div className="grid max-w-xl gap-4 sm:grid-cols-2">
            {field("ফ্রি জোন রিভিউয়ের গুরুত্ব", p.ratingWeight, (v) => edit({ ...p, ratingWeight: v }), 0.1)}
            <div className="flex items-end">
              <button type="button" className={btnGhost} disabled={busy} onClick={() => void recompute()}>
                সব ডাক্তারের রেটিং আবার হিসাব করুন
              </button>
            </div>
          </div>
        </AdminFormSection>
        <button type="submit" disabled={busy || !s} className={btn}>
          নীতি সংরক্ষণ করুন
        </button>
      </form>

      <AdminFormSection title="বিশেষ ক্রেডিট দিন" description="নির্দিষ্ট গ্রাহককে এই মাসের জন্য অতিরিক্ত ক্রেডিট (যেমন অভিযোগের ক্ষতিপূরণ)।">
        <form onSubmit={giveCredit} className="grid max-w-xl gap-4 sm:grid-cols-3">
          <label className="grid gap-1 text-sm">
            গ্রাহকের ফোন
            <input className={input} required value={grant.phone} onChange={(e) => setGrant({ ...grant, phone: e.target.value })} />
          </label>
          <label className="grid gap-1 text-sm">
            ক্রেডিট (১–১০)
            <input className={input} type="number" min={1} max={10} value={grant.amount} onChange={(e) => setGrant({ ...grant, amount: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            কারণ (ঐচ্ছিক)
            <input className={input} value={grant.note} onChange={(e) => setGrant({ ...grant, note: e.target.value })} />
          </label>
          <div className="sm:col-span-3">
            <button type="submit" disabled={busy || grant.phone.trim().length < 6} className={btn}>
              ক্রেডিট দিন
            </button>
          </div>
        </form>
      </AdminFormSection>
    </div>
  );
}

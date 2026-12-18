"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { adminConfirm, adminPrompt } from "@/components/admin-ui/admin-dialogs";

type Points = { FREE_CONSULTATION_COMPLETED: number; FIVE_STAR_RATING: number };
type Prize = { rank: number; title: string; description?: string | null };
type PeriodRow = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  topN: number;
  minPoints: number;
  status: "DRAFT" | "ACTIVE" | "CLOSED";
  prizes: Prize[];
  winnerCount: number;
  appealCount: number;
};
type Detail = {
  id: string;
  title: string;
  status: string;
  winners: { id: string; rank: number; points: number; name: string; prizeTitle: string | null; status: string; adminNote: string | null }[];
  appeals: { id: string; name: string; note: string; status: string; adminNote: string | null }[];
};

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";
const btn = "rounded-lg border border-zinc-300 px-3 py-1.5 text-xs dark:border-zinc-600";
const statusBn: Record<string, string> = { DRAFT: "খসড়া", ACTIVE: "চলমান", CLOSED: "বন্ধ (ফল প্রকাশিত)", PENDING: "অপেক্ষমাণ", AWARDED: "প্রদান করা হয়েছে", REVOKED: "বাতিল", OPEN: "খোলা", ACCEPTED: "গৃহীত", REJECTED: "প্রত্যাখ্যাত" };
const J = { "Content-Type": "application/json" };

export function FreeZoneRewards() {
  const [points, setPoints] = useState<Points | null>(null);
  const [periods, setPeriods] = useState<PeriodRow[] | null>(null);
  const [open, setOpen] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", startsAt: "", endsAt: "", topN: 3, minPoints: 10 });
  const [prizes, setPrizes] = useState<Prize[]>([{ rank: 1, title: "" }]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, l] = await Promise.all([
        readAdminJson<Points>(await adminFetch("/api/admin/free-zone-points")),
        readAdminJson<{ items: PeriodRow[] }>(await adminFetch("/api/admin/free-zone-rewards")),
      ]);
      setPoints(p);
      setPeriods(l.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const say = (e: unknown, ok = "সম্পন্ন") => setMsg(e instanceof Error ? e.message : ok);

  async function savePoints(e: React.FormEvent) {
    e.preventDefault();
    if (!points) return;
    try {
      setPoints(await readAdminJson<Points>(await adminFetch("/api/admin/free-zone-points", { method: "PUT", headers: J, body: JSON.stringify(points) })));
      say(null, "পয়েন্ট সেটিংস সংরক্ষিত হয়েছে");
    } catch (err) {
      say(err);
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    try {
      await readAdminJson(
        await adminFetch("/api/admin/free-zone-rewards", {
          method: "POST",
          headers: J,
          body: JSON.stringify({
            ...form,
            startsAt: new Date(form.startsAt).toISOString(),
            endsAt: new Date(form.endsAt).toISOString(),
            prizes: prizes.filter((p) => p.title.trim()),
          }),
        }),
      );
      setForm({ title: "", startsAt: "", endsAt: "", topN: 3, minPoints: 10 });
      setPrizes([{ rank: 1, title: "" }]);
      say(null, "পুরস্কারের সময়কাল তৈরি হয়েছে (খসড়া)");
      await load();
    } catch (err) {
      say(err);
    }
  }

  async function detail(id: string) {
    try {
      setOpen(await readAdminJson<Detail>(await adminFetch(`/api/admin/free-zone-rewards/${id}`)));
    } catch (err) {
      say(err);
    }
  }

  async function setStatus(id: string, status: "ACTIVE" | "CLOSED") {
    if (status === "CLOSED" && !await adminConfirm("বন্ধ করলে বিজয়ী নির্ধারিত হবে এবং আর ফেরানো যাবে না। চালিয়ে যাবেন?")) return;
    try {
      await readAdminJson(await adminFetch(`/api/admin/free-zone-rewards/${id}`, { method: "PATCH", headers: J, body: JSON.stringify({ status }) }));
      say(null, status === "CLOSED" ? "ফল প্রকাশিত হয়েছে" : "চালু করা হয়েছে");
      await load();
      if (status === "CLOSED") await detail(id);
    } catch (err) {
      say(err);
    }
  }

  async function patchWinner(body: Record<string, unknown>) {
    if (!open) return;
    try {
      await readAdminJson(await adminFetch(`/api/admin/free-zone-rewards/${open.id}/winners/${typeof body.winnerId === "string" ? body.winnerId : "-"}`, { method: "PATCH", headers: J, body: JSON.stringify({ ...body, winnerId: undefined }) }));
      await detail(open.id);
      await load();
    } catch (err) {
      say(err);
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!points || !periods) return <AdminLoadingState message="লোড হচ্ছে…" />;
  const n = (v: string) => (v === "" ? 0 : Number(v));

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="পয়েন্ট ও পুরস্কার" description="ডাক্তারদের পয়েন্টের মান এবং লিডারবোর্ড অনুযায়ী পুরস্কারের সময়কাল এখান থেকে নিয়ন্ত্রণ করুন।" />
      <AdminToastNotice message={msg} kind="info" />

      <AdminFormSection title="পয়েন্টের মান" description="পরিবর্তন শুধু নতুন অর্জিত পয়েন্টে প্রযোজ্য; আগের পয়েন্ট বদলায় না।">
        <form onSubmit={savePoints} className="grid max-w-xl gap-4">
          <label className="grid gap-1 text-sm">
            ফ্রি পরামর্শ সম্পন্ন করলে পয়েন্ট
            <input className={input} type="number" min={0} value={points.FREE_CONSULTATION_COMPLETED} onChange={(e) => setPoints({ ...points, FREE_CONSULTATION_COMPLETED: n(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            ৫ তারা রেটিং পেলে অতিরিক্ত পয়েন্ট
            <input className={input} type="number" min={0} value={points.FIVE_STAR_RATING} onChange={(e) => setPoints({ ...points, FIVE_STAR_RATING: n(e.target.value) })} />
          </label>
          <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white">সংরক্ষণ করুন</button>
        </form>
      </AdminFormSection>

      <AdminFormSection title="নতুন পুরস্কারের সময়কাল" description="শুরু ও শেষের মধ্যে অর্জিত পয়েন্টে র‍্যাঙ্ক হবে। সময়কাল চালু করলে ডাক্তাররা পুরস্কার দেখতে পাবেন।">
        <form onSubmit={create} className="grid max-w-xl gap-3">
          <input className={input} placeholder="শিরোনাম (যেমন: নভেম্বর ২০২৬ সেরা ডাক্তার)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-sm">শুরু<input className={input} type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} required /></label>
            <label className="grid gap-1 text-sm">শেষ<input className={input} type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} required /></label>
            <label className="grid gap-1 text-sm">বিজয়ীর সংখ্যা<input className={input} type="number" min={1} max={20} value={form.topN} onChange={(e) => setForm({ ...form, topN: n(e.target.value) })} /></label>
            <label className="grid gap-1 text-sm">ন্যূনতম পয়েন্ট<input className={input} type="number" min={1} value={form.minPoints} onChange={(e) => setForm({ ...form, minPoints: n(e.target.value) })} /></label>
          </div>
          <p className="text-sm font-medium">পুরস্কার (র‍্যাঙ্ক অনুযায়ী)</p>
          {prizes.map((p, i) => (
            <div key={i} className="grid grid-cols-[64px_1fr_32px] gap-2">
              <input className={input} type="number" min={1} value={p.rank} onChange={(e) => setPrizes(prizes.map((x, j) => (j === i ? { ...x, rank: n(e.target.value) } : x)))} />
              <input className={input} placeholder="পুরস্কারের নাম (যেমন: ট্রফি + ৫০০০ টাকা)" value={p.title} onChange={(e) => setPrizes(prizes.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
              <button type="button" className={btn} onClick={() => setPrizes(prizes.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <button type="button" className={btn} onClick={() => setPrizes([...prizes, { rank: prizes.length + 1, title: "" }])}>+ পুরস্কার যোগ করুন</button>
          <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white">তৈরি করুন</button>
        </form>
      </AdminFormSection>

      <AdminFormSection title="সময়কালসমূহ" description="খসড়া → চালু → বন্ধ। বন্ধ করলে বিজয়ী স্বয়ংক্রিয়ভাবে নির্ধারিত হয়।">
        <div className="space-y-3">
          {periods.length === 0 ? <p className="text-sm">এখনো কোনো সময়কাল নেই।</p> : null}
          {periods.map((p) => (
            <div key={p.id} className="rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">{p.title} · {statusBn[p.status]}</p>
                  <p className="text-xs opacity-70">{new Date(p.startsAt).toLocaleString("bn-BD")} – {new Date(p.endsAt).toLocaleString("bn-BD")} · শীর্ষ {p.topN} · ন্যূনতম {p.minPoints} পয়েন্ট</p>
                  <p className="text-xs opacity-70">{p.prizes.map((x) => `${x.rank}: ${x.title}`).join(" | ") || "পুরস্কার নির্ধারিত নেই"}</p>
                </div>
                <div className="flex gap-2">
                  {p.status === "DRAFT" ? <button className={btn} onClick={() => void setStatus(p.id, "ACTIVE")}>চালু করুন</button> : null}
                  {p.status !== "CLOSED" ? <button className={btn} onClick={() => void setStatus(p.id, "CLOSED")}>বন্ধ করে ফল প্রকাশ</button> : null}
                  <button className={btn} onClick={() => void detail(p.id)}>বিজয়ী/আপিল ({p.winnerCount}/{p.appealCount})</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </AdminFormSection>

      {open ? (
        <AdminFormSection title={`${open.title} — বিজয়ী ও আপিল`} description={statusBn[open.status] ?? open.status}>
          <div className="space-y-4 text-sm">
            {open.winners.length === 0 ? <p>কোনো বিজয়ী নেই।</p> : null}
            {open.winners.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 p-2 dark:border-zinc-700">
                <span>#{w.rank} {w.name} · {w.points} পয়েন্ট · {w.prizeTitle ?? "পুরস্কার নেই"} · {statusBn[w.status]}</span>
                <span className="flex gap-2">
                  <button className={btn} onClick={async () => { const r = await adminPrompt("নতুন র‍্যাঙ্ক", String(w.rank)); const n = r ? Number(r) : NaN; if (!Number.isInteger(n) || n < 1) return; const t = await adminPrompt("পুরস্কারের নাম", w.prizeTitle ?? "") ?? undefined; void patchWinner({ winnerId: w.id, action: "edit", rank: n, prizeTitle: t }); }}>সম্পাদনা</button>
                  <button className={btn} onClick={() => void patchWinner({ winnerId: w.id, action: "award" })}>প্রদান করা হয়েছে</button>
                  <button className={btn} onClick={async () => { const note = await adminPrompt("বাতিলের কারণ") ?? undefined; void patchWinner({ winnerId: w.id, action: "revoke", adminNote: note }); }}>বাতিল</button>
                </span>
              </div>
            ))}
            <p className="font-medium">আপিল</p>
            {open.appeals.length === 0 ? <p>কোনো আপিল নেই।</p> : null}
            {open.appeals.map((a) => (
              <div key={a.id} className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-700">
                <p>{a.name} · {statusBn[a.status]}</p>
                <p className="opacity-80">{a.note}</p>
                {a.status === "OPEN" ? (
                  <span className="mt-1 flex gap-2">
                    <button className={btn} onClick={async () => { const r = await adminPrompt("কততম র‍্যাঙ্কে বিজয়ী তালিকায় যোগ করবেন? (খালি রাখলে শুধু আপিল গ্রহণ)"); const n = r ? Number(r) : NaN; void patchWinner({ appealId: a.id, accept: true, ...(Number.isInteger(n) && n > 0 ? { rank: n } : {}) }); }}>গ্রহণ</button>
                    <button className={btn} onClick={() => void patchWinner({ appealId: a.id, accept: false })}>প্রত্যাখ্যান</button>
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        </AdminFormSection>
      ) : null}
    </div>
  );
}

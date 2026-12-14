"use client";

import { ArrowLeft, CalendarClock, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { bnNumber } from "@/components/admin/areas/area-api";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminConfirmDialog } from "@/components/admin-ui/AdminConfirmDialog";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";

import { ageText, dayLabel, stateBn } from "./VaccinationPlans";
import { apiSend, inputCls, smallBtn, useApi, useFlash } from "./shared";

type Item = {
  id: string;
  diseaseCode: string;
  diseaseNameBn: string;
  doseNo: number | null;
  plannedOnKey: string;
  windowEndKey: string | null;
  engineStatus: string;
  status: "PLANNED" | "COMPLETED" | "REMOVED" | string;
  visitKey: string | null;
  vetNoteBn: string | null;
  overrideReason: string | null;
  reasonsBn: string[];
  basedOnUnverified: boolean;
};
type Detail = {
  plan: { id: string; versionNo: number; status: "DRAFT" | "AUTHORIZED" | "SUPERSEDED" | "CANCELLED"; evaluatedOnKey: string; engineVersion: string; vetNoteBn: string | null; authorizedAt: string | null; items: Item[] };
  subject: { kind: "ANIMAL" | "FLOCK"; name: string; customerName: string; groupCode: string | null; ageDays: number | null; sex: string | null; reproductiveState: string | null; lactationState: string | null; issues: string[] };
  createdAt: string;
  authorizedBy: string | null;
  history: { diseaseNameBn: string; doseNo: number | null; givenOnKey: string; verified: boolean }[];
  canApprove: boolean;
};

const LIST = "/admin/vaccination/plans";
const ENGINE_BN: Record<string, { text: string; tone: "warning" | "danger" | "info" | "success" | "neutral" }> = {
  NEEDS_REVIEW: { text: "ডাক্তারের মূল্যায়ন লাগবে", tone: "warning" },
  NEEDS_HISTORY: { text: "টিকার ইতিহাস দরকার", tone: "danger" },
  CONFLICT: { text: "রুলে সংঘাত", tone: "danger" },
  DEFERRED: { text: "স্থগিত", tone: "warning" },
  BLOCKED: { text: "নিষিদ্ধ", tone: "danger" },
};

export function VaccinationPlanReview({ planId }: Readonly<{ planId: string }>) {
  const { data, error, reload } = useApi<Detail>(`/plans/${planId}`);
  const { msg, busy, run } = useFlash();
  const [editing, setEditing] = useState<{ id: string; mode: "date" | "remove" | "note" } | null>(null);
  const [date, setDate] = useState("");
  const [windowEnd, setWindowEnd] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [vetNote, setVetNote] = useState("");
  const [confirm, setConfirm] = useState(false);

  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!data) return <AdminLoadingState />;
  const { plan, subject } = data;
  const draft = plan.status === "DRAFT";
  const can = data.canApprove && draft;
  const live = plan.items.filter((i) => i.status !== "REMOVED");
  const blockers = [
    live.some((i) => i.engineStatus === "NEEDS_HISTORY") ? "টিকার ইতিহাস জানানো হয়নি" : null,
    live.some((i) => i.engineStatus === "CONFLICT") ? "রুলে সংঘাত আছে" : null,
  ].filter((x): x is string => !!x);
  const preg = stateBn(subject.reproductiveState, "preg");
  const lact = stateBn(subject.lactationState, "lact");

  const startEdit = (it: Item, mode: "date" | "remove" | "note") => {
    setEditing({ id: it.id, mode });
    setDate(it.plannedOnKey);
    setWindowEnd(it.windowEndKey ?? "");
    setReason("");
    setNote(it.vetNoteBn ?? "");
  };
  const patch = (it: Item, body: unknown, okMsg: string) =>
    run(async () => { await apiSend(`/plans/${plan.id}/items/${it.id}`, "PATCH", body); setEditing(null); }, okMsg, reload);

  return (
    <div className="space-y-5">
      <Link href={LIST} className="inline-flex items-center gap-1 text-sm text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]"><ArrowLeft className="size-4" aria-hidden />পরিকল্পনার তালিকা</Link>
      <AdminPageHeader
        title={`${subject.name || "নামহীন"} — টিকা পরিকল্পনা (সংস্করণ ${bnNumber(plan.versionNo)})`}
        description={`${subject.kind === "FLOCK" ? "ফ্লক" : "প্রাণী"} • মালিক: ${subject.customerName || "—"} • ইঞ্জিন ${plan.engineVersion} • হিসাবের তারিখ ${plan.evaluatedOnKey}`}
        actions={plan.status === "DRAFT" ? <AdminBadge variant="warning">অনুমোদনের অপেক্ষায়</AdminBadge> : plan.status === "AUTHORIZED" ? <AdminBadge variant="success">অনুমোদিত</AdminBadge> : <AdminBadge variant="neutral">বাতিল/পুরোনো সংস্করণ</AdminBadge>}
      />
      {msg ? <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900" role="status">{msg}</p> : null}
      {!data.canApprove && draft ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">পর্যালোচনা ও অনুমোদন শুধু যাচাইকৃত ডাক্তার করতে পারেন; আপনি এখানে দেখতে পারছেন।</p> : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <section className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
            <h2 className="mb-3 text-base font-semibold">প্রাণীর অবস্থা (পরিকল্পনা বানানোর সময়)</h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div><dt className="text-xs text-[var(--pd-admin-muted)]">গ্রুপ</dt><dd className="font-medium">{subject.groupCode ?? "নির্ধারিত নয়"}</dd></div>
              <div><dt className="text-xs text-[var(--pd-admin-muted)]">বয়স</dt><dd className="font-medium">{ageText(subject.ageDays)}</dd></div>
              <div><dt className="text-xs text-[var(--pd-admin-muted)]">গর্ভাবস্থা</dt><dd><AdminBadge variant={preg.tone}>{preg.text}</AdminBadge></dd></div>
              <div><dt className="text-xs text-[var(--pd-admin-muted)]">দুগ্ধবতী</dt><dd><AdminBadge variant={lact.tone}>{lact.text}</AdminBadge></dd></div>
            </dl>
            {subject.reproductiveState === "UNKNOWN" && subject.sex !== "MALE" && subject.kind === "ANIMAL" ? <p className="mt-3 text-xs text-amber-700">গর্ভাবস্থা অজানা হলে গর্ভাবস্থায় স্থগিত/নিষিদ্ধ নীতির টিকাগুলো “ডাক্তারের মূল্যায়ন লাগবে” হয়ে আটকে থাকে — প্রয়োগের আগে প্রাণী দেখে নিশ্চিত হোন।</p> : null}
          </section>

          <section className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
            <h2 className="mb-3 text-base font-semibold">টিকার তালিকা ({bnNumber(live.length)})</h2>
            {plan.items.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">এই পরিকল্পনায় কোনো টিকা নেই — সম্ভবত এই গ্রুপের জন্য কোনো ACTIVE রুল নেই।</p> : null}
            <ul className="divide-y divide-[var(--pd-admin-border)]">
              {plan.items.map((it) => {
                const eng = ENGINE_BN[it.engineStatus];
                const removed = it.status === "REMOVED";
                return (
                  <li key={it.id} className={`py-3 ${removed ? "opacity-60" : ""}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold">{it.diseaseNameBn}{it.doseNo ? ` — ডোজ ${bnNumber(it.doseNo)}` : ""}</div>
                        <div className="text-sm text-[var(--pd-admin-muted)]"><CalendarClock className="mr-1 inline size-3.5" aria-hidden />{dayLabel(it.plannedOnKey)}{it.windowEndKey ? ` – ${dayLabel(it.windowEndKey)}` : ""}</div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {removed ? <AdminBadge variant="neutral">বাদ</AdminBadge> : it.status === "COMPLETED" ? <AdminBadge variant="success">সম্পন্ন</AdminBadge> : null}
                        {eng ? <AdminBadge variant={eng.tone}>{eng.text}</AdminBadge> : null}
                        {it.basedOnUnverified ? <AdminBadge variant="warning">অযাচাইকৃত ইতিহাসভিত্তিক</AdminBadge> : null}
                      </div>
                    </div>
                    {it.reasonsBn.length > 0 ? <p className="mt-1 text-xs text-[var(--pd-admin-muted)]">কারণ: {it.reasonsBn.join(" • ")}</p> : null}
                    {it.overrideReason ? <p className="mt-1 text-xs">ডাক্তারের পরিবর্তনের কারণ: {it.overrideReason}</p> : null}
                    {it.vetNoteBn ? <p className="mt-1 text-xs">ডাক্তারের নোট: {it.vetNoteBn}</p> : null}

                    {can && !removed && it.status !== "COMPLETED" ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" className={smallBtn} onClick={() => startEdit(it, "date")}>তারিখ বদলান</button>
                        <button type="button" className={smallBtn} onClick={() => startEdit(it, "note")}>নোট</button>
                        <button type="button" className="rounded-md border border-red-300 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300" onClick={() => startEdit(it, "remove")}><Trash2 className="mr-1 inline size-3" aria-hidden />বাদ দিন</button>
                      </div>
                    ) : null}

                    {editing?.id === it.id ? (
                      <div className="mt-3 space-y-2 rounded-lg bg-zinc-50 p-3 dark:bg-zinc-900">
                        {editing.mode === "date" ? (
                          <>
                            <div className="grid gap-2 sm:grid-cols-2">
                              <label className="text-xs">নতুন তারিখ<input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></label>
                              <label className="text-xs">সময়সীমার শেষ (ঐচ্ছিক)<input type="date" className={inputCls} value={windowEnd} onChange={(e) => setWindowEnd(e.target.value)} /></label>
                            </div>
                            <label className="block text-xs">বদলানোর কারণ *<input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="কেন তারিখ বদলাচ্ছেন (কমপক্ষে ৩ অক্ষর)" /></label>
                          </>
                        ) : null}
                        {editing.mode === "remove" ? <label className="block text-xs">বাদ দেওয়ার কারণ *<input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="কেন এই টিকা বাদ যাচ্ছে" /></label> : null}
                        {editing.mode === "note" ? <label className="block text-xs">মালিকের জন্য নোট<textarea className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></label> : null}
                        <div className="flex gap-2">
                          <AdminActionButton
                            disabled={busy || (editing.mode !== "note" && reason.trim().length < 3) || (editing.mode === "date" && !date)}
                            onClick={() =>
                              editing.mode === "date"
                                ? void patch(it, { type: "SET_DATE", plannedOnKey: date, windowEndKey: windowEnd || null, reason: reason.trim() }, "তারিখ বদলানো হয়েছে")
                                : editing.mode === "remove"
                                  ? void patch(it, { type: "REMOVE", reason: reason.trim() }, "টিকাটি বাদ দেওয়া হয়েছে")
                                  : void patch(it, { type: "NOTE", vetNoteBn: note.trim() || null }, "নোট সংরক্ষিত")
                            }
                          >
                            সংরক্ষণ
                          </AdminActionButton>
                          <AdminActionButton variant="secondary" onClick={() => setEditing(null)}>বাতিল</AdminActionButton>
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
            <h2 className="mb-3 text-base font-semibold">আগের টিকার রেকর্ড</h2>
            {data.history.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">কোনো রেকর্ড নেই।</p> : (
              <ul className="space-y-1 text-sm">
                {data.history.map((h, i) => (
                  <li key={`${h.diseaseNameBn}-${h.givenOnKey}-${i}`} className="flex items-center justify-between gap-2">
                    <span>{h.diseaseNameBn}{h.doseNo ? ` (ডোজ ${bnNumber(h.doseNo)})` : ""} — {h.givenOnKey}</span>
                    <AdminBadge variant={h.verified ? "success" : "neutral"}>{h.verified ? "যাচাইকৃত" : "অযাচাইকৃত"}</AdminBadge>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <section className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
            <h2 className="mb-2 flex items-center gap-2 text-base font-semibold"><ShieldCheck className="size-4 text-[#ff6c2f]" aria-hidden />অনুমোদন</h2>
            {plan.status === "AUTHORIZED" ? (
              <div className="space-y-1 text-sm">
                <p>অনুমোদিত: {dayLabel(plan.authorizedAt)}</p>
                {data.authorizedBy ? <p className="text-xs text-[var(--pd-admin-muted)]">{data.authorizedBy}</p> : null}
                {plan.vetNoteBn ? <p className="rounded bg-zinc-50 p-2 text-xs dark:bg-zinc-900">নোট: {plan.vetNoteBn}</p> : null}
                <p className="text-xs text-[var(--pd-admin-muted)]">অনুমোদিত পরিকল্পনা বদলানো যায় না; বদলাতে নতুন সংস্করণ বানাতে হবে।</p>
              </div>
            ) : draft ? (
              <div className="space-y-3 text-sm">
                {blockers.length > 0 ? <div className="rounded-lg bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-200">অনুমোদনের আগে সমাধান করুন: {blockers.join("; ")}।</div> : <p className="text-xs text-green-700">অনুমোদনে কোনো বাধা নেই।</p>}
                <label className="block text-xs">মালিকের জন্য সাধারণ নোট (ঐচ্ছিক)<textarea className={inputCls} rows={3} value={vetNote} onChange={(e) => setVetNote(e.target.value)} /></label>
                <AdminActionButton disabled={!can || blockers.length > 0 || busy} onClick={() => setConfirm(true)}>পর্যালোচনা শেষ — অনুমোদন দিন</AdminActionButton>
                {!data.canApprove ? <p className="text-xs text-[var(--pd-admin-muted)]">শুধু যাচাইকৃত ডাক্তার অনুমোদন দিতে পারেন।</p> : null}
              </div>
            ) : <p className="text-sm text-[var(--pd-admin-muted)]">এই সংস্করণ আর চালু নেই।</p>}
          </section>
        </aside>
      </div>

      {confirm ? (
        <AdminConfirmDialog
          title="পরিকল্পনা অনুমোদন"
          message="অনুমোদনের পর মালিক এই টিকাগুলো ও তারিখ দেখবেন এবং রিমাইন্ডার চালু হবে। আগের অনুমোদিত সংস্করণ (যদি থাকে) বাতিল হবে। নিশ্চিত?"
          confirmLabel="অনুমোদন দিন"
          busy={busy}
          onCancel={() => setConfirm(false)}
          onConfirm={() => void run(async () => { await apiSend(`/plans/${plan.id}/authorize`, "POST", { vetNoteBn: vetNote.trim() || null }); setConfirm(false); }, "পরিকল্পনা অনুমোদিত হয়েছে", reload)}
        />
      ) : null}
    </div>
  );
}

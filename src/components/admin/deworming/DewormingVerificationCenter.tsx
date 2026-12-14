"use client";

import { ClipboardCheck, Eye, Hourglass, PlayCircle, Search, ShieldCheck, Stethoscope } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { bnNumber } from "@/components/admin/areas/area-api";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination, PAGE_SIZES } from "@/components/admin-ui/AdminPagination";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { apiSend, inputCls, smallBtn, useApi, useFlash } from "./api";
import { ROLE_BN, STAGE_BN, STAGE_VARIANT, reviewHref, typeBn, type EntityType, type Me, type QueueData, type Reviewer, type Stage } from "./verification-shared";

type Quick = "" | "mine" | "READY_TO_ACTIVATE";

export function DewormingVerificationCenter() {
  const me = useApi<Me>("/verification/me");
  const q = useApi<QueueData>("/verification/queue");
  const reviewers = useApi<{ reviewers: Reviewer[] }>("/verification/reviewers");
  const { msg, busy, run } = useFlash();
  const router = useRouter();

  const [type, setType] = useState<"" | EntityType>("");
  const [stage, setStage] = useState<"" | Stage>("");
  const [quick, setQuick] = useState<Quick>("mine");
  const [text, setText] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [attest, setAttest] = useState(false);
  const [bulkMsg, setBulkMsg] = useState<string | null>(null);
  const [bulkNote, setBulkNote] = useState("");
  const [grant, setGrant] = useState({ email: "", role: "VET_REVIEWER" as Reviewer["role"], licence: "" });

  const roles = me.data?.roles;
  const mineStages = useMemo<Stage[]>(() => [...(roles?.isVetReviewer ? (["PENDING_VET"] as Stage[]) : []), ...(roles?.isFinalApprover ? (["PENDING_FINAL"] as Stage[]) : [])], [roles]);

  const list = useMemo(() => {
    const t = text.trim().toLowerCase();
    return (q.data?.items ?? []).filter((i) => {
      if (type && i.entityType !== type) return false;
      if (stage && i.stage !== stage) return false;
      if (quick === "mine" && !(mineStages.includes(i.stage) || (roles?.isFinalApprover && i.entityType === "RULE_VERSION" && i.status === "APPROVED"))) return false;
      if (quick === "READY_TO_ACTIVATE" && !(i.entityType === "RULE_VERSION" && i.status === "APPROVED")) return false;
      if (t && ![i.label, i.sublabel].some((x) => x.toLowerCase().includes(t))) return false;
      return true;
    });
  }, [q.data, type, stage, quick, text, mineStages, roles]);

  if (me.error || q.error) return <AdminErrorState message={(me.error ?? q.error) as string} onRetry={() => { void me.reload(); void q.reload(); }} />;
  if (!me.data || !q.data) return <AdminLoadingState />;

  const selected = (q.data.items ?? []).filter((i) => sel.has(i.id));
  const selType = selected[0]?.entityType;
  const mixed = selected.some((i) => i.entityType !== selType);
  const allIn = (s: Stage) => selected.length > 0 && !mixed && selected.every((i) => i.stage === s);
  const allApproved = selected.length > 0 && !mixed && selType === "RULE_VERSION" && selected.every((i) => i.status === "APPROVED");
  const allLive = selected.length > 0 && !mixed && selected.every((i) => i.stage === "VERIFIED");
  function bulk(action: "SUBMIT" | "VET_PASS" | "FINAL_APPROVE" | "WITHDRAW" | "ACTIVATE") {
    if (!selType) return;
    const body: Record<string, unknown> = { entityType: selType, ids: selected.map((i) => i.id), action };
    if (action === "VET_PASS") body.attest = attest;
    if (action === "WITHDRAW") body.note = bulkNote.trim();
    if (action === "ACTIVATE") body.effectiveFromKey = new Date().toISOString().slice(0, 10);
    void run(async () => {
      const r = await apiSend<{ requested: number; done: number; failed: { id: string; message: string }[] }>("/verification/bulk", "POST", body);
      const names = new Map(selected.map((i) => [i.id, i.label]));
      setBulkMsg(`${bnNumber(r.done)}/${bnNumber(r.requested)}টি সম্পন্ন।${r.failed.length ? ` বাদ: ` + r.failed.slice(0, 5).map((f) => `${names.get(f.id) ?? f.id} (${f.message})`).join("; ") + (r.failed.length > 5 ? ` …আরও ${bnNumber(r.failed.length - 5)}টি` : "") : ""}`);
    }, "বাল্ক কাজ শেষ", async () => { setSel(new Set()); setAttest(false); setBulkNote(""); await q.reload(); });
  }
  const c = q.data.counts;
  const lastPage = Math.max(1, Math.ceil(list.length / pageSize));
  const cur = Math.min(page, lastPage);
  const rows = list.slice((cur - 1) * pageSize, cur * pageSize);
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-[#ff6c2f] bg-[#fff1ea] text-[#ff6c2f]" : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)] hover:border-[#ff6c2f]"}`;
  const roleLine = [roles?.isVetReviewer ? "যাচাইকারী ডাক্তার" : null, roles?.isFinalApprover ? "চূড়ান্ত অনুমোদক" : null].filter(Boolean).join(" ও ") || "কোনো রিভিউয়ার-ভূমিকা নেই (শুধু প্রস্তুতি/জমা দিতে পারবেন)";

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="ভেরিফিকেশন সেন্টার"
        description="কৃমিনাশকের প্রোডাক্ট ও সময়সূচি রুল তিন ধাপে যাচাই হয়: প্রস্তুতকারী জমা দেন → যাচাইকারী ডাক্তার লেবেল/সূত্রের সাথে মিলিয়ে চেকলিস্টে সই করেন (জমাদাতা নিজে করতে পারেন না) → চূড়ান্ত অনুমোদক অনুমোদন দেন। রিভিউয়ের পর তথ্য বদলালে আবার রিভিউ লাগে। প্রতিটি ধাপ অডিট লগে থাকে।"
        actions={<button type="button" className={smallBtn} onClick={() => router.push("/admin/deworming/verification/companies")}>কোম্পানি যাচাই</button>}
      />
      {msg ? <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900" role="status">{msg}</p> : null}
      <p className="rounded-lg border border-[var(--pd-admin-border)] px-3 py-2 text-sm"><strong>আপনার ভূমিকা:</strong> {roleLine}</p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard title="প্রস্তুতি চলছে" titleEn="Draft" value={bnNumber(c.DRAFT)} description="এখনো জমা হয়নি" icon={ClipboardCheck} tone="orange" />
        <AdminStatCard title="ডাক্তারের রিভিউ বাকি" titleEn="Vet review" value={bnNumber(c.PENDING_VET)} description="যাচাইকারীর অপেক্ষায়" icon={Stethoscope} tone="yellow" />
        <AdminStatCard title="চূড়ান্ত অনুমোদন বাকি" titleEn="Final approval" value={bnNumber(c.PENDING_FINAL)} description="চূড়ান্ত অনুমোদকের অপেক্ষায়" icon={Hourglass} tone="purple" />
        <AdminStatCard title="চালুর অপেক্ষায় রুল" titleEn="Ready to activate" value={bnNumber(c.READY_TO_ACTIVATE)} description="অনুমোদিত, এখনো সক্রিয় নয়" icon={PlayCircle} tone="green" />
      </div>

      <AdminFormSection title="যাচাইয়ের তালিকা" description="‘আমার করণীয়’ আপনার ভূমিকা অনুযায়ী যা বাকি তা দেখায়।">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[14rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--pd-admin-muted)]" aria-hidden />
              <input className={`${inputCls} pl-9`} placeholder="নাম, কোম্পানি বা কোড…" value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} />
            </div>
            <select className={`${inputCls} max-w-[10rem]`} value={type} onChange={(e) => { setType(e.target.value as "" | EntityType); setPage(1); }}><option value="">প্রোডাক্ট ও রুল</option><option value="PRODUCT">শুধু প্রোডাক্ট</option><option value="RULE_VERSION">শুধু রুল</option></select>
            <select className={`${inputCls} max-w-[12rem]`} value={stage} onChange={(e) => { setStage(e.target.value as "" | Stage); setPage(1); }}><option value="">সব ধাপ</option>{(["DRAFT", "PENDING_VET", "PENDING_FINAL"] as Stage[]).map((s) => <option key={s} value={s}>{STAGE_BN[s]}</option>)}</select>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(quick === "mine")} onClick={() => { setQuick(quick === "mine" ? "" : "mine"); setPage(1); }}>আমার করণীয়</button>
            <button type="button" className={chip(quick === "READY_TO_ACTIVATE")} onClick={() => { setQuick(quick === "READY_TO_ACTIVATE" ? "" : "READY_TO_ACTIVATE"); setPage(1); }}>চালুর অপেক্ষায় রুল</button>
            <span className="ml-auto text-xs text-[var(--pd-admin-muted)]">{bnNumber(list.length)}টি</span>
          </div>
          {bulkMsg ? <p className="rounded-lg bg-zinc-100 px-3 py-2 text-xs dark:bg-zinc-900" role="status">{bulkMsg}</p> : null}
          {selected.length > 0 ? (
            <div className="space-y-2 rounded-lg border border-[#ff6c2f]/40 bg-[#fff7f2] px-3 py-2 text-sm dark:bg-zinc-900">
              <div className="flex flex-wrap items-center gap-2">
                <strong>{bnNumber(selected.length)}টি বাছাই</strong>
                {mixed ? <span className="text-xs text-amber-700">প্রোডাক্ট ও রুল একসাথে বাছা যাবে না।</span> : null}
                {allIn("DRAFT") ? <button className={smallBtn} disabled={busy} onClick={() => bulk("SUBMIT")}>সবগুলো রিভিউয়ে জমা দিন</button> : null}
                {allIn("PENDING_VET") && roles?.isVetReviewer ? <button className={smallBtn} disabled={busy || !attest} onClick={() => bulk("VET_PASS")}>সবগুলো সঠিক — সই করুন</button> : null}
                {allIn("PENDING_FINAL") && roles?.isFinalApprover ? <button className={smallBtn} disabled={busy} onClick={() => bulk("FINAL_APPROVE")}>সবগুলো চূড়ান্ত অনুমোদন</button> : null}
                {allApproved && roles?.isFinalApprover ? <button className={smallBtn} disabled={busy} onClick={() => bulk("ACTIVATE")}>সব রুল চালু করুন (আজ থেকে)</button> : null}
                {allLive && (roles?.isVetReviewer || roles?.isFinalApprover) ? <button className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-700 disabled:opacity-50" disabled={busy || bulkNote.trim().length < 3} onClick={() => bulk("WITHDRAW")}>সব প্রত্যাহার (অপ্রকাশ)</button> : null}
                <button className="ml-auto text-xs underline" onClick={() => setSel(new Set())}>বাছাই মুছুন</button>
              </div>
              {allIn("PENDING_VET") && roles?.isVetReviewer ? <label className="flex items-start gap-2 text-xs"><input type="checkbox" className="mt-0.5" checked={attest} onChange={(e) => setAttest(e.target.checked)} />আমি নিশ্চিত করছি: বাছাই করা প্রতিটি আইটেম আমি লেবেলের ছবি/সূত্রের সাথে মিলিয়ে দেখেছি এবং পুরো চেকলিস্টে সই করছি। (প্রতিটি আইটেম আলাদা নিয়মে যাচাই হয়; যেটা ব্যর্থ হবে সেটা বাদ পড়বে।)</label> : null}
              {allLive ? <input className={inputCls} placeholder="প্রত্যাহারের কারণ (আবশ্যক)" value={bulkNote} onChange={(e) => setBulkNote(e.target.value)} /> : null}
            </div>
          ) : null}
          {rows.length === 0 ? (
            <AdminEmptyState title="কিছু নেই" description={quick === "mine" ? "আপনার ভূমিকায় এখন কোনো কাজ বাকি নেই। ‘আমার করণীয়’ বন্ধ করে সব দেখুন।" : "ফিল্টার বদলান।"} icon={ShieldCheck} />
          ) : (
            <AdminTable
              headers={[<input key="all" type="checkbox" aria-label="এই পাতার সব বাছুন" checked={rows.length > 0 && rows.every((i) => sel.has(i.id))} onChange={() => setSel((s) => { const n = new Set(s); const all = rows.every((i) => n.has(i.id)); rows.forEach((i) => (all ? n.delete(i.id) : n.add(i.id))); return n; })} />, "আইটেম", "ধরন", "ধাপ", "অপেক্ষা", "জমা দিয়েছেন", "অ্যাকশন"]}
              rows={rows.map((i) => [
                <input key="c" type="checkbox" aria-label={`${i.label} বাছুন`} checked={sel.has(i.id)} onChange={() => setSel((s) => { const n = new Set(s); if (n.has(i.id)) n.delete(i.id); else n.add(i.id); return n; })} />,
                <button key="l" type="button" className="text-left" onClick={() => router.push(reviewHref(i.entityType, i.id))}><div className="font-semibold hover:text-[#ff6c2f]">{i.label}</div><div className="text-xs text-[var(--pd-admin-muted)]">{i.sublabel}</div></button>,
                <AdminBadge key="t" variant="neutral">{typeBn(i.entityType)}</AdminBadge>,
                <div key="s" className="space-y-1"><AdminBadge variant={STAGE_VARIANT[i.stage]}>{STAGE_BN[i.stage]}</AdminBadge>{i.entityType === "RULE_VERSION" && i.status === "APPROVED" ? <div><AdminBadge variant="success">চালুর অপেক্ষায়</AdminBadge></div> : null}{i.stage === "DRAFT" && i.missing.length ? <div className="text-[0.6875rem] text-amber-700">বাকি: {i.missing.join(", ")}</div> : null}</div>,
                i.waitingDays === null ? "—" : `${bnNumber(i.waitingDays)} দিন`,
                i.submittedByEmail ?? "—",
                <AdminRowActions key="a"><AdminIconButton icon={Eye} label="রিভিউ পেজ খুলুন" tone="primary" onClick={() => router.push(reviewHref(i.entityType, i.id))} /></AdminRowActions>,
              ])}
            />
          )}
          {list.length > 0 ? <AdminPagination page={cur} pageSize={pageSize} total={list.length} onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} /> : null}
        </div>
      </AdminFormSection>

      <AdminFormSection title="রিভিউয়ার ও চূড়ান্ত অনুমোদক" description="যাচাইকারী ডাক্তারের ভেটেরিনারি লাইসেন্স নম্বর আবশ্যক। শুধু সুপার অ্যাডমিন বা চূড়ান্ত অনুমোদক ভূমিকা দিতে/সরাতে পারেন।">
        <div className="space-y-3">
          {(reviewers.data?.reviewers ?? []).filter((r) => r.isActive).length === 0 ? <p className="text-sm text-amber-700">এখনো কেউ নির্ধারিত নেই — প্রথমে নিজেকে (বা নির্ভরযোগ্য ডাক্তারকে) নিচে যোগ করুন।</p> : (
            <ul className="divide-y divide-[var(--pd-admin-border)] text-sm">
              {(reviewers.data?.reviewers ?? []).filter((r) => r.isActive).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span><strong>{r.email ?? r.userId}</strong> • {ROLE_BN[r.role]} • লাইসেন্স: {r.vetLicenseNo ?? "—"}</span>
                  {me.data?.roles.canManageReviewers ? <button className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/verification/reviewers?id=${r.id}`, "DELETE"), "সরানো হয়েছে", reviewers.reload)}>সরান</button> : null}
                </li>
              ))}
            </ul>
          )}
          {me.data.roles.canManageReviewers ? (
            <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
              <input className={inputCls} placeholder="ব্যবহারকারীর ইমেইল" value={grant.email} onChange={(e) => setGrant({ ...grant, email: e.target.value })} />
              <select className={inputCls} value={grant.role} onChange={(e) => setGrant({ ...grant, role: e.target.value as Reviewer["role"] })}><option value="VET_REVIEWER">যাচাইকারী ডাক্তার</option><option value="FINAL_APPROVER">চূড়ান্ত অনুমোদক</option></select>
              <input className={inputCls} placeholder="ভেট লাইসেন্স নম্বর" value={grant.licence} onChange={(e) => setGrant({ ...grant, licence: e.target.value })} />
              <AdminActionButton disabled={busy || !grant.email.trim() || !grant.licence.trim()} onClick={() => void run(() => apiSend("/verification/reviewers", "POST", { email: grant.email.trim(), role: grant.role, vetLicenseNo: grant.licence.trim() }), "ভূমিকা দেওয়া হয়েছে", async () => { setGrant({ ...grant, email: "", licence: "" }); await reviewers.reload(); await me.reload(); })}>যোগ করুন</AdminActionButton>
            </div>
          ) : null}
        </div>
      </AdminFormSection>
    </div>
  );
}

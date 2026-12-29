"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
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
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

type Quick = "" | "mine" | "READY_TO_ACTIVATE";

const EN_STAGE: Record<Stage, string> = { DRAFT: "Preparing", PENDING_VET: "Vet review pending", PENDING_FINAL: "Final approval pending", VERIFIED: "Verified", WITHDRAWN: "Withdrawn" };
const EN_ROLE: Record<string, string> = { PREPARER: "Preparer", VET_REVIEWER: "Vet reviewer", FINAL_APPROVER: "Final approver" };
const typeEn = (t: EntityType) => (t === "PRODUCT" ? "Product" : "Rule");

export function DewormingVerificationCenter() {
  const me = useApi<Me>("/verification/me");
  const q = useApi<QueueData>("/verification/queue");
  const reviewers = useApi<{ reviewers: Reviewer[] }>("/verification/reviewers");
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const { lang, pick } = useAdminI18n();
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
      setBulkMsg(pick(`${bnNumber(r.done)}/${bnNumber(r.requested)}টি সম্পন্ন।${r.failed.length ? ` বাদ: ` + r.failed.slice(0, 5).map((f) => `${names.get(f.id) ?? f.id} (${f.message})`).join("; ") + (r.failed.length > 5 ? ` …আরও ${bnNumber(r.failed.length - 5)}টি` : "") : ""}`, `${r.done}/${r.requested} done.${r.failed.length ? ` Failed: ` + r.failed.slice(0, 5).map((f) => `${names.get(f.id) ?? f.id} (${f.message})`).join("; ") + (r.failed.length > 5 ? ` …${r.failed.length - 5} more` : "") : ""}`));
    }, "", async () => { setSel(new Set()); setAttest(false); setBulkNote(""); await q.reload(); });
  }
  const c = q.data.counts;
  const lastPage = Math.max(1, Math.ceil(list.length / pageSize));
  const cur = Math.min(page, lastPage);
  const rows = list.slice((cur - 1) * pageSize, cur * pageSize);
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-[#ff6c2f] bg-[#fff1ea] text-[#ff6c2f]" : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)] hover:border-[#ff6c2f]"}`;
  const roleLine = [roles?.isVetReviewer ? pick("যাচাইকারী ডাক্তার", "Vet reviewer") : null, roles?.isFinalApprover ? pick("চূড়ান্ত অনুমোদক", "Final approver") : null].filter(Boolean).join(pick(" ও ", " & ")) || pick("কোনো রিভিউয়ার-ভূমিকা নেই (শুধু প্রস্তুতি/জমা দিতে পারবেন)", "No reviewer role (you can only prepare/submit)");

  return (
    <div className="space-y-6" lang={lang}>
      <AdminPageHeader
        title={pick("ভেরিফিকেশন সেন্টার", "Verification center")}
        description={pick("কৃমিনাশকের প্রোডাক্ট ও সময়সূচি রুল তিন ধাপে যাচাই হয়: প্রস্তুতকারী জমা দেন → যাচাইকারী ডাক্তার লেবেল/সূত্রের সাথে মিলিয়ে চেকলিস্টে সই করেন → চূড়ান্ত অনুমোদক অনুমোদন দেন। একই অ্যাকাউন্ট নিজের জমা দেওয়া আইটেম নিজেই যাচাই ও অনুমোদন করতে পারে (এক ডাক্তারের প্র্যাকটিসের জন্য)। রিভিউয়ের পর তথ্য বদলালে আবার রিভিউ লাগে। প্রতিটি ধাপ অডিট লগে থাকে — কে কোন ধাপ করেছেন তা সবসময় রেকর্ড হয়।", "Deworming products and schedule rules are verified in three steps: the preparer submits → the vet reviewer checks against the label/source and signs the checklist → the final approver approves. The same account can verify and approve items it submitted itself (for a single-doctor practice). Changing data after review requires review again. Every step is kept in the audit log — who did which step is always recorded.")}
        actions={<button type="button" className={smallBtn} onClick={() => router.push("/admin/deworming/verification/companies")}>{pick("কোম্পানি যাচাই", "Verify companies")}</button>}
      />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />
      <p className="rounded-lg border border-[var(--pd-admin-border)] px-3 py-2 text-sm"><strong>{pick("আপনার ভূমিকা:", "Your role:")}</strong> {roleLine}</p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard title={pick("প্রস্তুতি চলছে", "Preparing")} value={bnNumber(c.DRAFT)} description={pick("এখনো জমা হয়নি", "Not submitted yet")} icon={ClipboardCheck} tone="orange" />
        <AdminStatCard title={pick("ডাক্তারের রিভিউ বাকি", "Vet review pending")} value={bnNumber(c.PENDING_VET)} description={pick("যাচাইকারীর অপেক্ষায়", "Awaiting reviewer")} icon={Stethoscope} tone="yellow" />
        <AdminStatCard title={pick("চূড়ান্ত অনুমোদন বাকি", "Final approval pending")} value={bnNumber(c.PENDING_FINAL)} description={pick("চূড়ান্ত অনুমোদকের অপেক্ষায়", "Awaiting final approver")} icon={Hourglass} tone="purple" />
        <AdminStatCard title={pick("চালুর অপেক্ষায় রুল", "Rules ready to activate")} value={bnNumber(c.READY_TO_ACTIVATE)} description={pick("অনুমোদিত, এখনো সক্রিয় নয়", "Approved, not yet active")} icon={PlayCircle} tone="green" />
      </div>

      <AdminFormSection title={pick("যাচাইয়ের তালিকা", "Verification queue")} description={pick("‘আমার করণীয়’ আপনার ভূমিকা অনুযায়ী যা বাকি তা দেখায়।", "‘My tasks’ shows what is pending for your role.")}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[14rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--pd-admin-muted)]" aria-hidden />
              <input className={`${inputCls} pl-9`} placeholder={pick("নাম, কোম্পানি বা কোড…", "Name, company or code…")} value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} />
            </div>
            <select className={`${inputCls} max-w-[10rem]`} value={type} onChange={(e) => { setType(e.target.value as "" | EntityType); setPage(1); }}><option value="">{pick("প্রোডাক্ট ও রুল", "Products & rules")}</option><option value="PRODUCT">{pick("শুধু প্রোডাক্ট", "Products only")}</option><option value="RULE_VERSION">{pick("শুধু রুল", "Rules only")}</option></select>
            <select className={`${inputCls} max-w-[12rem]`} value={stage} onChange={(e) => { setStage(e.target.value as "" | Stage); setPage(1); }}><option value="">{pick("সব ধাপ", "All stages")}</option>{(["DRAFT", "PENDING_VET", "PENDING_FINAL"] as Stage[]).map((s) => <option key={s} value={s}>{pick(STAGE_BN[s], EN_STAGE[s])}</option>)}</select>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(quick === "mine")} onClick={() => { setQuick(quick === "mine" ? "" : "mine"); setPage(1); }}>{pick("আমার করণীয়", "My tasks")}</button>
            <button type="button" className={chip(quick === "READY_TO_ACTIVATE")} onClick={() => { setQuick(quick === "READY_TO_ACTIVATE" ? "" : "READY_TO_ACTIVATE"); setPage(1); }}>{pick("চালুর অপেক্ষায় রুল", "Rules ready to activate")}</button>
            <span className="ml-auto text-xs text-[var(--pd-admin-muted)]">{pick(`${bnNumber(list.length)}টি`, `${list.length}`)}</span>
          </div>
          <AdminToastNotice message={bulkMsg} kind="info" />
          {selected.length > 0 ? (
            <div className="space-y-2 rounded-lg border border-[#ff6c2f]/40 bg-[#fff7f2] px-3 py-2 text-sm dark:bg-zinc-900">
              <div className="flex flex-wrap items-center gap-2">
                <strong>{pick(`${bnNumber(selected.length)}টি বাছাই`, `${selected.length} selected`)}</strong>
                {mixed ? <span className="text-xs text-amber-700">{pick("প্রোডাক্ট ও রুল একসাথে বাছা যাবে না।", "Products and rules cannot be selected together.")}</span> : null}
                {allIn("DRAFT") ? <button className={smallBtn} disabled={busy} onClick={() => bulk("SUBMIT")}>{pick("সবগুলো রিভিউয়ে জমা দিন", "Submit all for review")}</button> : null}
                {allIn("PENDING_VET") && roles?.isVetReviewer ? <button className={smallBtn} disabled={busy || !attest} onClick={() => bulk("VET_PASS")}>{pick("সবগুলো সঠিক — সই করুন", "All correct — sign")}</button> : null}
                {allIn("PENDING_FINAL") && roles?.isFinalApprover ? <button className={smallBtn} disabled={busy} onClick={() => bulk("FINAL_APPROVE")}>{pick("সবগুলো চূড়ান্ত অনুমোদন", "Approve all finally")}</button> : null}
                {allApproved && roles?.isFinalApprover ? <button className={smallBtn} disabled={busy} onClick={() => bulk("ACTIVATE")}>{pick("সব রুল চালু করুন (আজ থেকে)", "Activate all rules (from today)")}</button> : null}
                {allLive && (roles?.isVetReviewer || roles?.isFinalApprover) ? <button className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-700 disabled:opacity-50" disabled={busy || bulkNote.trim().length < 3} onClick={() => bulk("WITHDRAW")}>{pick("সব প্রত্যাহার (অপ্রকাশ)", "Withdraw all (unpublish)")}</button> : null}
                <button className="ml-auto text-xs underline" onClick={() => setSel(new Set())}>{pick("বাছাই মুছুন", "Clear selection")}</button>
              </div>
              {allIn("PENDING_VET") && roles?.isVetReviewer ? <label className="flex items-start gap-2 text-xs"><input type="checkbox" className="mt-0.5" checked={attest} onChange={(e) => setAttest(e.target.checked)} />{pick("আমি নিশ্চিত করছি: বাছাই করা প্রতিটি আইটেম আমি লেবেলের ছবি/সূত্রের সাথে মিলিয়ে দেখেছি এবং পুরো চেকলিস্টে সই করছি। (প্রতিটি আইটেম আলাদা নিয়মে যাচাই হয়; যেটা ব্যর্থ হবে সেটা বাদ পড়বে।)", "I confirm: I have checked each selected item against the label photo/source and sign the full checklist. (Each item is verified by its own rule; any that fails will be dropped.)")}</label> : null}
              {allLive ? <input className={inputCls} placeholder={pick("প্রত্যাহারের কারণ (আবশ্যক)", "Withdrawal reason (required)")} value={bulkNote} onChange={(e) => setBulkNote(e.target.value)} /> : null}
            </div>
          ) : null}
          {rows.length === 0 ? (
            <AdminEmptyState title={pick("কিছু নেই", "Nothing here")} description={quick === "mine" ? pick("আপনার ভূমিকায় এখন কোনো কাজ বাকি নেই। ‘আমার করণীয়’ বন্ধ করে সব দেখুন।", "Nothing is pending for your role right now. Turn off ‘My tasks’ to see everything.") : pick("ফিল্টার বদলান।", "Change the filters.")} icon={ShieldCheck} />
          ) : (
            <AdminTable
              headers={[<input key="all" type="checkbox" aria-label={pick("এই পাতার সব বাছুন", "Select all on this page")} checked={rows.length > 0 && rows.every((i) => sel.has(i.id))} onChange={() => setSel((s) => { const n = new Set(s); const all = rows.every((i) => n.has(i.id)); rows.forEach((i) => (all ? n.delete(i.id) : n.add(i.id))); return n; })} />, pick("আইটেম", "Item"), pick("ধরন", "Type"), pick("ধাপ", "Stage"), pick("অপেক্ষা", "Waiting"), pick("জমা দিয়েছেন", "Submitted by"), pick("অ্যাকশন", "Actions")]}
              rows={rows.map((i) => [
                <input key="c" type="checkbox" aria-label={pick(`${i.label} বাছুন`, `Select ${i.label}`)} checked={sel.has(i.id)} onChange={() => setSel((s) => { const n = new Set(s); if (n.has(i.id)) n.delete(i.id); else n.add(i.id); return n; })} />,
                <button key="l" type="button" className="text-left" onClick={() => router.push(reviewHref(i.entityType, i.id))}><div className="font-semibold hover:text-[#ff6c2f]">{i.label}</div><div className="text-xs text-[var(--pd-admin-muted)]">{i.sublabel}</div></button>,
                <AdminBadge key="t" variant="neutral">{pick(typeBn(i.entityType), typeEn(i.entityType))}</AdminBadge>,
                <div key="s" className="space-y-1"><AdminBadge variant={STAGE_VARIANT[i.stage]}>{pick(STAGE_BN[i.stage], EN_STAGE[i.stage])}</AdminBadge>{i.entityType === "RULE_VERSION" && i.status === "APPROVED" ? <div><AdminBadge variant="success">{pick("চালুর অপেক্ষায়", "Ready to activate")}</AdminBadge></div> : null}{i.stage === "DRAFT" && i.missing.length ? <div className="text-[0.6875rem] text-amber-700">{pick("বাকি:", "Missing:")} {i.missing.join(", ")}</div> : null}</div>,
                i.waitingDays === null ? "—" : pick(`${bnNumber(i.waitingDays)} দিন`, `${i.waitingDays} days`),
                i.submittedByEmail ?? "—",
                <AdminRowActions key="a"><AdminIconButton icon={Eye} label={pick("রিভিউ পেজ খুলুন", "Open review page")} tone="primary" onClick={() => router.push(reviewHref(i.entityType, i.id))} /></AdminRowActions>,
              ])}
            />
          )}
          {list.length > 0 ? <AdminPagination page={cur} pageSize={pageSize} total={list.length} onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} /> : null}
        </div>
      </AdminFormSection>

      <AdminFormSection title={pick("রিভিউয়ার ও চূড়ান্ত অনুমোদক", "Reviewers & final approver")} description={pick("যাচাইকারী ডাক্তারের ভেটেরিনারি লাইসেন্স নম্বর আবশ্যক। শুধু সুপার অ্যাডমিন বা চূড়ান্ত অনুমোদক ভূমিকা দিতে/সরাতে পারেন।", "The vet reviewer's veterinary license number is required. Only a super admin or final approver can grant/remove roles.")}>
        <div className="space-y-3">
          {(reviewers.data?.reviewers ?? []).filter((r) => r.isActive).length === 0 ? <p className="text-sm text-amber-700">{pick("এখনো কেউ নির্ধারিত নেই — প্রথমে নিজেকে (বা নির্ভরযোগ্য ডাক্তারকে) নিচে যোগ করুন।", "No one assigned yet — add yourself (or a trusted doctor) below first.")}</p> : (
            <ul className="divide-y divide-[var(--pd-admin-border)] text-sm">
              {(reviewers.data?.reviewers ?? []).filter((r) => r.isActive).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span><strong>{r.email ?? r.userId}</strong> • {pick(ROLE_BN[r.role], EN_ROLE[r.role] ?? r.role)} • {pick("লাইসেন্স:", "License:")} {r.vetLicenseNo ?? "—"}</span>
                  {me.data?.roles.canManageReviewers ? <button className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/verification/reviewers?id=${r.id}`, "DELETE"), pick("সরানো হয়েছে", "Removed"), reviewers.reload)}>{pick("সরান", "Remove")}</button> : null}
                </li>
              ))}
            </ul>
          )}
          {me.data.roles.canManageReviewers ? (
            <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
              <input className={inputCls} placeholder={pick("ব্যবহারকারীর ইমেইল", "User email")} value={grant.email} onChange={(e) => setGrant({ ...grant, email: e.target.value })} />
              <select className={inputCls} value={grant.role} onChange={(e) => setGrant({ ...grant, role: e.target.value as Reviewer["role"] })}><option value="VET_REVIEWER">{pick("যাচাইকারী ডাক্তার", "Vet reviewer")}</option><option value="FINAL_APPROVER">{pick("চূড়ান্ত অনুমোদক", "Final approver")}</option></select>
              <input className={inputCls} placeholder={pick("ভেট লাইসেন্স নম্বর", "Vet license number")} value={grant.licence} onChange={(e) => setGrant({ ...grant, licence: e.target.value })} />
              <AdminActionButton disabled={busy || !grant.email.trim() || !grant.licence.trim()} onClick={() => void run(() => apiSend("/verification/reviewers", "POST", { email: grant.email.trim(), role: grant.role, vetLicenseNo: grant.licence.trim() }), pick("ভূমিকা দেওয়া হয়েছে", "Role granted"), async () => { setGrant({ ...grant, email: "", licence: "" }); await reviewers.reload(); await me.reload(); })}>{pick("যোগ করুন", "Add")}</AdminActionButton>
            </div>
          ) : null}
        </div>
      </AdminFormSection>
    </div>
  );
}

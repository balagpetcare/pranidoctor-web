"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { summarizeEntry } from "./dose-shared";
import { ArrowLeft, CheckCircle2, Circle } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";

import { StatusBadge, apiSend, dateOnly, inputCls, useApi, useFlash, type DewormCatalog, type DewormRule } from "./api";
import { summary } from "./DewormingRules";
import { USE_CATS, checks as productChecks, useCatName, wd, type Product } from "./product-shared";
import { showToast } from "@/lib/admin/toast";
import { ACTION_BN, ROLE_BN, STAGE_BN, STAGE_VARIANT, type EntityType, type Me, type Stage, type VerifyEvent, type VerifyState } from "./verification-shared";

const LIST = "/admin/deworming/verification";
const STEPS: { stage: Stage; label: string }[] = [
  { stage: "DRAFT", label: "প্রস্তুতি ও জমা" },
  { stage: "PENDING_VET", label: "যাচাইকারী ডাক্তারের রিভিউ" },
  { stage: "PENDING_FINAL", label: "চূড়ান্ত অনুমোদন" },
  { stage: "VERIFIED", label: "যাচাইকৃত" },
];
const REPRO_LABEL: Record<string, string> = { ALLOWED: "অনুমোদিত", DEFER: "স্থগিত", CONTRAINDICATED: "নিষিদ্ধ", UNKNOWN: "ঠিক হয়নি" };

function Card({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-5 shadow-[var(--pd-admin-card-shadow)]">
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
const Row = ({ k, v }: Readonly<{ k: string; v: ReactNode }>) => (
  <div className="grid gap-1 text-sm sm:grid-cols-[11rem_1fr]"><span className="text-[var(--pd-admin-muted)]">{k}</span><span>{v || "—"}</span></div>
);

export function DewormingReviewPage({ entityType, id }: Readonly<{ entityType: EntityType; id: string }>) {
  const me = useApi<Me>("/verification/me");
  const ev = useApi<{ events: VerifyEvent[]; state: VerifyState }>(`/verification/events?entityType=${entityType}&entityId=${id}`);
  const prods = useApi<{ products: Product[] }>(entityType === "PRODUCT" ? "/products" : "/catalog");
  const rules = useApi<{ rules: DewormRule[] }>(entityType === "RULE_VERSION" ? "/rules" : "/catalog");
  const cat = useApi<DewormCatalog>("/catalog");
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const [from, setFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [zoom, setZoom] = useState<string | null>(null);

  const product = entityType === "PRODUCT" ? (prods.data as { products?: Product[] } | null)?.products?.find((p) => p.id === id) ?? null : null;
  const rule = entityType === "RULE_VERSION" ? (rules.data as { rules?: DewormRule[] } | null)?.rules?.find((r) => r.versions.some((v) => v.id === id)) ?? null : null;
  const version = rule?.versions.find((v) => v.id === id) ?? null;
  const gname = useMemo(() => { const m = new Map((cat.data?.groups ?? []).map((g) => [g.code, g.nameBn])); return (c: string) => m.get(c) ?? c; }, [cat.data]);
  const speciesOf = (codes: string[]) => { const sp = [...new Set((cat.data?.groups ?? []).filter((g) => codes.includes(g.code)).map((g) => g.speciesCode))]; return sp.length ? `প্রজাতি: ${sp.join(", ")} • ` : ""; };

  if (me.error || ev.error) return <AdminErrorState message={(me.error ?? ev.error) as string} onRetry={() => { void me.reload(); void ev.reload(); }} />;
  if (!me.data || !ev.data) return <AdminLoadingState />;
  const st = ev.data.state;
  const roles = me.data.roles;
  const list = me.data.checklists[entityType];
  const allTicked = list.every((i) => checks[i.key] === true);
  const lastPass = ev.data.events.find((e) => e.action === "VET_PASS");
  const title = product ? product.brandNameEn : version && rule ? `${rule.code} v${version.versionNo}` : "রিভিউ";
  const base = entityType === "PRODUCT" ? `/verification/products/${id}` : `/verification/rules/${id}`;
  const stepIdx = STEPS.findIndex((s) => s.stage === (st.stage === "WITHDRAWN" ? "DRAFT" : st.stage));

  const act = (body: Record<string, unknown>, ok: string) => {
    if (body.action === "SUBMIT" && product) {
      const missing = productChecks(product).filter((c) => c.required && !c.ok).map((c) => c.label);
      if (missing.length) {
        showToast(`জমা দেওয়ার আগে এগুলো পূরণ করুন:\n• ${missing.join("\n• ")}\n(প্রোডাক্ট সম্পাদনা পেজে গিয়ে সংরক্ষণ করুন)`, "error", 9000);
        return;
      }
    }
    void run(() => apiSend(base, "POST", body), ok, async () => { setNote(""); setChecks({}); await ev.reload(); await (entityType === "PRODUCT" ? prods.reload() : rules.reload()); });
  };

  const photos = product?.labelImageFileIds ?? [];
  const noteOk = note.trim().length >= 3;

  return (
    <div className="space-y-6" lang="bn">
      <div><Link href={LIST} className="inline-flex items-center gap-1 text-sm text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]"><ArrowLeft className="size-4" aria-hidden />ভেরিফিকেশন সেন্টার</Link></div>
      <AdminPageHeader
        title={title}
        description={product ? `${product.genericNameBn} • ${product.company?.nameBn || product.company?.nameEn || "কোম্পানি নেই"} • ${product.code}` : version && rule ? `${rule.target.nameBn} • ${rule.code}` : ""}
        actions={<div className="flex items-center gap-2"><AdminBadge variant={STAGE_VARIANT[st.stage]}>{STAGE_BN[st.stage]}</AdminBadge>{product ? <StatusBadge status={product.verification} /> : null}</div>}
      />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="space-y-6">
          {product ? (
            <>
              <Card title="লেবেলের ছবি — এর সাথে মিলিয়ে দেখুন">
                {photos.length === 0 ? <p className="text-sm text-red-700">কোনো ছবি নেই — রিভিউ করা যাবে না।</p> : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {photos.map((p) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={p} src={`/api/admin/uploads/${p}`} alt="লেবেলের ছবি" className="aspect-square w-full cursor-zoom-in rounded-lg border border-[var(--pd-admin-border)] object-cover" onClick={() => setZoom(p)} />
                    ))}
                  </div>
                )}
              </Card>
              <Card title="যে তথ্য যাচাই হচ্ছে">
                <Row k="ব্র্যান্ড" v={`${product.brandNameEn} / ${product.brandNameBn}`} />
                <Row k="জেনেরিক" v={`${product.genericNameEn} / ${product.genericNameBn}`} />
                <Row k="কোম্পানি" v={product.company?.nameBn || product.company?.nameEn} />
                <Row k="ফর্ম ও শক্তি" v={[product.dosageForm, product.strengthText].filter(Boolean).join(" • ")} />
                <Row k="প্রজাতি" v={(product.useCategories ?? []).map(useCatName).join(", ")} />
                <Row k="কৃমির ধরন" v={product.targetCodes.join(", ")} />
                <Row k="গ্রুপ" v={product.groupCodes.map(gname).join(", ")} />
                <Row k="লেবেলের মাত্রা" v={product.labelDoseText} />
                <Row k="ওজন অনুযায়ী ডোজ (যাচাই করুন)" v={(product.doseSpec ?? []).length ? (product.doseSpec ?? []).map(summarizeEntry).join(" • ") : "সেট নেই — অ্যাপ নিজে হিসাব করবে না"} />
                <Row k="অপেক্ষার সময়" v={`মাংস: ${wd(product.meatDays, product.meatProhibited, "দিন")} • দুধ: ${wd(product.milkHours, product.milkProhibited, "ঘণ্টা")} • ডিম: ${wd(product.eggDays, product.eggProhibited, "দিন")}`} />
                <Row k="গর্ভের প্রথম ভাগ" v={REPRO_LABEL[product.pregnancyEarlyPolicy] ?? product.pregnancyEarlyPolicy} />
                <Row k="গর্ভের মাঝের ভাগ" v={REPRO_LABEL[product.pregnancyMidPolicy] ?? product.pregnancyMidPolicy} />
                <Row k="গর্ভের শেষ ভাগ" v={REPRO_LABEL[product.pregnancyLatePolicy] ?? product.pregnancyLatePolicy} />
                <Row k="গর্ভাবস্থা (অজানা মাসে)" v={REPRO_LABEL[product.pregnancyPolicy] ?? product.pregnancyPolicy} />
                <Row k="দুগ্ধকাল" v={REPRO_LABEL[product.lactationPolicy] ?? product.lactationPolicy} />
                <Row k="লেবেলের নোট" v={product.reproNoteBn} />
                {product.reproSuggestion && product.reproSuggestion.hintsBn.length > 0 ? <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">সিস্টেমের প্রস্তাব (উৎসের বাক্য থেকে, যাচাই নয়): {product.reproSuggestion.hintsBn.join(" • ")}</p> : null}
                <Row k="নিবন্ধন" v={`${product.registrationNumber ?? "—"} • মেয়াদ: ${dateOnly(product.registrationExpiry) || "—"} • লেবেল সংস্করণ: ${product.labelVersion ?? "—"}`} />
                {product.sourceNote ? <p className="whitespace-pre-line rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">উৎসের নোট (ফর্মুলারি, এই ব্র্যান্ডের লেবেল নয়): {product.sourceNote}</p> : null}
                <Link className="text-sm text-[#ff6c2f] underline" href={`/admin/deworming/products/${product.id}`}>প্রোডাক্ট পেজে সম্পাদনা করুন</Link>
              </Card>
            </>
          ) : version && rule ? (
            <Card title="যে রুল যাচাই হচ্ছে">
              <ul className="list-disc space-y-1 pl-5 text-sm">{summary(version, gname, speciesOf).map((l, i) => <li key={i}>{l}</li>)}</ul>
              {version.instructionsBn ? <Row k="মালিকের নির্দেশনা" v={version.instructionsBn} /> : null}
              {version.sourceNote ? <Row k="সূত্র" v={version.sourceNote} /> : null}
            </Card>
          ) : <AdminLoadingState />}

          <Card title="অডিট ইতিহাস">
            {ev.data.events.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">এখনো কোনো ধাপ নেই।</p> : (
              <ol className="space-y-3 text-sm">
                {ev.data.events.map((e) => (
                  <li key={e.id} className="border-l-2 border-[var(--pd-admin-border)] pl-3">
                    <div><strong>{ACTION_BN[e.action] ?? e.action}</strong> • {ROLE_BN[e.actorRole] ?? e.actorRole} • {e.actorEmail ?? "—"}</div>
                    <div className="text-xs text-[var(--pd-admin-muted)]">{new Date(e.createdAt).toLocaleString("bn-BD")}</div>
                    {e.note ? <div className="mt-1 text-xs">নোট: {e.note}</div> : null}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-4 lg:self-start">
          <Card title="ধাপ">
            <ol className="space-y-2">
              {STEPS.map((s, i) => (
                <li key={s.stage} className={`flex items-center gap-2 text-sm ${i < stepIdx || st.stage === "VERIFIED" ? "text-green-700" : i === stepIdx ? "font-semibold text-[#ff6c2f]" : "text-[var(--pd-admin-muted)]"}`}>
                  {i < stepIdx || st.stage === "VERIFIED" ? <CheckCircle2 className="size-4" aria-hidden /> : <Circle className="size-4" aria-hidden />}{s.label}
                </li>
              ))}
            </ol>
            <p className="text-xs text-[var(--pd-admin-muted)]">জমা: {st.submittedByEmail ?? "—"} • ডাক্তার রিভিউ: {st.vetReviewedByEmail ?? "—"}</p>
            {st.changedSinceVetReview ? <p className="rounded-lg bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-200">রিভিউয়ের পর তথ্য বদলেছে — আবার রিভিউ লাগবে।</p> : null}
          </Card>

          <Card title="আপনার করণীয়">
            {st.stage === "DRAFT" ? (
              <>
                <p className="text-sm">সব তথ্য ও লেবেলের ছবি ঠিক থাকলে রিভিউয়ে জমা দিন। জমার পর আপনি (জমাদাতা) নিজে ডাক্তারের রিভিউ করতে পারবেন না।</p>
                <AdminActionButton disabled={busy} onClick={() => act({ action: "SUBMIT" }, "রিভিউয়ে জমা হয়েছে")}>রিভিউয়ে জমা দিন</AdminActionButton>
              </>
            ) : null}

            {st.stage === "PENDING_VET" ? (
              roles.isVetReviewer ? (
                <>
                  <p className="text-sm">লেবেলের ছবির সাথে মিলিয়ে প্রতিটি ঘর টিক দিন। একটিও বাকি থাকলে সই করা যাবে না।</p>
                  <ul className="space-y-2">{list.map((i) => <li key={i.key}><label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={checks[i.key] === true} onChange={(e) => setChecks({ ...checks, [i.key]: e.target.checked })} />{i.labelBn}</label></li>)}</ul>
                  <textarea className={inputCls} rows={2} placeholder="নোট (ফেরত দিলে কারণ আবশ্যক)" value={note} onChange={(e) => setNote(e.target.value)} />
                  <div className="flex flex-wrap gap-2">
                    <AdminActionButton disabled={busy || !allTicked} onClick={() => act({ action: "VET_PASS", checklist: checks, note: note.trim() || null }, "রিভিউ সই হয়েছে")}>সঠিক — সই করুন</AdminActionButton>
                    <AdminActionButton variant="secondary" disabled={busy || !noteOk} onClick={() => act({ action: "VET_REJECT", note: note.trim() }, "ফেরত পাঠানো হয়েছে")}>ফেরত পাঠান</AdminActionButton>
                  </div>
                </>
              ) : <p className="text-sm text-[var(--pd-admin-muted)]">এখন একজন যাচাইকারী ডাক্তারের রিভিউয়ের অপেক্ষা। আপনি যাচাইকারী হিসেবে নির্ধারিত নন।</p>
            ) : null}

            {st.stage === "PENDING_FINAL" ? (
              <>
                {lastPass ? <p className="text-xs text-[var(--pd-admin-muted)]">ডাক্তার {lastPass.actorEmail ?? ""} সব চেকলিস্ট সই করেছেন।</p> : null}
                {roles.isFinalApprover ? (
                  <>
                    <textarea className={inputCls} rows={2} placeholder="নোট (ফেরত দিলে কারণ আবশ্যক)" value={note} onChange={(e) => setNote(e.target.value)} />
                    <div className="flex flex-wrap gap-2">
                      <AdminActionButton disabled={busy || st.changedSinceVetReview} onClick={() => act({ action: "FINAL_APPROVE", note: note.trim() || null }, "চূড়ান্ত অনুমোদন হয়েছে")}>চূড়ান্ত অনুমোদন</AdminActionButton>
                      <AdminActionButton variant="secondary" disabled={busy || !noteOk} onClick={() => act({ action: "FINAL_REJECT", note: note.trim() }, "ফেরত পাঠানো হয়েছে")}>ফেরত পাঠান</AdminActionButton>
                    </div>
                  </>
                ) : <p className="text-sm text-[var(--pd-admin-muted)]">চূড়ান্ত অনুমোদকের অপেক্ষা। আপনি চূড়ান্ত অনুমোদক নন।</p>}
              </>
            ) : null}

            {entityType === "RULE_VERSION" && st.status === "APPROVED" ? (
              roles.isFinalApprover ? (
                <>
                  <p className="text-sm">চালু করলে এই ভার্সন থেকে কৃমিনাশক সুপারিশ তৈরি হবে এবং আগের সক্রিয় ভার্সন প্রতিস্থাপিত হবে।</p>
                  <label className="block text-sm">কার্যকর শুরুর তারিখ<input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
                  <AdminActionButton disabled={busy || !from} onClick={() => act({ action: "ACTIVATE", effectiveFromKey: from }, "রুল চালু হয়েছে")}>রুল চালু করুন</AdminActionButton>
                </>
              ) : <p className="text-sm text-[var(--pd-admin-muted)]">চালু করার অধিকার চূড়ান্ত অনুমোদকের।</p>
            ) : null}

            {(st.stage === "VERIFIED" || st.status === "ACTIVE" || st.status === "APPROVED") && (roles.isVetReviewer || roles.isFinalApprover) ? (
              <div className="space-y-2 border-t border-[var(--pd-admin-border)] pt-3">
                <p className="text-xs text-[var(--pd-admin-muted)]">প্রত্যাহার করলে এটি থেকে আর সুপারিশ/প্রোডাক্ট দেখানো হবে না।</p>
                <textarea className={inputCls} rows={2} placeholder="প্রত্যাহারের কারণ (আবশ্যক)" value={note} onChange={(e) => setNote(e.target.value)} />
                <button type="button" className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-700 disabled:opacity-50" disabled={busy || !noteOk} onClick={() => act({ action: "WITHDRAW", note: note.trim() }, "প্রত্যাহার হয়েছে")}>প্রত্যাহার করুন</button>
              </div>
            ) : null}

            {st.stage === "WITHDRAWN" ? <p className="text-sm text-[var(--pd-admin-muted)]">এটি প্রত্যাহার করা হয়েছে। নতুন করে শুরু করতে সম্পাদনা করে আবার জমা দিন।</p> : null}
          </Card>
        </aside>
      </div>
      {zoom ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-label="ছবি" onClick={() => setZoom(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/admin/uploads/${zoom}`} alt="লেবেলের ছবি" className="max-h-full max-w-full rounded-lg" />
        </div>
      ) : null}
    </div>
  );
}

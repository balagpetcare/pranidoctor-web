"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { technicianDate, useAdminList } from "@/components/admin/ai-technicians/technician-ui";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminToast } from "@/lib/admin/toast";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { PageModal } from "../partner-packages/PageModal";

import { BATCH_STATUS, downloadPaymentFile, METHOD_NAMES, parseResultsCsv, PAYOUT_STATUS, PAYOUTS_URL, useAct, type BatchDetail, type BatchRow, type HoldRow } from "./shared";

export function BatchesTab() {
  const { lang, pick, n } = useAdminI18n();
  const batches = useAdminList<{ batches: BatchRow[] }>(`${PAYOUTS_URL}/batches`);
  const holds = useAdminList<{ holds: HoldRow[] }>(`${PAYOUTS_URL}/holds`);
  const [openId, setOpenId] = useState<string | null>(null);
  const { busy, act } = useAct();

  async function buildDraft() {
    const done = await act<{ periodKey: string; readyCount: number }>(`${PAYOUTS_URL}/batches`, "POST", {}, pick("খসড়া ব্যাচ তৈরি হয়েছে।", "Draft batch built."));
    if (done) await batches.reload();
  }

  const latest = batches.data?.batches[0];
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard title={pick("পরের পেআউট", "Next payout")} value={latest ? technicianDate(latest.scheduledFor, lang, false) : "—"} description={pick("প্রতি মাসের প্রথম মঙ্গলবার", "First Tuesday of each month")} />
        <AdminStatCard title={pick("সর্বশেষ ব্যাচের টাকা", "Latest batch total")} value={latest ? `৳ ${n(latest.totalBdt)}` : "—"} description={latest ? pick(`${n(latest.partnerCount)} জন পার্টনার`, `${n(latest.partnerCount)} partners`) : ""} tone="green" />
        <AdminStatCard title={pick("আটকে আছে", "On hold")} value={n(latest?.held ?? 0)} description={pick("সর্বশেষ ব্যাচে", "In the latest batch")} tone="yellow" />
        <AdminStatCard title={pick("অ্যাকাউন্ট নেই", "No account")} value={n(latest?.noAccount ?? 0)} description={pick("টাকা জমা থাকবে", "Money stays saved")} tone="red" />
      </div>

      <AdminCard flush>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pd-admin-border)] px-6 py-4">
          <p className="text-sm text-[var(--pd-admin-muted)]">
            {pick("পেআউটের আগের দিন সিস্টেম নিজে খসড়া বানায়। এখান থেকেও বানানো বা নতুন করে বানানো যায়।", "The system drafts the batch the day before. You can also build or rebuild it here.")}
          </p>
          <AdminActionButton variant="secondary" disabled={busy} onClick={() => void buildDraft()}>{pick("খসড়া ব্যাচ বানান", "Build draft batch")}</AdminActionButton>
        </div>
        {batches.error ? (
          <div className="p-6"><AdminErrorState message={adminErrorText(batches.error, lang, pick("তালিকা লোড করা যায়নি।", "Could not load the list."))} onRetry={() => void batches.reload()} /></div>
        ) : !batches.data ? (
          <AdminLoadingState message={pick("তালিকা লোড হচ্ছে…", "Loading…")} />
        ) : batches.data.batches.length === 0 ? (
          <AdminEmptyState className="shadow-none" title={pick("এখনো কোনো ব্যাচ নেই", "No batches yet")} />
        ) : (
          <AdminTable
            className="rounded-none shadow-none"
            caption={pick("পেআউট ব্যাচ", "Payout batches")}
            headers={[pick("মাস", "Month"), pick("পাঠানোর দিন", "Pay date"), pick("পার্টনার", "Partners"), pick("মোট টাকা", "Total"), pick("অবস্থা", "Status"), pick("কাজ", "Actions")]}
            rows={batches.data.batches.map((b) => [
              <span key="m" className="font-medium">{b.periodKey}</span>,
              technicianDate(b.scheduledFor, lang, false),
              n(b.partnerCount),
              <span key="t" className="whitespace-nowrap font-semibold tabular-nums">৳ {n(b.totalBdt)}</span>,
              <span key="s" className="flex flex-col items-start gap-1">
                <AdminBadge variant={BATCH_STATUS[b.status]?.variant ?? "neutral"}>{pick(...(BATCH_STATUS[b.status]?.words ?? [b.status, b.status]))}</AdminBadge>
                {b.failed > 0 ? <span className="text-xs text-red-600 dark:text-red-400">{pick(`${n(b.failed)}টি ব্যর্থ`, `${n(b.failed)} failed`)}</span> : null}
              </span>,
              <AdminActionButton key="o" variant="secondary" onClick={() => setOpenId(b.id)}>{pick("খুলুন", "Open")}</AdminActionButton>,
            ])}
          />
        )}
      </AdminCard>

      {holds.data && holds.data.holds.length > 0 ? (
        <AdminCard flush>
          <div className="border-b border-[var(--pd-admin-border)] px-6 py-4 text-sm font-semibold">{pick("চালু হোল্ড", "Active holds")}</div>
          <AdminTable
            className="rounded-none shadow-none"
            caption={pick("হোল্ড", "Holds")}
            headers={[pick("কিসের উপর", "On"), pick("কারণ", "Reason"), pick("কাজ", "Actions")]}
            rows={holds.data.holds.map((h) => [
              h.userId ? pick("পুরো পার্টনার", "Whole partner") : pick("একটি পেমেন্ট", "One payment"),
              h.reason,
              <AdminActionButton key="r" variant="secondary" disabled={busy} onClick={() => void act(`${PAYOUTS_URL}/holds/${h.id}/release`, "POST", {}, pick("হোল্ড ছাড়া হয়েছে।", "Hold released.")).then(() => holds.reload())}>{pick("ছাড়ুন", "Release")}</AdminActionButton>,
            ])}
          />
        </AdminCard>
      ) : null}

      {openId ? <BatchModal id={openId} onClose={() => setOpenId(null)} onChanged={async () => { await batches.reload(); await holds.reload(); }} /> : null}
    </div>
  );
}

function BatchModal({ id, onClose, onChanged }: Readonly<{ id: string; onClose: () => void; onChanged: () => Promise<void> }>) {
  const { lang, pick, n } = useAdminI18n();
  const detail = useAdminList<BatchDetail>(`${PAYOUTS_URL}/batches/${id}`);
  const { busy, act } = useAct();
  const file = useRef<HTMLInputElement>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [holdFor, setHoldFor] = useState<{ userId: string; name: string } | null>(null);
  const [holdReason, setHoldReason] = useState("");

  const d = detail.data;
  async function refresh() {
    await detail.reload();
    await onChanged();
  }
  async function download() {
    try {
      if (await downloadPaymentFile(`${PAYOUTS_URL}/batches/${id}/export`)) await refresh();
    } catch (e) {
      adminToast.error(adminErrorText(e, lang, pick("ফাইল নামানো যায়নি।", "Could not download the file.")));
    }
  }
  async function upload(f: File) {
    const rows = parseResultsCsv(await f.text());
    if (rows.length === 0) {
      adminToast.error(pick("ফাইলে বৈধ সারি পাইনি। কলাম: রেফারেন্স, PAID বা FAILED, ট্রানজেকশন নম্বর, কারণ।", "No valid rows. Columns: reference, PAID or FAILED, transaction id, reason."));
      return;
    }
    const r = await act<{ paid: number; failed: number; skipped: number; unknown: string[] }>(`${PAYOUTS_URL}/batches/${id}/results`, "POST", { rows }, pick("ফল জমা হয়েছে।", "Results saved."));
    if (r) {
      if (r.unknown.length > 0) adminToast.error(pick(`${n(r.unknown.length)}টি রেফারেন্স চেনা যায়নি।`, `${n(r.unknown.length)} references were not recognised.`));
      await refresh();
    }
  }

  const status = d?.status;
  return (
    <PageModal
      size="xl"
      title={d ? pick(`${d.periodKey} মাসের পেআউট`, `Payout for ${d.periodKey}`) : pick("ব্যাচ", "Batch")}
      description={d ? `৳ ${n(d.totalBdt)} · ${pick(`${n(d.partnerCount)} জন`, `${n(d.partnerCount)} partners`)}` : undefined}
      onClose={onClose}
      footer={
        d ? (
          <div className="flex flex-wrap gap-2">
            {status === "DRAFT" ? <AdminActionButton variant="success" disabled={busy} onClick={() => void act(`${PAYOUTS_URL}/batches/${id}/approve`, "POST", {}, pick("ব্যাচ অনুমোদিত হয়েছে।", "Batch approved.")).then(refresh)}>{pick(`৳ ${n(d.totalBdt)} অনুমোদন করুন`, `Approve ৳ ${n(d.totalBdt)}`)}</AdminActionButton> : null}
            {status === "DRAFT" ? <AdminActionButton variant="secondary" disabled={busy} onClick={() => void act(`${PAYOUTS_URL}/batches`, "POST", { periodKey: d.periodKey }, pick("ব্যাচ নতুন করে বানানো হয়েছে।", "Batch rebuilt.")).then(refresh)}>{pick("আবার বানান", "Rebuild")}</AdminActionButton> : null}
            {status === "APPROVED" || status === "EXPORTED" ? <AdminActionButton variant="primary" disabled={busy} onClick={() => void download()}><Download className="h-4 w-4" aria-hidden />{pick("পেমেন্ট ফাইল নামান", "Download payment file")}</AdminActionButton> : null}
            {status === "EXPORTED" ? (
              <>
                <input ref={file} type="file" accept=".csv,text/csv" hidden aria-label={pick("ফলের ফাইল", "Results file")} onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
                <AdminActionButton variant="secondary" disabled={busy} onClick={() => file.current?.click()}><Upload className="h-4 w-4" aria-hidden />{pick("ফল আপলোড করুন", "Upload results")}</AdminActionButton>
              </>
            ) : null}
          </div>
        ) : null
      }
    >
      {detail.error ? (
        <AdminErrorState message={adminErrorText(detail.error, lang, pick("ব্যাচ লোড করা যায়নি।", "Could not load the batch."))} onRetry={() => void detail.reload()} />
      ) : !d ? (
        <AdminLoadingState message={pick("লোড হচ্ছে…", "Loading…")} />
      ) : (
        <div className="space-y-4">
          <AdminBadge variant={BATCH_STATUS[d.status]?.variant ?? "neutral"}>{pick(...(BATCH_STATUS[d.status]?.words ?? [d.status, d.status]))}</AdminBadge>
          <p className="text-xs text-[var(--pd-admin-muted)]">
            {pick("যিনি ব্যাচ বানিয়েছেন তিনি অনুমোদন করতে পারবেন না। ফাইলে পুরো নম্বর থাকে, তাই নামানো প্রতিবার নথিভুক্ত হয়।", "The person who prepared the batch cannot approve it. The file holds full numbers, so every download is logged.")}
          </p>
          <AdminTable
            caption={pick("পেআউট তালিকা", "Payouts")}
            headers={[pick("পার্টনার", "Partner"), pick("অ্যাকাউন্ট", "Account"), pick("মোট ও ফি", "Gross and fees"), pick("পাবেন", "Net"), pick("অবস্থা", "Status"), ""]}
            rows={d.payouts.map((p) => [
              <span key="p" className="block min-w-[9rem]"><span className="font-medium">{p.partnerName}</span><span className="block text-xs text-[var(--pd-admin-muted)]">{p.reference}</span></span>,
              p.method ? `${pick(...(METHOD_NAMES[p.method] ?? [p.method, p.method]))} ••${p.last4 ?? ""}` : "—",
              <span key="g" className="block whitespace-nowrap tabular-nums">৳ {n(p.grossBdt)}<span className="block text-xs text-[var(--pd-admin-muted)]">−৳ {n(p.feesBdt)}</span></span>,
              <span key="n" className="whitespace-nowrap font-semibold tabular-nums">৳ {n(p.amountBdt)}</span>,
              <span key="s" className="flex flex-col items-start gap-1">
                <AdminBadge variant={PAYOUT_STATUS[p.status]?.variant ?? "neutral"}>{pick(...(PAYOUT_STATUS[p.status]?.words ?? [p.status, p.status]))}</AdminBadge>
                {p.holdReason || p.failureReason ? <span className="text-xs text-[var(--pd-admin-muted)]">{p.holdReason ?? p.failureReason}</span> : null}
              </span>,
              d.status === "DRAFT" && p.status !== "PAID" ? <AdminActionButton key="h" variant="ghost" onClick={() => setHoldFor({ userId: p.userId, name: p.partnerName })}>{pick("আটকান", "Hold")}</AdminActionButton> : <span key="h" />,
            ])}
          />
          {d.status === "DRAFT" || d.status === "APPROVED" ? (
            <div className="flex flex-wrap items-end gap-2 border-t border-[var(--pd-admin-border)] pt-4">
              <label className="min-w-[14rem] flex-1">
                <span className={adminLabelClass("mb-1.5")}>{pick("ব্যাচ বাতিলের কারণ", "Reason to cancel the batch")}</span>
                <input className={adminInputClass()} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} maxLength={200} />
              </label>
              <AdminActionButton variant="danger" disabled={busy || cancelReason.trim().length < 3} onClick={() => void act(`${PAYOUTS_URL}/batches/${id}/cancel`, "POST", { reason: cancelReason }, pick("ব্যাচ বাতিল হয়েছে।", "Batch cancelled.")).then(async (r) => { if (r) { await onChanged(); onClose(); } })}>{pick("ব্যাচ বাতিল", "Cancel batch")}</AdminActionButton>
            </div>
          ) : null}
        </div>
      )}
      {holdFor ? (
        <PageModal
          title={pick(`${holdFor.name}-এর পেআউট আটকান`, `Hold payouts for ${holdFor.name}`)}
          description={pick("ছাড়া না হওয়া পর্যন্ত এই পার্টনারের কোনো টাকা যাবে না। এরপর ব্যাচ আবার বানান।", "Nothing goes to this partner until released. Rebuild the batch afterwards.")}
          onClose={() => setHoldFor(null)}
          footer={<AdminActionButton variant="danger" disabled={busy || holdReason.trim().length < 3} onClick={() => void act(`${PAYOUTS_URL}/holds`, "POST", { userId: holdFor.userId, reason: holdReason }, pick("পার্টনার আটকানো হয়েছে।", "Partner held.")).then(async (r) => { if (r) { setHoldFor(null); setHoldReason(""); await refresh(); } })}>{pick("আটকান", "Hold")}</AdminActionButton>}
        >
          <label>
            <span className={adminLabelClass("mb-1.5")}>{pick("কারণ", "Reason")}</span>
            <input className={adminInputClass()} value={holdReason} maxLength={200} onChange={(e) => setHoldReason(e.target.value)} />
          </label>
        </PageModal>
      ) : null}
    </PageModal>
  );
}

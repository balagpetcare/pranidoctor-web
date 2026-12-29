"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { technicianDate, TechnicianTabs, useAdminList } from "@/components/admin/ai-technicians/technician-ui";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { PageModal } from "../partner-packages/PageModal";

import { ACCOUNT_STATUS, METHOD_NAMES, PAYOUTS_URL, useAct, type AccountRow } from "./shared";

type Filter = "PENDING" | "APPROVED" | "REJECTED";

export function AccountsTab() {
  const { lang, pick } = useAdminI18n();
  const [filter, setFilter] = useState<Filter>("PENDING");
  const [rejecting, setRejecting] = useState<AccountRow | null>(null);
  const [note, setNote] = useState("");
  const list = useAdminList<{ accounts: AccountRow[] }>(`${PAYOUTS_URL}/accounts?status=${filter}`);
  const { busy, act } = useAct();

  async function review(a: AccountRow, decision: "APPROVE" | "REJECT") {
    const done = await act(`${PAYOUTS_URL}/accounts/${a.id}/review`, "POST", { decision, note: decision === "REJECT" ? note : null },
      decision === "APPROVE" ? pick("অ্যাকাউন্ট অনুমোদিত হয়েছে।", "Account approved.") : pick("অ্যাকাউন্ট ফেরত দেওয়া হয়েছে।", "Account sent back."));
    if (done) {
      setRejecting(null);
      setNote("");
      await list.reload();
    }
  }

  return (
    <AdminCard flush>
      <div className="space-y-3 border-b border-[var(--pd-admin-border)] px-6 py-4">
        <TechnicianTabs
          label={pick("অবস্থা অনুযায়ী দেখুন", "Filter by status")}
          value={filter}
          onChange={setFilter}
          tabs={[
            { key: "PENDING", label: pick("যাচাই বাকি", "To review") },
            { key: "APPROVED", label: pick("অনুমোদিত", "Approved") },
            { key: "REJECTED", label: pick("ফেরত", "Rejected") },
          ]}
        />
        <p className="text-xs text-[var(--pd-admin-muted)]">
          {pick(
            "অ্যাকাউন্টের নাম পার্টনারের এনআইডির নামের সাথে মেলে কি না দেখে অনুমোদন দিন। অনুমোদনের পর নিরাপত্তার জন্য কিছুক্ষণ সেখানে টাকা যায় না। পুরো নম্বর এখানে দেখা যায় না।",
            "Approve only when the account name matches the partner's ID. After approval, money waits a few hours before it can go there. The full number is never shown here.",
          )}
        </p>
      </div>
      {list.error ? (
        <div className="p-6"><AdminErrorState message={adminErrorText(list.error, lang, pick("তালিকা লোড করা যায়নি।", "Could not load the list."))} onRetry={() => void list.reload()} /></div>
      ) : !list.data ? (
        <AdminLoadingState message={pick("তালিকা লোড হচ্ছে…", "Loading…")} />
      ) : list.data.accounts.length === 0 ? (
        <AdminEmptyState className="shadow-none" title={pick("এখানে কোনো অ্যাকাউন্ট নেই", "No accounts here")} />
      ) : (
        <AdminTable
          className="rounded-none shadow-none"
          caption={pick("পেআউট অ্যাকাউন্ট", "Payout accounts")}
          headers={[pick("পার্টনার", "Partner"), pick("অ্যাকাউন্ট", "Account"), pick("অবস্থা", "Status"), pick("কাজ", "Actions")]}
          rows={list.data.accounts.map((a) => [
            <span key="p" className="block min-w-[9rem]"><span className="font-medium">{a.partnerName}</span><span className="block text-xs text-[var(--pd-admin-muted)]">{technicianDate(a.createdAt, lang, false)}</span></span>,
            <span key="a" className="block min-w-[12rem]">
              {pick(...(METHOD_NAMES[a.method] ?? [a.method, a.method]))} {a.masked}
              {a.bankName ? <span className="block text-xs text-[var(--pd-admin-muted)]">{a.bankName}</span> : null}
              <span className="block text-xs text-[var(--pd-admin-muted)]">{pick("নাম: ", "Name: ")}{a.holderName}</span>
              {a.sameNumberOnOthers > 0 ? <span className="block text-xs text-red-600 dark:text-red-400">{pick(`একই নম্বর আরও ${a.sameNumberOnOthers} জনের কাছে আছে`, `Same number on ${a.sameNumberOnOthers} other partner(s)`)}</span> : null}
            </span>,
            <span key="s" className="flex flex-col items-start gap-1">
              <AdminBadge variant={ACCOUNT_STATUS[a.status]?.variant ?? "neutral"}>{pick(...(ACCOUNT_STATUS[a.status]?.words ?? [a.status, a.status]))}</AdminBadge>
              {a.reviewNote ? <span className="text-xs text-[var(--pd-admin-muted)]">{a.reviewNote}</span> : null}
            </span>,
            a.status === "PENDING" ? (
              <span key="x" className="flex gap-2">
                <AdminActionButton variant="success" disabled={busy} onClick={() => void review(a, "APPROVE")}>{pick("অনুমোদন", "Approve")}</AdminActionButton>
                <AdminActionButton variant="secondary" disabled={busy} onClick={() => setRejecting(a)}>{pick("ফেরত", "Reject")}</AdminActionButton>
              </span>
            ) : <span key="x">—</span>,
          ])}
        />
      )}
      {rejecting ? (
        <PageModal
          title={pick("কারণসহ ফেরত দিন", "Send back with a reason")}
          description={pick("পার্টনার এই কারণ অ্যাপে দেখতে পাবেন।", "The partner sees this reason in the app.")}
          onClose={() => setRejecting(null)}
          footer={<AdminActionButton variant="danger" disabled={busy || note.trim().length < 3} onClick={() => void review(rejecting, "REJECT")}>{pick("ফেরত দিন", "Send back")}</AdminActionButton>}
        >
          <label>
            <span className={adminLabelClass("mb-1.5")}>{pick("কারণ", "Reason")}</span>
            <input className={adminInputClass()} value={note} maxLength={400} onChange={(e) => setNote(e.target.value)} />
          </label>
        </PageModal>
      ) : null}
    </AdminCard>
  );
}

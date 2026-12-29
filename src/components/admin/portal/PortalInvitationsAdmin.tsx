"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { adminConfirm, adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { adminGet, adminPost, fmt } from "./api";
import { orgRoleLabel, orgTypeLabel } from "./portal-labels";

type Row = {
  id: string;
  email: string;
  orgRole: string;
  preset: string | null;
  expiresAt: string;
  createdAt: string;
  sendCount: number;
  lastSentAt: string | null;
  expired: boolean;
  organization: { id: string; nameBn: string; nameEn: string; type: string };
};

/**
 * Every invitation that has been sent and not yet accepted, across all organisation types.
 *
 * Both actions here change what a third party can do with a link that is already in their inbox, so both insist on a
 * reason and both land in the admin audit trail. Resend mints a new token **and withdraws the old one in the same
 * write** — a resend that leaves the first link working is how two people end up able to accept one seat.
 */
export function PortalInvitationsAdmin() {
  const { lang, pick, n } = useAdminI18n();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await adminGet<{ items: Row[] }>("portal-invitations");
      setRows(r.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("আমন্ত্রণ তালিকা লোড করা যায়নি।", "Could not load invitations."));
    }
  }, [pick]);

  useEffect(() => {
    void load();
  }, [load]);

  const resend = async (row: Row) => {
    const reason = await adminPrompt({
      message: pick(
        `${row.email} কে আবার আমন্ত্রণ পাঠানো হবে; আগের লিংকটি বাতিল হবে।`,
        `${row.email} will be invited again; the previous link is cancelled.`,
      ),
      label: pick("কারণ", "Reason"),
      required: true,
    });
    if (!reason) return;
    setError(null);
    setNote(null);
    try {
      await adminPost(`portal-invitations/${row.id}/resend`, { reason });
      setNote(pick("আমন্ত্রণ আবার পাঠানো হয়েছে।", "Invitation resent."));
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("পাঠানো যায়নি।", "Could not send it."));
    }
  };

  const withdraw = async (row: Row) => {
    if (
      !(await adminConfirm({
        message: pick(`${row.email} এর আমন্ত্রণ প্রত্যাহার করবেন?`, `Withdraw the invitation for ${row.email}?`),
        danger: true,
      }))
    )
      return;
    const reason = await adminPrompt({
      message: pick("প্রত্যাহারের কারণ", "Reason for withdrawing"),
      label: pick("কারণ", "Reason"),
      required: true,
    });
    if (!reason) return;
    setError(null);
    setNote(null);
    try {
      await adminPost(`portal-invitations/${row.id}/cancel`, { reason });
      setNote(pick("আমন্ত্রণ প্রত্যাহার করা হয়েছে।", "Invitation withdrawn."));
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("প্রত্যাহার করা যায়নি।", "Could not withdraw it."));
    }
  };

  const header = (
    <AdminPageHeader
      title={pick("অপেক্ষমাণ আমন্ত্রণ", "Pending invitations")}
      description={pick(
        "সব ধরনের প্রতিষ্ঠানের যেসব আমন্ত্রণ এখনো গ্রহণ করা হয়নি। আবার পাঠালে আগের লিংক বাতিল হয়; প্রত্যাহার করলে ইমেইলের লিংকটি আর কাজ করে না।",
        "Invitations across every organisation type that have not been accepted yet. Resending cancels the previous link; withdrawing stops the emailed link from working.",
      )}
    />
  );

  if (!rows) {
    return (
      <div className="space-y-5">
        {header}
        {error ? (
          <AdminErrorState message={error} onRetry={() => void load()} />
        ) : (
          <p className="text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {header}
      <AdminToastNotice message={error} kind="error" />
      <AdminToastNotice message={note} kind="success" />

      {rows.length === 0 ? (
        <AdminEmptyState
          title={pick("কোনো অপেক্ষমাণ আমন্ত্রণ নেই", "No pending invitations")}
          description={pick(
            "প্রতিষ্ঠানের পাতায় গিয়ে নতুন আমন্ত্রণ পাঠানো যায়।",
            "Send a new invitation from an organisation's page.",
          )}
        />
      ) : (
        <AdminCard
          title={pick("আমন্ত্রণ তালিকা", "Invitation list")}
          subtitle={pick(`${n(rows.length)} টি অপেক্ষমাণ`, `${n(rows.length)} pending`)}
          action={
            <AdminActionButton variant="secondary" onClick={() => void load()}>
              {pick("রিফ্রেশ", "Refresh")}
            </AdminActionButton>
          }
          flush
        >
          <AdminTable
            caption={pick("অপেক্ষমাণ আমন্ত্রণ", "Pending invitations")}
            headers={[
              pick("ইমেইল", "Email"),
              pick("প্রতিষ্ঠান", "Organisation"),
              pick("ভূমিকা / প্রিসেট", "Role / preset"),
              pick("মেয়াদ", "Expires"),
              pick("পাঠানো হয়েছে", "Sent"),
              pick("কাজ", "Actions"),
            ]}
            rows={rows.map((row) => [
              <span key="email" className="font-medium">
                {row.email}
              </span>,
              <span key="org">
                {lang === "bn" ? row.organization.nameBn : row.organization.nameEn}
                <span className="block text-xs text-[var(--pd-admin-muted)]">
                  {orgTypeLabel(row.organization.type, lang)}
                </span>
              </span>,
              row.preset ?? orgRoleLabel(row.orgRole, lang),
              <span key="expiry" className="whitespace-nowrap">
                {fmt(row.expiresAt, lang)}{" "}
                <AdminBadge variant={row.expired ? "danger" : "warning"}>
                  {row.expired ? pick("মেয়াদোত্তীর্ণ", "Expired") : pick("বাকি আছে", "Still valid")}
                </AdminBadge>
              </span>,
              <span key="sent" className="text-xs">
                {pick(`${n(row.sendCount)} বার`, `${n(row.sendCount)} times`)}
                {row.lastSentAt
                  ? pick(` · শেষ ${fmt(row.lastSentAt, lang)}`, ` · last ${fmt(row.lastSentAt, lang)}`)
                  : ""}
              </span>,
              <div key="actions" className="flex flex-wrap gap-3 text-xs">
                <button type="button" className="text-[#e65b21] underline" onClick={() => void resend(row)}>
                  {pick("আবার পাঠান", "Resend")}
                </button>
                <button type="button" className="text-[#dc2626] underline" onClick={() => void withdraw(row)}>
                  {pick("প্রত্যাহার", "Withdraw")}
                </button>
              </div>,
            ])}
          />
        </AdminCard>
      )}
    </div>
  );
}

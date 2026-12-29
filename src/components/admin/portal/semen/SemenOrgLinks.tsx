"use client";

import { Unlink } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { AdminActionModal, AdminField, adminFieldInput } from "@/components/admin-ui/AdminActionModal";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminIconButton } from "@/components/admin-ui/AdminRowActions";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { fmt, num, semenAdminApi, type LinkRow } from "./api";
import { semenLinkStatusLabel, semenLinkStatusVariant } from "../portal-labels";

const STATUSES = ["INVITED", "ACTIVE", "ENDED"] as const;

/**
 * Technician links for one company. Force-ending is the admin override: it ends the link everywhere at once, and
 * the straws the technician still holds stay with them until they are used or returned.
 *
 * The override is a dialog, because it is the one destructive action on the tab and it needs a written reason. The
 * dialog also spells out what force-ending does *not* do — the technician's stock stays where it is — which is the
 * sentence an operator needs before clicking, not after.
 */
export function SemenOrgLinks({ organizationId }: Readonly<{ organizationId: string }>) {
  const { lang, pick } = useAdminI18n();
  const [rows, setRows] = useState<LinkRow[] | null>(null);
  const [status, setStatus] = useState("");
  const [ending, setEnding] = useState<LinkRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const load = useCallback(async () => {
    // `nonce` is read so a manual refresh after a force-end re-runs the fetch.
    void nonce;
    try {
      setRows((await semenAdminApi.links(organizationId, status || undefined)).items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("লিংক লোড করা যায়নি", "Could not load the links."));
    }
  }, [organizationId, status, nonce, pick]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <AdminToastNotice message={error} kind="error" />
      <AdminToastNotice message={message} kind="success" />

      <AdminCard
        title={pick("টেকনিশিয়ান লিংক", "Technician links")}
        subtitle={pick(
          "কোম্পানি ও টেকনিশিয়ানের সম্পর্ক। সক্রিয় লিংক ছাড়া কোম্পানি ওই টেকনিশিয়ানের কোনো তথ্য দেখে না।",
          "The link between a company and a technician. Without an active link the company sees none of that technician's data.",
        )}
        action={
          <select
            className="rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-2 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label={pick("অবস্থা", "Status")}
          >
            <option value="">{pick("সব", "All")}</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {semenLinkStatusLabel(value, lang)}
              </option>
            ))}
          </select>
        }
        flush
      >
        {rows === null ? (
          <p className="p-4 text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={pick("কোনো লিংক নেই", "No links")}
              description={pick(
                "কোম্পানি টেকনিশিয়ানকে আমন্ত্রণ পাঠালে এখানে দেখা যাবে।",
                "A link appears here once the company invites a technician.",
              )}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("টেকনিশিয়ান লিংকের তালিকা", "Technician link list")}
            headers={[
              pick("টেকনিশিয়ান", "Technician"),
              pick("এলাকা", "Area"),
              pick("কোড", "Code"),
              pick("অবস্থা", "Status"),
              pick("ইস্যু", "Issues"),
              pick("আমন্ত্রণ", "Invited"),
              pick("শেষ", "Ended"),
              pick("কাজ", "Actions"),
            ]}
            rows={rows.map((row) => [
              <span key="technician">
                {row.technicianName ?? "—"}
                <span className="block text-xs text-[var(--pd-admin-muted)]">{row.technicianStatus}</span>
              </span>,
              [row.upazila, row.district].filter(Boolean).join(", ") || "—",
              row.internalCode ?? "—",
              <AdminBadge key="status" variant={semenLinkStatusVariant(row.status)}>
                {semenLinkStatusLabel(row.status, lang)}
              </AdminBadge>,
              num(row.issueCount, lang),
              <span key="invited" className="whitespace-nowrap text-xs">
                {fmt(row.invitedAt, lang)}
              </span>,
              <span key="ended" className="text-xs">
                {row.endedAt ? fmt(row.endedAt, lang) : "—"}
                {row.endReason ? <span className="block text-[var(--pd-admin-muted)]">{row.endReason}</span> : null}
              </span>,
              row.status === "ENDED" ? null : (
                <AdminIconButton
                  key="end"
                  icon={Unlink}
                  label={pick("জোর করে শেষ", "Force end")}
                  tone="danger"
                  onClick={() => setEnding(row)}
                />
              ),
            ])}
          />
        )}
      </AdminCard>

      {ending ? (
        <ForceEndModal
          row={ending}
          onClose={() => setEnding(null)}
          onSubmit={async (reason) => {
            await semenAdminApi.endLink(ending.linkId, reason);
            setMessage(
              pick("লিংক বন্ধ হয়েছে এবং অডিটে লেখা হয়েছে।", "The link has ended and the audit log has the reason."),
            );
            setEnding(null);
            setNonce((v) => v + 1);
          }}
        />
      ) : null}
    </div>
  );
}

function ForceEndModal({
  row,
  onSubmit,
  onClose,
}: Readonly<{ row: LinkRow; onSubmit: (reason: string) => Promise<void>; onClose: () => void }>) {
  const { pick, n } = useAdminI18n();
  const [reason, setReason] = useState("");
  const who = row.technicianName ?? row.linkId;

  return (
    <AdminActionModal
      size="sm"
      title={pick("লিংক জোর করে শেষ করুন", "Force-end the link")}
      description={who}
      danger
      closeLabel={pick("বন্ধ করুন", "Close")}
      cancelLabel={pick("বাতিল", "Cancel")}
      submitLabel={pick("লিংক শেষ করুন", "End the link")}
      submitBusyLabel={pick("শেষ হচ্ছে…", "Ending…")}
      submitDisabled={reason.trim() === ""}
      onClose={onClose}
      onSubmit={() => onSubmit(reason.trim())}
      footerNote={
        row.issueCount > 0
          ? pick(
              `টেকনিশিয়ানের কাছে ${n(row.issueCount)} টি ইস্যু থাকতে পারে — সেগুলো ফেরত না দেওয়া পর্যন্ত তাঁর কাছেই থাকে।`,
              `The technician may still hold ${n(row.issueCount)} issues — they stay with them until used or returned.`,
            )
          : undefined
      }
    >
      <p className="text-sm text-[var(--pd-admin-app-fg)]">
        {pick(
          "লিংকটি সব জায়গায় বন্ধ হয়ে যাবে: কোম্পানি আর এই টেকনিশিয়ানের তথ্য দেখবে না এবং নতুন ইস্যু দিতে পারবে না। পুরনো তথ্য মোছে না।",
          "The link ends everywhere: the company stops seeing this technician's data and can issue nothing new. Nothing already recorded is deleted.",
        )}
      </p>
      <AdminField
        label={pick("কারণ (আবশ্যক)", "Reason (required)")}
        htmlFor="pd-force-end-reason"
        hint={pick("অডিট লগে লেখা হবে।", "Written to the audit log.")}
      >
        <textarea
          id="pd-force-end-reason"
          className={cn(adminFieldInput, "h-24 resize-y")}
          required
          autoFocus
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </AdminField>
    </AdminActionModal>
  );
}

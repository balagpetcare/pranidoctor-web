"use client";

import { PackagePlus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminActionModal, AdminField, adminFieldInput } from "@/components/admin-ui/AdminActionModal";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminIconButton } from "@/components/admin-ui/AdminRowActions";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { adminIdempotencyKey, fmt, num, semenAdminApi, type StockView } from "./api";

const MIN_REASON = 10;

/**
 * Central stock and its ledger, plus the super-admin correction.
 *
 * A correction is never silent: it posts a signed `CORRECTION` movement, the append-only trigger refuses any
 * later edit of that row, and the reason and actor stay attached to it.
 *
 * The correction is a dialog rather than a form under the table, because the same dialog is opened from a row: a row
 * button that scrolls the page to a form three cards away, then leaves the batch to be re-picked by hand, is how the
 * wrong batch gets corrected. Opening it from a row pre-selects that batch and says which one it is.
 */
export function SemenOrgStock({ organizationId }: Readonly<{ organizationId: string }>) {
  const { lang, pick } = useAdminI18n();
  const [view, setView] = useState<StockView | null>(null);
  const [page, setPage] = useState(1);
  const [batchId, setBatchId] = useState("");
  const [correcting, setCorrecting] = useState<{ batchId: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    void semenAdminApi
      .stock(organizationId)
      .then((result) => {
        if (!alive) return;
        setView(result);
        setError(null);
      })
      .catch((e: unknown) => {
        if (alive) setError(e instanceof Error ? e.message : pick("স্টক লোড করা যায়নি", "Could not load stock."));
      });
    return () => {
      alive = false;
    };
  }, [organizationId, nonce, pick]);

  useEffect(() => {
    let alive = true;
    void semenAdminApi
      .ledger(organizationId, { ...(batchId ? { batchId } : {}), page })
      .then((ledgerResult) => {
        if (!alive) return;
        setView((current) => (current ? { ...current, ledger: ledgerResult } : current));
      })
      .catch((e: unknown) => {
        if (alive) setError(e instanceof Error ? e.message : pick("লেজার লোড করা যায়নি", "Could not load the ledger."));
      });
    return () => {
      alive = false;
    };
  }, [organizationId, batchId, page, nonce, pick]);

  const pages = view ? Math.max(1, Math.ceil(view.ledger.total / view.ledger.pageSize)) : 1;
  const batches = view?.stock.items ?? [];

  return (
    <div className="space-y-4">
      <AdminToastNotice message={error} kind="error" />
      <AdminToastNotice message={message} kind="success" />

      <AdminCard
        title={pick("কেন্দ্রীয় স্টক", "Central stock")}
        subtitle={
          view
            ? pick(
                `${num(view.stock.totalStraws, lang)} স্ট্র · ${num(view.stock.items.length, lang)} ব্যাচ`,
                `${num(view.stock.totalStraws, lang)} straws · ${num(view.stock.items.length, lang)} batches`,
              )
            : pick("লোড হচ্ছে…", "Loading…")
        }
        action={
          <AdminActionButton
            variant="secondary"
            disabled={batches.length === 0}
            onClick={() => setCorrecting({ batchId: batches[0]?.batchId ?? "" })}
          >
            <PackagePlus className="size-4" aria-hidden />
            {pick("সংশোধন", "Correction")}
          </AdminActionButton>
        }
        flush
      >
        {view === null ? (
          <p className="p-4 text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>
        ) : view.stock.items.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={pick("স্টক নেই", "No stock")}
              description={pick(
                "কোম্পানি উৎপাদন রেকর্ড করলে এখানে ব্যালান্স দেখা যাবে।",
                "A balance appears here once the company records production.",
              )}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("কেন্দ্রীয় স্টকের তালিকা", "Central stock list")}
            headers={[
              pick("ব্যাচ", "Batch"),
              pick("ষাঁড়", "Bull"),
              pick("মেয়াদ", "Expires"),
              pick("উৎপাদিত", "Produced"),
              pick("ইস্যু", "Issued"),
              pick("ব্যালান্স", "Balance"),
              pick("অবস্থা", "Status"),
              pick("কাজ", "Actions"),
            ]}
            rows={view.stock.items.map((row) => [
              <span key="batch" className="font-medium">
                {row.batchNo}
              </span>,
              row.bullCode ?? "—",
              <span key="expires" className="whitespace-nowrap text-xs">
                {row.expiresOn ? fmt(row.expiresOn, lang) : "—"}
              </span>,
              num(row.producedTotal, lang),
              num(row.issuedTotal, lang),
              <span key="balance" className="font-semibold">
                {num(row.balance, lang)}
              </span>,
              row.status,
              <AdminIconButton
                key="correct"
                icon={PackagePlus}
                label={pick("সংশোধন", "Correct")}
                tone="primary"
                onClick={() => setCorrecting({ batchId: row.batchId })}
              />,
            ])}
          />
        )}
      </AdminCard>

      <AdminCard
        title={pick("লেজার", "Ledger")}
        subtitle={pick(
          "প্রতিটি সারি অপরিবর্তনীয়; পুরনো মুভমেন্ট সম্পাদনা বা মুছে ফেলা যায় না।",
          "Every row is immutable; an old movement cannot be edited or deleted.",
        )}
        action={
          <select
            className="rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-2 text-sm"
            value={batchId}
            onChange={(e) => {
              setBatchId(e.target.value);
              setPage(1);
            }}
            aria-label={pick("ব্যাচ ফিল্টার", "Batch filter")}
          >
            <option value="">{pick("সব ব্যাচ", "All batches")}</option>
            {batches.map((row) => (
              <option key={row.batchId} value={row.batchId}>
                {row.batchNo}
              </option>
            ))}
          </select>
        }
        flush
      >
        {view === null || view.ledger.items.length === 0 ? (
          <p className="p-4 text-sm text-[var(--pd-admin-muted)]">{pick("কোনো মুভমেন্ট নেই।", "No movements.")}</p>
        ) : (
          <AdminTable
            caption={pick("স্টক লেজার", "Stock ledger")}
            headers={[
              pick("সময়", "Time"),
              pick("ব্যাচ", "Batch"),
              pick("ধরন", "Type"),
              pick("পরিবর্তন", "Change"),
              pick("পরে", "After"),
              pick("কারণ", "Reason"),
              pick("কে", "Actor"),
            ]}
            rows={view.ledger.items.map((row) => [
              <span key="time" className="whitespace-nowrap text-xs">
                {fmt(row.createdAt, lang)}
              </span>,
              row.batchNo,
              row.type,
              <span key="delta" className={row.quantityDelta < 0 ? "text-[#dc2626]" : "text-[#15803d]"}>
                {row.quantityDelta > 0 ? "+" : ""}
                {num(row.quantityDelta, lang)}
              </span>,
              num(row.balanceAfter, lang),
              <span key="reason" className="text-xs">
                {row.reason}
              </span>,
              <span key="actor" className="text-xs">
                {row.actorRole}
              </span>,
            ])}
          />
        )}
        {pages > 1 ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--pd-admin-border)] px-4 py-3 text-sm">
            <AdminActionButton variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              {pick("আগের", "Previous")}
            </AdminActionButton>
            <span>
              {pick("পৃষ্ঠা", "Page")} {num(page, lang)} / {num(pages, lang)}
            </span>
            <AdminActionButton variant="secondary" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
              {pick("পরের", "Next")}
            </AdminActionButton>
          </div>
        ) : null}
      </AdminCard>

      {correcting ? (
        <CorrectionModal
          organizationId={organizationId}
          batches={batches.map((row) => ({ batchId: row.batchId, batchNo: row.batchNo, balance: row.balance }))}
          initialBatchId={correcting.batchId}
          onClose={() => setCorrecting(null)}
          onDone={(note) => {
            setMessage(note);
            setCorrecting(null);
            reload();
          }}
        />
      ) : null}
    </div>
  );
}

function CorrectionModal({
  organizationId,
  batches,
  initialBatchId,
  onClose,
  onDone,
}: Readonly<{
  organizationId: string;
  batches: Array<{ batchId: string; batchNo: string; balance: number }>;
  initialBatchId: string;
  onClose: () => void;
  onDone: (message: string) => void;
}>) {
  const { lang, pick, n } = useAdminI18n();
  const [batchId, setBatchId] = useState(initialBatchId);
  const [straws, setStraws] = useState("");
  const [direction, setDirection] = useState<"IN" | "OUT">("IN");
  const [reason, setReason] = useState("");

  const batch = batches.find((row) => row.batchId === batchId);
  const amount = Number(straws);
  const validAmount = Number.isInteger(amount) && amount >= 1;
  const validReason = reason.trim().length >= MIN_REASON;
  const overdraw = validAmount && direction === "OUT" && batch ? amount > batch.balance : false;

  return (
    <AdminActionModal
      size="md"
      title={pick("সুপার-অ্যাডমিন সংশোধন", "Super-admin correction")}
      description={pick(
        "কারণ বাধ্যতামূলক। প্রতিটি সংশোধন একটি লেজার মুভমেন্ট লেখে এবং অডিটে যায়।",
        "A reason is required. Every correction writes a ledger movement and an audit event.",
      )}
      closeLabel={pick("বন্ধ করুন", "Close")}
      cancelLabel={pick("বাতিল", "Cancel")}
      submitLabel={pick("সংশোধন পোস্ট করুন", "Post correction")}
      submitBusyLabel={pick("পোস্ট হচ্ছে…", "Posting…")}
      submitDisabled={!batchId || !validAmount || !validReason || overdraw}
      onClose={onClose}
      footerNote={
        batch
          ? pick(`এখন ব্যালান্স ${n(batch.balance)} স্ট্র।`, `The balance is ${n(batch.balance)} straws.`)
          : undefined
      }
      onSubmit={async () => {
        if (!batchId || !validAmount || !validReason) return;
        const result = await semenAdminApi.correctStock(organizationId, {
          batchId,
          straws: amount,
          direction,
          reason: reason.trim(),
          idempotencyKey: adminIdempotencyKey("admin-correct"),
        });
        onDone(
          result.replayed
            ? pick(
                "এই সংশোধন আগেই রেকর্ড হয়েছে; ব্যালান্স দুইবার বদলায়নি।",
                "This correction was already recorded; the balance did not change twice.",
              )
            : pick(
                `সংশোধন পোস্ট হয়েছে। নতুন ব্যালান্স ${num(result.balanceAfter, lang)}।`,
                `Correction posted. New balance ${num(result.balanceAfter, lang)}.`,
              ),
        );
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <AdminField label={pick("ব্যাচ", "Batch")} htmlFor="pd-correction-batch">
          <select
            id="pd-correction-batch"
            className={adminFieldInput}
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
          >
            <option value="">{pick("বাছুন", "Choose")}</option>
            {batches.map((row) => (
              <option key={row.batchId} value={row.batchId}>
                {row.batchNo}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label={pick("দিক", "Direction")} htmlFor="pd-correction-direction">
          <select
            id="pd-correction-direction"
            className={adminFieldInput}
            value={direction}
            onChange={(e) => setDirection(e.target.value === "OUT" ? "OUT" : "IN")}
          >
            <option value="IN">{pick("যোগ", "Add")}</option>
            <option value="OUT">{pick("বাদ", "Remove")}</option>
          </select>
        </AdminField>
      </div>
      <AdminField
        label={pick("স্ট্র", "Straws")}
        htmlFor="pd-correction-straws"
        hint={pick("পূর্ণ সংখ্যা, ১ বা তার বেশি।", "A whole number, 1 or more.")}
      >
        <input
          id="pd-correction-straws"
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          autoFocus
          className={adminFieldInput}
          value={straws}
          onChange={(e) => setStraws(e.target.value)}
        />
      </AdminField>
      {straws !== "" && !validAmount ? (
        <p role="alert" className="text-xs text-[#dc2626]">
          {pick("ব্যাচ বাছুন এবং ১ বা তার বেশি স্ট্র দিন।", "Pick a batch and enter 1 straw or more.")}
        </p>
      ) : null}
      {overdraw ? (
        <p role="alert" className="text-xs text-[#dc2626]">
          {pick(
            "স্টকে যা আছে তার বেশি বাদ দেওয়া যাবে না; ব্যালান্স কখনো ঋণাত্মক হবে না।",
            "More than the balance cannot be removed; the balance never goes negative.",
          )}
        </p>
      ) : null}
      <AdminField
        label={pick("কারণ (কমপক্ষে ১০ অক্ষর)", "Reason (at least 10 characters)")}
        htmlFor="pd-correction-reason"
        hint={pick("অডিট লগে লেখা হবে।", "Written to the audit log.")}
      >
        <textarea
          id="pd-correction-reason"
          className={cn(adminFieldInput, "h-20 resize-y")}
          required
          minLength={MIN_REASON}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </AdminField>
    </AdminActionModal>
  );
}

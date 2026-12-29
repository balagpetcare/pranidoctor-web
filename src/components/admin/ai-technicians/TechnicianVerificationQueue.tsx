"use client";

import { Ban, CheckCircle2, FileCheck, FilePen, Inbox, RefreshCw, RotateCcw, UserMinus, Users, type LucideIcon } from "lucide-react";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminActionModal, AdminField } from "@/components/admin-ui/AdminActionModal";
import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminIconButton, AdminRowActions, type AdminRowActionTone } from "@/components/admin-ui/AdminRowActions";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminInputClass } from "@/components/admin-ui/form-styles";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { adminToast } from "@/lib/admin/toast";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import {
  sumCounts,
  TECHNICIAN_PAGE_SIZES,
  technicianDate,
  TechnicianIdentity,
  TechnicianSearch,
  TechnicianTabs,
  useAdminList,
  useStatusCounts,
} from "./technician-ui";

const BUCKETS = ["PENDING", "CORRECTION", "ACTIVE", "REJECTED", "SUSPENDED"] as const;
type Bucket = (typeof BUCKETS)[number];
type Action = "approve" | "reject" | "request_changes" | "suspend" | "reactivate";

type Row = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  bucket: Bucket;
  reviewNote: string | null;
  submittedAt: string;
};
type ListData = { rows: Row[]; total: number };

const BUCKET: Record<Bucket, { bn: string; en: string; variant: AdminBadgeVariant; actions: Action[] }> = {
  PENDING: { bn: "যাচাই বাকি", en: "Pending", variant: "warning", actions: ["approve", "request_changes", "reject"] },
  CORRECTION: { bn: "সংশোধন চাওয়া হয়েছে", en: "Changes requested", variant: "info", actions: ["approve", "reject"] },
  ACTIVE: { bn: "অনুমোদিত", en: "Approved", variant: "success", actions: ["suspend"] },
  REJECTED: { bn: "প্রত্যাখ্যাত", en: "Rejected", variant: "danger", actions: ["approve"] },
  SUSPENDED: { bn: "স্থগিত", en: "Suspended", variant: "neutral", actions: ["reactivate"] },
};

const ACTION: Record<
  Action,
  { bn: string; en: string; icon: LucideIcon; tone: AdminRowActionTone; noteRequired?: boolean; danger?: boolean }
> = {
  approve: { bn: "অনুমোদন", en: "Approve", icon: CheckCircle2, tone: "success" },
  request_changes: { bn: "সংশোধন চান", en: "Request changes", icon: FilePen, tone: "warning", noteRequired: true },
  reject: { bn: "প্রত্যাখ্যান", en: "Reject", icon: Ban, tone: "danger", noteRequired: true, danger: true },
  suspend: { bn: "স্থগিত করুন", en: "Suspend", icon: UserMinus, tone: "danger", danger: true },
  reactivate: { bn: "আবার সক্রিয় করুন", en: "Reactivate", icon: RotateCcw, tone: "success" },
};

const base = "/api/admin/partner-verifications?role=AI_TECHNICIAN";
const countUrl = (bucket: Bucket) => `${base}&limit=1&bucket=${bucket}`;
const countOf = (data: unknown) => (data as ListData).total;

/** The verification inbox for AI technicians. Decisions use the same endpoint as every other partner role. */
export function TechnicianVerificationQueue() {
  const { lang, pick } = useAdminI18n();
  const [bucket, setBucket] = useState<Bucket | "ALL">("PENDING");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(TECHNICIAN_PAGE_SIZES[0]);
  const [decision, setDecision] = useState<{ row: Row; action: Action } | null>(null);

  const params = new URLSearchParams({ limit: String(pageSize), offset: String((page - 1) * pageSize) });
  if (bucket !== "ALL") params.set("bucket", bucket);
  if (q) params.set("q", q);
  const { data, error, loading, reload } = useAdminList<ListData>(`${base}&${params}`);
  const { counts, reload: reloadCounts } = useStatusCounts(BUCKETS, countUrl, countOf);
  const refresh = () => Promise.all([reload(), reloadCounts()]);
  const rows = data?.rows ?? [];

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={pick("এআই টেকনিশিয়ান যাচাই", "AI technician verification")}
        description={pick(
          "নথি দেখে অনুমোদন দিন, সংশোধন চান বা প্রত্যাখ্যান করুন।",
          "Check the documents, then approve, request changes or reject.",
        )}
        actions={
          <>
            <AdminActionButton variant="secondary" disabled={loading} onClick={() => void refresh()}>
              <RefreshCw className="size-4" aria-hidden />
              {pick("রিফ্রেশ", "Refresh")}
            </AdminActionButton>
            <AdminActionButton href="/admin/ai-technicians" variant="secondary">
              <Users className="size-4" aria-hidden />
              {pick("টেকনিশিয়ান তালিকা", "Technician list")}
            </AdminActionButton>
          </>
        }
      />

      <AdminCard flush>
        <div className="space-y-4 border-b border-[var(--pd-admin-border)] px-6 py-4">
          <TechnicianTabs
            label={pick("অবস্থা অনুযায়ী দেখুন", "Filter by status")}
            value={bucket}
            onChange={(next) => {
              setBucket(next);
              setPage(1);
            }}
            tabs={[
              ...BUCKETS.map((key) => ({ key, label: pick(BUCKET[key].bn, BUCKET[key].en), count: counts[key] })),
              { key: "ALL" as const, label: pick("সব", "All"), count: sumCounts(...BUCKETS.map((key) => counts[key])) },
            ]}
          />
          <TechnicianSearch
            applied={q}
            placeholder={pick("নাম, ইমেইল বা ফোন", "Name, email or phone")}
            onApply={(next) => {
              setQ(next);
              setPage(1);
            }}
          />
        </div>

        {error ? (
          <div className="p-6">
            <AdminErrorState
              message={adminErrorText(error, lang, pick("যাচাই তালিকা লোড করা যায়নি।", "Could not load the inbox."))}
              onRetry={() => void reload()}
            />
          </div>
        ) : !data ? (
          <AdminLoadingState message={pick("আবেদন লোড হচ্ছে…", "Loading applications…")} />
        ) : rows.length === 0 ? (
          <AdminEmptyState
            className="shadow-none"
            icon={Inbox}
            title={
              bucket === "PENDING" && !q
                ? pick("যাচাইয়ের জন্য কিছু বাকি নেই", "Nothing left to verify")
                : pick("কোনো আবেদন পাওয়া যায়নি", "No applications found")
            }
            description={pick("নতুন আবেদন এলে এখানে দেখা যাবে।", "New applications will appear here.")}
          />
        ) : (
          <div aria-busy={loading} className={loading ? "opacity-60 transition-opacity" : undefined}>
            <AdminTable
              className="rounded-none shadow-none"
              caption={pick("যাচাই তালিকা", "Verification inbox")}
              headers={[
                pick("আবেদনকারী", "Applicant"),
                pick("অবস্থা", "Status"),
                pick("আবেদনের সময়", "Applied"),
                pick("সর্বশেষ মন্তব্য", "Latest note"),
                pick("কাজ", "Actions"),
              ]}
              rows={rows.map((row) => {
                const href = `/admin/partner-verifications/AI_TECHNICIAN/${row.id}`;
                const state = BUCKET[row.bucket];
                return [
                  <TechnicianIdentity key="identity" name={row.name} href={href} email={row.email} phone={row.phone} />,
                  <AdminBadge key="status" variant={state.variant}>{pick(state.bn, state.en)}</AdminBadge>,
                  <span key="applied" className="whitespace-nowrap text-[var(--pd-admin-muted)]">
                    {technicianDate(row.submittedAt, lang)}
                  </span>,
                  <span key="note" className="line-clamp-2 max-w-[18rem] text-sm text-[var(--pd-admin-muted)]" title={row.reviewNote ?? undefined}>
                    {row.reviewNote ?? "—"}
                  </span>,
                  <AdminRowActions key="actions">
                    <AdminIconButton icon={FileCheck} tone="info" label={pick("বিস্তারিত ও নথি", "Details and documents")} href={href} />
                    {state.actions.map((action) => {
                      const meta = ACTION[action];
                      return (
                        <AdminIconButton
                          key={action}
                          icon={meta.icon}
                          tone={meta.tone}
                          label={pick(meta.bn, meta.en)}
                          onClick={() => setDecision({ row, action })}
                        />
                      );
                    })}
                  </AdminRowActions>,
                ];
              })}
            />
            <AdminPagination
              page={page}
              pageSize={pageSize}
              total={data.total}
              loading={loading}
              pageSizes={TECHNICIAN_PAGE_SIZES}
              onPage={setPage}
              onPageSize={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </div>
        )}
      </AdminCard>

      {decision ? (
        <DecisionModal
          row={decision.row}
          action={decision.action}
          onClose={() => setDecision(null)}
          onDone={() => {
            setDecision(null);
            void refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function DecisionModal({
  row,
  action,
  onClose,
  onDone,
}: Readonly<{ row: Row; action: Action; onClose: () => void; onDone: () => void }>) {
  const { lang, pick } = useAdminI18n();
  const [note, setNote] = useState("");
  const meta = ACTION[action];
  const label = pick(meta.bn, meta.en);

  return (
    <AdminActionModal
      title={`${label}: ${row.name}`}
      description={row.phone ?? row.email}
      submitLabel={label}
      submitBusyLabel={pick("অপেক্ষা করুন…", "Please wait…")}
      cancelLabel={pick("বাতিল", "Cancel")}
      closeLabel={pick("বন্ধ করুন", "Close")}
      danger={meta.danger}
      submitDisabled={meta.noteRequired && !note.trim()}
      onClose={onClose}
      onSubmit={async () => {
        try {
          await readAdminJson(
            await adminFetch(`/api/admin/partner-verifications/AI_TECHNICIAN/${row.id}/decision`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action, ...(note.trim() ? { note: note.trim() } : {}) }),
            }),
          );
        } catch (e) {
          throw new Error(adminErrorText(e, lang, pick("কাজটি সম্পন্ন হয়নি।", "The action failed.")));
        }
        adminToast.success(pick("সিদ্ধান্ত সংরক্ষিত হয়েছে।", "Decision saved."));
        onDone();
      }}
    >
      <AdminField
        htmlFor="technician-decision-note"
        label={
          meta.noteRequired
            ? pick("কারণ বা নির্দেশনা (আবশ্যক)", "Reason or instructions (required)")
            : pick("মন্তব্য (ঐচ্ছিক)", "Note (optional)")
        }
        hint={meta.noteRequired ? pick("আবেদনকারী এটি দেখতে পাবেন।", "The applicant will see this.") : undefined}
      >
        <textarea
          id="technician-decision-note"
          rows={4}
          maxLength={1000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className={adminInputClass()}
        />
      </AdminField>
    </AdminActionModal>
  );
}

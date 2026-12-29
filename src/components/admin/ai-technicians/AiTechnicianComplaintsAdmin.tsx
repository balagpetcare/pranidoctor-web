"use client";

import { Flag, PencilLine, RefreshCw, Users } from "lucide-react";
import Link from "next/link";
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
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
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
  technicianLinkClass,
  TechnicianTabs,
  useAdminList,
  useStatusCounts,
} from "./technician-ui";

type ComplaintStatus = "OPEN" | "UNDER_REVIEW" | "RESOLVED" | "REJECTED";

type ComplaintRow = {
  id: string;
  aiServiceRequestId: string | null;
  technicianProfileId: string;
  technicianDisplayName: string | null;
  category: string;
  message: string;
  status: ComplaintStatus;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
};

type ListData = { complaints: ComplaintRow[]; pagination: { total: number } };

const STATUSES = ["OPEN", "UNDER_REVIEW", "RESOLVED", "REJECTED"] as const;

const STATUS: Record<ComplaintStatus, { bn: string; en: string; variant: AdminBadgeVariant }> = {
  OPEN: { bn: "নতুন", en: "Open", variant: "warning" },
  UNDER_REVIEW: { bn: "পর্যালোচনাধীন", en: "Under review", variant: "info" },
  RESOLVED: { bn: "নিষ্পত্তি হয়েছে", en: "Resolved", variant: "success" },
  REJECTED: { bn: "প্রত্যাখ্যাত", en: "Rejected", variant: "danger" },
};

const countUrl = (status: ComplaintStatus) => `/api/admin/ai-technician-complaints?limit=1&status=${status}`;
const countOf = (data: unknown) => (data as ListData).pagination.total;

export function AiTechnicianComplaintsAdmin() {
  const { lang, pick } = useAdminI18n();
  const [status, setStatus] = useState<ComplaintStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(TECHNICIAN_PAGE_SIZES[0]);
  const [selected, setSelected] = useState<ComplaintRow | null>(null);

  const params = new URLSearchParams({ limit: String(pageSize), offset: String((page - 1) * pageSize) });
  if (status !== "ALL") params.set("status", status);
  const { data, error, loading, reload } = useAdminList<ListData>(`/api/admin/ai-technician-complaints?${params}`);
  const { counts, reload: reloadCounts } = useStatusCounts(STATUSES, countUrl, countOf);
  const refresh = () => Promise.all([reload(), reloadCounts()]);
  const rows = data?.complaints ?? [];

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={pick("এআই টেকনিশিয়ান অভিযোগ", "AI technician complaints")}
        description={pick("খামারিদের অভিযোগ দেখুন ও নিষ্পত্তি করুন।", "Review and resolve complaints from farmers.")}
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
        <div className="border-b border-[var(--pd-admin-border)] px-6 py-4">
          <TechnicianTabs
            label={pick("অবস্থা অনুযায়ী দেখুন", "Filter by status")}
            value={status}
            onChange={(next) => {
              setStatus(next);
              setPage(1);
            }}
            tabs={[
              { key: "ALL", label: pick("সব", "All"), count: sumCounts(...STATUSES.map((key) => counts[key])) },
              ...STATUSES.map((key) => ({ key, label: pick(STATUS[key].bn, STATUS[key].en), count: counts[key] })),
            ]}
          />
        </div>

        {error ? (
          <div className="p-6">
            <AdminErrorState
              message={adminErrorText(error, lang, pick("অভিযোগ লোড করা যায়নি।", "Could not load the complaints."))}
              onRetry={() => void reload()}
            />
          </div>
        ) : !data ? (
          <AdminLoadingState message={pick("অভিযোগ লোড হচ্ছে…", "Loading complaints…")} />
        ) : rows.length === 0 ? (
          <AdminEmptyState
            className="shadow-none"
            icon={Flag}
            title={pick("কোনো অভিযোগ নেই", "No complaints")}
            description={pick("খামারিরা অভিযোগ করলে এখানে দেখা যাবে।", "Complaints from farmers will appear here.")}
          />
        ) : (
          <div aria-busy={loading} className={loading ? "opacity-60 transition-opacity" : undefined}>
            <AdminTable
              className="rounded-none shadow-none"
              caption={pick("অভিযোগের তালিকা", "Complaint list")}
              headers={[
                pick("অভিযোগ", "Complaint"),
                pick("টেকনিশিয়ান", "Technician"),
                pick("অবস্থা", "Status"),
                pick("সময়", "Received"),
                pick("কাজ", "Actions"),
              ]}
              rows={rows.map((row) => [
                <span key="message" className="block min-w-[16rem] max-w-md">
                  <span className="block font-medium">{row.category}</span>
                  <span className="line-clamp-2 text-sm text-[var(--pd-admin-muted)]">{row.message}</span>
                </span>,
                <Link key="technician" href={`/admin/ai-technicians/${row.technicianProfileId}`} className={technicianLinkClass}>
                  {row.technicianDisplayName?.trim() || pick("নাম দেওয়া হয়নি", "No name given")}
                </Link>,
                <AdminBadge key="status" variant={STATUS[row.status].variant}>
                  {pick(STATUS[row.status].bn, STATUS[row.status].en)}
                </AdminBadge>,
                <span key="received" className="whitespace-nowrap text-[var(--pd-admin-muted)]">
                  {technicianDate(row.createdAt, lang)}
                </span>,
                <AdminRowActions key="actions">
                  <AdminIconButton
                    icon={PencilLine}
                    tone="primary"
                    label={pick("দেখুন ও আপডেট করুন", "View and update")}
                    onClick={() => setSelected(row)}
                  />
                </AdminRowActions>,
              ])}
            />
            <AdminPagination
              page={page}
              pageSize={pageSize}
              total={data.pagination.total}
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

      {selected ? (
        <ComplaintModal
          row={selected}
          onClose={() => setSelected(null)}
          onDone={() => {
            setSelected(null);
            void refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function ComplaintModal({
  row,
  onClose,
  onDone,
}: Readonly<{ row: ComplaintRow; onClose: () => void; onDone: () => void }>) {
  const { lang, pick } = useAdminI18n();
  const [status, setStatus] = useState<ComplaintStatus>(row.status);
  const [note, setNote] = useState(row.adminNote ?? "");

  return (
    <AdminActionModal
      size="lg"
      title={row.category}
      description={`${row.technicianDisplayName ?? pick("নাম দেওয়া হয়নি", "No name given")} · ${technicianDate(row.createdAt, lang)}`}
      submitLabel={pick("সংরক্ষণ", "Save")}
      submitBusyLabel={pick("সংরক্ষণ হচ্ছে…", "Saving…")}
      cancelLabel={pick("বাতিল", "Cancel")}
      closeLabel={pick("বন্ধ করুন", "Close")}
      onClose={onClose}
      onSubmit={async () => {
        try {
          await readAdminJson(
            await adminFetch(`/api/admin/ai-technician-complaints/${row.id}/status`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status, adminNote: note.trim() || null }),
            }),
          );
        } catch (e) {
          throw new Error(adminErrorText(e, lang, pick("সংরক্ষণ করা যায়নি।", "Could not save.")));
        }
        adminToast.success(pick("অভিযোগ আপডেট হয়েছে।", "Complaint updated."));
        onDone();
      }}
    >
      <p className="whitespace-pre-wrap rounded-lg bg-[var(--pd-admin-app-bg)] p-4 text-sm leading-relaxed text-[var(--pd-admin-app-fg)]">
        {row.message}
      </p>
      {row.aiServiceRequestId ? (
        <p className="break-all text-xs text-[var(--pd-admin-muted)]">
          {pick("সেবা অনুরোধ: ", "Service request: ")}
          {row.aiServiceRequestId}
        </p>
      ) : null}
      <AdminField htmlFor="complaint-status" label={pick("অবস্থা", "Status")}>
        <select
          id="complaint-status"
          value={status}
          onChange={(event) => setStatus(event.target.value as ComplaintStatus)}
          className={adminInputClass()}
        >
          {STATUSES.map((key) => (
            <option key={key} value={key}>
              {pick(STATUS[key].bn, STATUS[key].en)}
            </option>
          ))}
        </select>
      </AdminField>
      <AdminField htmlFor="complaint-note" label={pick("অ্যাডমিন নোট (ঐচ্ছিক)", "Admin note (optional)")}>
        <textarea
          id="complaint-note"
          rows={4}
          maxLength={4000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className={adminInputClass()}
        />
      </AdminField>
    </AdminActionModal>
  );
}

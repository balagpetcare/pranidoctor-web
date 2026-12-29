"use client";

import { BadgeCheck, ClipboardList, Eye, FilePen, Globe, RefreshCw, Users } from "lucide-react";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { AI_TECHNICIAN_STATUS, type AiTechnicianApplicationStatus } from "./ai-technician-status-constants";
import { applicationStatusBadgeVariant, applicationStatusLabel } from "./application-labels";
import { technicianStatusLabel, userStatusBadgeVariant } from "./technician-labels";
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

type ApplicationRow = {
  id: string;
  displayName: string | null;
  applicationStatus: AiTechnicianApplicationStatus;
  providerStatus: string;
  district: string | null;
  upazila: string | null;
  user: { email: string; phone: string | null; status: string; role: string };
  updatedAt: string;
};
type ListData = { applications: ApplicationRow[]; meta: { total: number } };

const STATUSES = [
  AI_TECHNICIAN_STATUS.SUBMITTED,
  AI_TECHNICIAN_STATUS.UNDER_REVIEW,
  AI_TECHNICIAN_STATUS.NEEDS_CORRECTION,
  AI_TECHNICIAN_STATUS.APPROVED,
  AI_TECHNICIAN_STATUS.PUBLISHED,
  AI_TECHNICIAN_STATUS.REJECTED,
  AI_TECHNICIAN_STATUS.SUSPENDED,
] as const;
type Status = (typeof STATUSES)[number];

const countUrl = (status: Status) => `/api/admin/ai-technician-applications?limit=1&applicationStatus=${status}`;
const countOf = (data: unknown) => (data as ListData).meta.total;

export function ApplicationsList() {
  const { lang, pick, n } = useAdminI18n();
  const [status, setStatus] = useState<Status | "ALL">("ALL");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(TECHNICIAN_PAGE_SIZES[0]);

  const params = new URLSearchParams({ limit: String(pageSize), offset: String((page - 1) * pageSize) });
  if (status !== "ALL") params.set("applicationStatus", status);
  if (q) params.set("q", q);
  const { data, error, loading, reload } = useAdminList<ListData>(`/api/admin/ai-technician-applications?${params}`);
  const { counts, reload: reloadCounts } = useStatusCounts(STATUSES, countUrl, countOf);

  const rows = data?.applications ?? [];
  const figure = (value: number | undefined) => (value === undefined ? "—" : n(value));

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={pick("এআই টেকনিশিয়ান আবেদন", "AI technician applications")}
        description={pick(
          "আবেদন জমা থেকে প্রকাশ পর্যন্ত প্রতিটি ধাপ। খসড়া এখানে দেখানো হয় না।",
          "Every step from submission to publishing. Drafts are not shown here.",
        )}
        actions={
          <>
            <AdminActionButton
              variant="secondary"
              disabled={loading}
              onClick={() => void Promise.all([reload(), reloadCounts()])}
            >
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          title={pick("পর্যালোচনা বাকি", "To review")}
          value={figure(sumCounts(counts.SUBMITTED, counts.UNDER_REVIEW))}
          description={pick(
            `নতুন ${figure(counts.SUBMITTED)} · চলমান ${figure(counts.UNDER_REVIEW)}`,
            `New ${figure(counts.SUBMITTED)} · in progress ${figure(counts.UNDER_REVIEW)}`,
          )}
          icon={ClipboardList}
          tone="yellow"
        />
        <AdminStatCard
          title={pick("সংশোধনের অপেক্ষায়", "Waiting for correction")}
          value={figure(counts.NEEDS_CORRECTION)}
          description={pick("আবেদনকারী ঠিক করে পাঠাবেন", "The applicant has to resubmit")}
          icon={FilePen}
          tone="purple"
        />
        <AdminStatCard
          title={pick("প্রকাশের অপেক্ষায়", "Approved, not published")}
          value={figure(counts.APPROVED)}
          description={pick("অনুমোদিত, এখনো প্রকাশিত নয়", "Publishing is the last step")}
          icon={BadgeCheck}
          tone="blue"
        />
        <AdminStatCard
          title={pick("প্রকাশিত", "Published")}
          value={figure(counts.PUBLISHED)}
          description={pick("প্রকাশ সম্পন্ন হয়েছে", "Publishing completed")}
          icon={Globe}
          tone="green"
        />
      </div>

      <AdminCard flush>
        <div className="space-y-4 border-b border-[var(--pd-admin-border)] px-6 py-4">
          <TechnicianTabs
            label={pick("অবস্থা অনুযায়ী দেখুন", "Filter by status")}
            value={status}
            onChange={(next) => {
              setStatus(next);
              setPage(1);
            }}
            tabs={[
              { key: "ALL", label: pick("সব", "All") },
              ...STATUSES.map((key) => ({ key, label: applicationStatusLabel(key, lang) })),
            ]}
          />
          <TechnicianSearch
            applied={q}
            placeholder={pick("নাম, ফোন, ইমেইল, জেলা বা উপজেলা", "Name, phone, email, district or upazila")}
            onApply={(next) => {
              setQ(next);
              setPage(1);
            }}
          />
        </div>

        {error ? (
          <div className="p-6">
            <AdminErrorState
              message={adminErrorText(error, lang, pick("আবেদন লোড করা যায়নি।", "Could not load the applications."))}
              onRetry={() => void reload()}
            />
          </div>
        ) : !data ? (
          <AdminLoadingState message={pick("আবেদন লোড হচ্ছে…", "Loading applications…")} />
        ) : rows.length === 0 ? (
          <AdminEmptyState
            className="shadow-none"
            icon={ClipboardList}
            title={pick("কোনো আবেদন পাওয়া যায়নি", "No applications found")}
            description={pick("খোঁজার শব্দ বা ট্যাব বদলে দেখুন।", "Try another search or tab.")}
          />
        ) : (
          <div aria-busy={loading} className={loading ? "opacity-60 transition-opacity" : undefined}>
            <AdminTable
              className="rounded-none shadow-none"
              caption={pick("আবেদনের তালিকা", "Application list")}
              headers={[
                pick("আবেদনকারী", "Applicant"),
                pick("আবেদনের অবস্থা", "Application status"),
                pick("জেলা ও উপজেলা", "District and upazila"),
                pick("আপডেট", "Updated"),
                pick("কাজ", "Actions"),
              ]}
              rows={rows.map((row) => [
                <TechnicianIdentity
                  key="identity"
                  name={row.displayName}
                  href={`/admin/ai-technicians/applications/${row.id}`}
                  email={row.user.email}
                  phone={row.user.phone}
                />,
                <span key="status" className="flex flex-col items-start gap-1">
                  <AdminBadge variant={applicationStatusBadgeVariant(row.applicationStatus)}>
                    {applicationStatusLabel(row.applicationStatus, lang)}
                  </AdminBadge>
                  {row.user.status === "ACTIVE" ? null : (
                    <AdminBadge variant={userStatusBadgeVariant(row.user.status)}>
                      {pick("অ্যাকাউন্ট: ", "Account: ")}
                      {technicianStatusLabel(row.user.status, lang)}
                    </AdminBadge>
                  )}
                </span>,
                row.district || row.upazila ? (
                  <span key="area" className="block">
                    {row.district ?? "—"}
                    <span className="block text-xs text-[var(--pd-admin-muted)]">{row.upazila ?? "—"}</span>
                  </span>
                ) : (
                  <span key="area" className="text-[var(--pd-admin-muted)]">{pick("দেওয়া হয়নি", "Not set")}</span>
                ),
                <span key="updated" className="whitespace-nowrap text-[var(--pd-admin-muted)]">
                  {technicianDate(row.updatedAt, lang)}
                </span>,
                <AdminRowActions key="actions">
                  <AdminIconButton
                    icon={Eye}
                    tone="info"
                    label={pick("আবেদন খুলুন", "Open application")}
                    href={`/admin/ai-technicians/applications/${row.id}`}
                  />
                </AdminRowActions>,
              ])}
            />
            <AdminPagination
              page={page}
              pageSize={pageSize}
              total={data.meta.total}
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
    </div>
  );
}

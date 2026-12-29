"use client";

import { Clock, Eye, FileCheck, Pencil, Plus, RefreshCw, ShieldCheck, UserCheck, UserMinus, Users } from "lucide-react";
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
import { CoverageLimitsButton } from "@/components/admin/coverage/coverage-limits";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminToast } from "@/lib/admin/toast";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminTechnicianListRow } from "@/types/admin-ai-technicians";

import { runTechnicianAction, technicianActionMeta, technicianActionsFor, type TechnicianAction } from "./technician-actions";
import { technicianStatusLabel, userStatusBadgeVariant, verificationBadgeVariant } from "./technician-labels";
import {
  RowMenu,
  sumCounts,
  TECHNICIAN_PAGE_SIZES,
  technicianDate,
  technicianFee,
  TechnicianIdentity,
  TechnicianSearch,
  TechnicianTabs,
  useAdminList,
  useStatusCounts,
} from "./technician-ui";

type ListData = { technicians: AdminTechnicianListRow[]; meta: { total: number } };

const STATUSES = ["PENDING_VERIFICATION", "ACTIVE", "SUSPENDED", "REJECTED"] as const;
type Status = (typeof STATUSES)[number];

const countUrl = (status: Status) => `/api/admin/ai-technicians?limit=1&providerStatus=${status}`;
const countOf = (data: unknown) => (data as ListData).meta.total;

export function TechniciansList() {
  const { lang, pick, n } = useAdminI18n();
  const [status, setStatus] = useState<Status | "ALL">("ALL");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(TECHNICIAN_PAGE_SIZES[0]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const params = new URLSearchParams({ limit: String(pageSize), offset: String((page - 1) * pageSize) });
  if (status !== "ALL") params.set("providerStatus", status);
  if (q) params.set("q", q);
  const { data, error, loading, reload } = useAdminList<ListData>(`/api/admin/ai-technicians?${params}`);
  const { counts, reload: reloadCounts } = useStatusCounts(STATUSES, countUrl, countOf);

  const rows = data?.technicians ?? [];
  const total = data?.meta.total ?? 0;
  const figure = (value: number | undefined) => (value === undefined ? "—" : n(value));
  const refresh = () => Promise.all([reload(), reloadCounts()]);

  async function act(technician: AdminTechnicianListRow, action: TechnicianAction) {
    setBusyId(technician.id);
    try {
      if (!(await runTechnicianAction(technician.id, action, pick))) return;
      adminToast.success(pick("অবস্থা আপডেট হয়েছে।", "Status updated."));
      await refresh();
    } catch (e) {
      adminToast.error(adminErrorText(e, lang, pick("কাজটি সম্পন্ন হয়নি।", "The action failed.")));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={pick("এআই টেকনিশিয়ান", "AI technicians")}
        description={pick(
          "কৃত্রিম প্রজনন টেকনিশিয়ানদের প্রোফাইল, যাচাই ও সেবার এলাকা।",
          "Artificial insemination technicians: profiles, verification and coverage.",
        )}
        actions={
          <>
            <AdminActionButton variant="secondary" disabled={loading} onClick={() => void refresh()}>
              <RefreshCw className="size-4" aria-hidden />
              {pick("রিফ্রেশ", "Refresh")}
            </AdminActionButton>
            <CoverageLimitsButton />
            <AdminActionButton href="/admin/ai-technicians/verification" variant="secondary">
              <ShieldCheck className="size-4" aria-hidden />
              {pick("যাচাই তালিকা", "Verification inbox")}
            </AdminActionButton>
            <AdminActionButton href="/admin/ai-technicians/new">
              <Plus className="size-4" aria-hidden />
              {pick("নতুন টেকনিশিয়ান", "New technician")}
            </AdminActionButton>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          title={pick("মোট টেকনিশিয়ান", "All technicians")}
          value={figure(sumCounts(...STATUSES.map((key) => counts[key])))}
          description={pick("সব অবস্থা মিলিয়ে", "Across every status")}
          icon={Users}
          tone="blue"
        />
        <AdminStatCard
          title={pick("যাচাইয়ের অপেক্ষায়", "Waiting for verification")}
          value={figure(counts.PENDING_VERIFICATION)}
          description={pick("যাচাই তালিকা খুলুন", "Open the verification inbox")}
          icon={Clock}
          tone="yellow"
          href="/admin/ai-technicians/verification"
        />
        <AdminStatCard
          title={pick("সক্রিয়", "Active")}
          value={figure(counts.ACTIVE)}
          description={pick("অনুমোদিত প্রোফাইল", "Approved profiles")}
          icon={UserCheck}
          tone="green"
        />
        <AdminStatCard
          title={pick("স্থগিত বা প্রত্যাখ্যাত", "Suspended or rejected")}
          value={figure(sumCounts(counts.SUSPENDED, counts.REJECTED))}
          description={pick(
            `স্থগিত ${figure(counts.SUSPENDED)} · প্রত্যাখ্যাত ${figure(counts.REJECTED)}`,
            `Suspended ${figure(counts.SUSPENDED)} · rejected ${figure(counts.REJECTED)}`,
          )}
          icon={UserMinus}
          tone="red"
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
              { key: "PENDING_VERIFICATION", label: pick("যাচাই বাকি", "Pending") },
              { key: "ACTIVE", label: pick("সক্রিয়", "Active") },
              { key: "SUSPENDED", label: pick("স্থগিত", "Suspended") },
              { key: "REJECTED", label: pick("প্রত্যাখ্যাত", "Rejected") },
            ]}
          />
          <TechnicianSearch
            applied={q}
            placeholder={pick("নাম, ইমেইল, ফোন বা সার্টিফিকেট", "Name, email, phone or certificate")}
            onApply={(next) => {
              setQ(next);
              setPage(1);
            }}
          />
        </div>

        {error ? (
          <div className="p-6">
            <AdminErrorState
              message={adminErrorText(error, lang, pick("তালিকা লোড করা যায়নি।", "Could not load the list."))}
              onRetry={() => void reload()}
            />
          </div>
        ) : !data ? (
          <AdminLoadingState message={pick("টেকনিশিয়ানদের তালিকা লোড হচ্ছে…", "Loading technicians…")} />
        ) : rows.length === 0 ? (
          <AdminEmptyState
            className="shadow-none"
            icon={Users}
            title={pick("কোনো টেকনিশিয়ান পাওয়া যায়নি", "No technicians found")}
            description={pick("খোঁজার শব্দ বা ট্যাব বদলে দেখুন।", "Try another search or tab.")}
          />
        ) : (
          <div aria-busy={loading} className={loading ? "opacity-60 transition-opacity" : undefined}>
            <AdminTable
              className="rounded-none shadow-none"
              caption={pick("এআই টেকনিশিয়ানদের তালিকা", "AI technician list")}
              headers={[
                pick("টেকনিশিয়ান", "Technician"),
                pick("যাচাই", "Verification"),
                pick("কভারেজ", "Coverage"),
                pick("সেবা ফি", "Service fee"),
                pick("আপডেট", "Updated"),
                pick("কাজ", "Actions"),
              ]}
              rows={rows.map((row) => [
                <TechnicianIdentity
                  key="identity"
                  name={row.displayName}
                  href={`/admin/ai-technicians/${row.id}`}
                  email={row.user.email}
                  phone={row.user.phone}
                />,
                <span key="status" className="flex flex-col items-start gap-1">
                  <AdminBadge variant={verificationBadgeVariant(row.verificationSummary)}>
                    {technicianStatusLabel(row.verificationSummary, lang)}
                  </AdminBadge>
                  {row.user.status === "ACTIVE" ? null : (
                    <AdminBadge variant={userStatusBadgeVariant(row.user.status)}>
                      {pick("অ্যাকাউন্ট: ", "Account: ")}
                      {technicianStatusLabel(row.user.status, lang)}
                    </AdminBadge>
                  )}
                  {row.certification ? null : (
                    <span className="whitespace-nowrap text-xs text-[var(--pd-admin-muted)]">
                      {pick("সার্টিফিকেট নেই", "No certificate")}
                    </span>
                  )}
                </span>,
                <Coverage key="coverage" counts={row.counts} />,
                <span key="fee" className="block whitespace-nowrap tabular-nums">
                  <span className="font-semibold">{technicianFee(row.serviceFeeBdt, n)}</span>
                  {row.acceptsEmergency ? (
                    <span className="block text-xs text-[var(--pd-admin-muted)]">
                      {pick("জরুরি সেবা দেন", "Takes emergencies")}
                    </span>
                  ) : null}
                </span>,
                <span key="updated" className="whitespace-nowrap text-[var(--pd-admin-muted)]">
                  {technicianDate(row.updatedAt, lang, false)}
                </span>,
                <AdminRowActions key="actions">
                  <AdminIconButton icon={Eye} tone="info" label={pick("প্রোফাইল দেখুন", "View profile")} href={`/admin/ai-technicians/${row.id}`} />
                  <AdminIconButton icon={Pencil} tone="primary" label={pick("সম্পাদনা", "Edit")} href={`/admin/ai-technicians/${row.id}/edit`} />
                  <RowMenu
                    label={pick("আরও কাজ", "More actions")}
                    disabled={busyId === row.id}
                    items={[
                      {
                        key: "documents",
                        label: pick("সেবা ও নথি", "Services and documents"),
                        icon: FileCheck,
                        href: `/admin/partner-verifications/AI_TECHNICIAN/${row.id}`,
                      },
                      ...technicianActionsFor(row).map((action) => ({
                        key: action,
                        ...technicianActionMeta(action, pick),
                        onSelect: () => void act(row, action),
                      })),
                    ]}
                  />
                </AdminRowActions>,
              ])}
            />
            <AdminPagination
              page={page}
              pageSize={pageSize}
              total={total}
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

function Coverage({ counts }: Readonly<{ counts: AdminTechnicianListRow["counts"] }>) {
  const { pick, n } = useAdminI18n();
  if (counts.workingAreas + counts.villageServiceAreas + counts.serviceCategories === 0) {
    return <span className="whitespace-nowrap text-sm text-[var(--pd-admin-muted)]">{pick("দেওয়া হয়নি", "Not set")}</span>;
  }
  return (
    <span className="block whitespace-nowrap text-sm">
      {pick(`${n(counts.workingAreas)} এলাকা`, `${n(counts.workingAreas)} areas`)}
      <span className="block text-xs text-[var(--pd-admin-muted)]">
        {pick(
          `${n(counts.villageServiceAreas)} গ্রাম · ${n(counts.serviceCategories)} সেবা`,
          `${n(counts.villageServiceAreas)} villages · ${n(counts.serviceCategories)} services`,
        )}
      </span>
    </span>
  );
}

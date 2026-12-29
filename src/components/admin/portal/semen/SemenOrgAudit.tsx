"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { fmt, num, semenAdminApi, type AuditPage } from "./api";

/** Every admin action on this company, newest first, with the reason it was given. */
export function SemenOrgAudit({ organizationId }: Readonly<{ organizationId: string }>) {
  const { lang, pick } = useAdminI18n();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AuditPage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await semenAdminApi.audit(organizationId, page));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("অডিট লোড করা যায়নি", "Could not load the audit log."));
    }
  }, [organizationId, page, pick]);

  useEffect(() => {
    void load();
  }, [load]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-4">
      <AdminToastNotice message={error} kind="error" />

      <AdminCard
        title={pick("অডিট", "Audit")}
        subtitle={
          data
            ? pick(`মোট ${num(data.total, lang)} টি ঘটনা`, `${num(data.total, lang)} events`)
            : pick("লোড হচ্ছে…", "Loading…")
        }
        flush
      >
        {data === null ? (
          <p className="p-4 text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>
        ) : data.items.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={pick("কোনো ঘটনা নেই", "No events")}
              description={pick(
                "এই প্রতিষ্ঠানে এখনো কোনো অ্যাডমিন কাজ হয়নি।",
                "No admin action has been taken on this organisation yet.",
              )}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("প্রতিষ্ঠানের অ্যাডমিন অডিট", "Organisation admin audit")}
            headers={[
              pick("সময়", "Time"),
              pick("কাজ", "Action"),
              pick("লক্ষ্য", "Target"),
              pick("কারণ", "Reason"),
              pick("কে", "Actor"),
            ]}
            rows={data.items.map((row) => [
              <span key="time" className="whitespace-nowrap text-xs">
                {fmt(row.createdAt, lang)}
              </span>,
              <span key="action" className="font-mono text-xs">
                {row.action}
              </span>,
              <span key="target" className="text-xs">
                {row.targetType}
                {row.targetId ? <span className="block text-[var(--pd-admin-muted)]">{row.targetId}</span> : null}
              </span>,
              <span key="reason" className="text-xs">
                {row.reason ?? "—"}
              </span>,
              <span key="actor" className="text-xs">
                {row.actorRole}
                <span className="block text-[var(--pd-admin-muted)]">{row.actorUserId}</span>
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
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { adminGet, fmt } from "./api";

type Ev = { id: string; createdAt: string; actorUserId: string; actorRole: string; action: string; targetType: string; targetId: string | null; reason: string | null; ipAddress: string | null };

const PAGE_SIZE = 50;

export function AdminAuditEvents() {
  const { lang, pick, n } = useAdminI18n();
  const [items, setItems] = useState<Ev[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await adminGet<{ items: Ev[]; total: number }>(
        `audit-events?page=${page}${action ? `&action=${encodeURIComponent(action)}` : ""}`,
      );
      setItems(r.items);
      setTotal(r.total);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("লোড করা যায়নি", "Could not load."));
    }
  }, [page, action, pick]);
  useEffect(() => {
    void load();
  }, [load]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={pick("পোর্টাল ও অ্যাডমিন অডিট", "Portal and admin audit")}
        description={pick(
          "সব অ্যাডমিন কাজের অপরিবর্তনীয় রেকর্ড — অনুমোদন, স্থগিত, পাসওয়ার্ড, টেকওভার।",
          "An immutable record of every admin action — grants, suspensions, passwords, takeovers.",
        )}
      />
      <AdminToastNotice message={error} kind="error" />

      <AdminCard
        title={pick("ইভেন্ট তালিকা", "Event list")}
        subtitle={pick(`${n(total)} টি ইভেন্ট`, `${n(total)} events`)}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={action}
              onChange={(e) => {
                setAction(e.target.value.trim());
                setPage(1);
              }}
              placeholder={pick("অ্যাকশন (যেমন GRANT_CREATE)", "Action (e.g. GRANT_CREATE)")}
              className="w-56 rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm"
            />
            <AdminActionButton variant="secondary" onClick={() => void load()}>
              {pick("রিফ্রেশ", "Refresh")}
            </AdminActionButton>
          </div>
        }
        flush
      >
        {items.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={pick("কোনো ইভেন্ট নেই", "No events")}
              description={pick(
                "এই ফিল্টারে কোনো অ্যাডমিন কাজ নেই।",
                "No admin action matches this filter.",
              )}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("অ্যাডমিন অডিট ইভেন্ট", "Admin audit events")}
            headers={[
              pick("সময়", "Time"),
              pick("অ্যাকশন", "Action"),
              pick("লক্ষ্য", "Target"),
              pick("কর্তা", "Actor"),
              pick("কারণ", "Reason"),
              "IP",
            ]}
            rows={items.map((e) => [
              <span key="time" className="whitespace-nowrap text-xs">
                {fmt(e.createdAt, lang)}
              </span>,
              <span key="action" className="font-mono text-xs">
                {e.action}
              </span>,
              <span key="target" className="text-xs">
                {e.targetType}
                {e.targetId ? <span className="block text-[var(--pd-admin-muted)]">{e.targetId.slice(0, 8)}</span> : null}
              </span>,
              <span key="actor" className="text-xs">
                {e.actorRole}
                <span className="block text-[var(--pd-admin-muted)]">{e.actorUserId.slice(0, 8)}</span>
              </span>,
              <span key="reason" className="text-xs">
                {e.reason ?? "—"}
              </span>,
              <span key="ip" className="text-xs" dir="ltr">
                {e.ipAddress ?? "—"}
              </span>,
            ])}
          />
        )}
        {pages > 1 ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--pd-admin-border)] px-4 py-3 text-sm">
            <AdminActionButton variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              {pick("আগের", "Previous")}
            </AdminActionButton>
            <span>
              {pick("পৃষ্ঠা", "Page")} {n(page)} / {n(pages)}
            </span>
            <AdminActionButton variant="secondary" disabled={page * PAGE_SIZE >= total} onClick={() => setPage(page + 1)}>
              {pick("পরের", "Next")}
            </AdminActionButton>
          </div>
        ) : null}
      </AdminCard>
    </div>
  );
}

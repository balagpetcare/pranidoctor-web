"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { adminGet } from "@/components/admin/portal/api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import type { RecordPage } from "./customer-api";
import type { DatasetView } from "./customer-sections";
import { errorText, RecordCell, useCustomerFormat } from "./customer-ui";

/** Cursor-paged rows: the first page on mount, older ones appended on demand. */
export function useRecordPages<P extends { rows: unknown[]; next: string | null }>(path: string) {
  const [data, setData] = useState<{ rows: P["rows"]; next: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    adminGet<P>(path)
      .then((p) => live && setData({ rows: p.rows, next: p.next }))
      .catch((e: unknown) => live && setError(errorText(e)));
    return () => {
      live = false;
    };
  }, [path, attempt]);

  const more = useCallback(async () => {
    if (!data?.next || busy) return;
    setBusy(true);
    try {
      const p = await adminGet<P>(`${path}${path.includes("?") ? "&" : "?"}after=${encodeURIComponent(data.next)}`);
      setData({ rows: [...data.rows, ...p.rows], next: p.next });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }, [path, data, busy]);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((a) => a + 1);
  }, []);
  return { data, error, busy, more, retry };
}

export function MoreButton({ busy, onClick }: Readonly<{ busy: boolean; onClick: () => void }>) {
  const { pick } = useAdminI18n();
  return (
    <div className="flex justify-center border-t border-[var(--pd-admin-border)] p-3">
      <AdminActionButton type="button" variant="secondary" disabled={busy} onClick={onClick}>
        {busy ? pick("লোড হচ্ছে…", "Loading…") : pick("আরও পুরোনো দেখুন", "Show older")}
      </AdminActionButton>
    </div>
  );
}

export function LoadingRows() {
  const { pick } = useAdminI18n();
  return (
    <div role="status" aria-label={pick("লোড হচ্ছে", "Loading")} className="space-y-3 p-5">
      {[80, 60, 70].map((w) => (
        <div key={w} className="h-4 animate-pulse rounded bg-[var(--pd-admin-app-bg)] motion-reduce:animate-none" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

/** One dataset as a table. `path` is its address under the admin API, such as "customers/<id>/records/milk". */
export function RecordTable<D>({ path, view }: Readonly<{ path: string; view: DatasetView<D> }>) {
  const { pick } = useAdminI18n();
  const f = useCustomerFormat();
  const { data, error, busy, more, retry } = useRecordPages<RecordPage>(path);
  const rows = data?.rows as RecordPage["rows"] | undefined;

  return (
    <AdminCard flush title={pick(view.title[0], view.title[1])}>
      {error && !rows ? (
        <div className="p-5">
          <AdminErrorState message={error} onRetry={retry} />
        </div>
      ) : !rows ? (
        <LoadingRows />
      ) : rows.length === 0 ? (
        <p className="px-6 py-8 text-center text-sm text-[var(--pd-admin-muted)]">{pick("এখনো কোনো তথ্য নেই", "Nothing here yet")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="pd-larkon-table-native min-w-full text-left text-sm">
            <thead className="bg-[var(--pd-admin-app-bg)]">
              <tr>
                {[pick(view.time[0], view.time[1]), ...view.columns.map((c) => pick(c.label[0], c.label[1]))].map((h) => (
                  <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 text-[0.8125rem] font-semibold text-[var(--pd-admin-app-fg)]">
                    {h}
                  </th>
                ))}
                {view.href ? <th scope="col"><span className="sr-only">{pick("খুলুন", "Open")}</span></th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--pd-admin-border)]">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-[var(--pd-admin-muted)]">{f.date(row.at, !view.dayOnly)}</td>
                  {view.columns.map((c) => (
                    <td key={c.key} className="max-w-xs px-4 py-2.5 text-[var(--pd-admin-app-fg)]">
                      <RecordCell row={row} column={c} />
                    </td>
                  ))}
                  {view.href ? (
                    <td className="px-4 py-2.5">
                      <Link href={view.href(row.id, row)} className="pd-larkon-action-btn pd-larkon-action-btn--primary" aria-label={pick("খুলুন", "Open")} title={pick("খুলুন", "Open")}>
                        <ArrowUpRight className="size-4" aria-hidden />
                      </Link>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows && error ? <AdminErrorState message={error} /> : null}
      {data?.next ? <MoreButton busy={busy} onClick={() => void more()} /> : null}
    </AdminCard>
  );
}

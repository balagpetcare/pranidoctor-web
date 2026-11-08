"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export type RemoteListFilter = {
  name: string;
  label: string;
  options: { value: string; label: string }[];
};

export type RemoteListColumn<T> = { header: string; cell: (row: T) => ReactNode };

/** Generic read-only server-paginated list (search + select filters + pagination). */
export function AdminRemoteList<T extends { id: string }>({
  endpoint,
  rowsKey,
  columns,
  filters = [],
  searchPlaceholder,
  emptyTitle,
}: Readonly<{
  endpoint: string;
  rowsKey: string;
  columns: RemoteListColumn<T>[];
  filters?: RemoteListFilter[];
  searchPlaceholder: string;
  emptyTitle: string;
}>) {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);
  const [rows, setRows] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(q.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        limit: String(pageSize),
        offset: String((page - 1) * pageSize),
      });
      if (debouncedQ) params.set("q", debouncedQ);
      for (const [k, v] of Object.entries(values)) if (v) params.set(k, v);
      const data = await readAdminJson<Record<string, unknown> & { meta: { total: number } }>(
        await adminFetch(`${endpoint}?${params.toString()}`),
      );
      if (id !== seq.current) return;
      setRows((data[rowsKey] as T[]) ?? []);
      setTotal(data.meta.total);
    } catch (e) {
      if (id !== seq.current) return;
      setError(e instanceof Error ? e.message : "তালিকা লোড করা যায়নি");
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [endpoint, rowsKey, page, pageSize, debouncedQ, values]);

  useEffect(() => {
    void load();
  }, [load]);

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
        className="h-9 min-w-[14rem] flex-1 rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 text-sm"
      />
      {filters.map((f) => (
        <select
          key={f.name}
          aria-label={f.label}
          value={values[f.name] ?? ""}
          onChange={(e) => {
            setValues((v) => ({ ...v, [f.name]: e.target.value }));
            setPage(1);
          }}
          className="h-9 rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-2 text-sm"
        >
          <option value="">{f.label}: সব</option>
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <AdminTable toolbar={toolbar}>
        {!error && rows.length > 0 ? (
          <>
            <thead className="bg-[#f9f7f7] dark:bg-zinc-900">
              <tr>
                {columns.map((c) => (
                  <th key={c.header} scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--pd-admin-muted)]">
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40">
                  {columns.map((c) => (
                    <td key={c.header} className="px-4 py-2.5 align-middle">
                      {c.cell(r)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </>
        ) : null}
      </AdminTable>
      {error ? (
        <AdminErrorState message={error} onRetry={() => void load()} />
      ) : loading && rows.length === 0 ? (
        <AdminLoadingState />
      ) : rows.length === 0 ? (
        <AdminEmptyState title={emptyTitle} />
      ) : null}
      {!error && total > 0 ? (
        <AdminPagination
          page={page}
          pageSize={pageSize}
          total={total}
          loading={loading}
          onPage={setPage}
          onPageSize={(s) => {
            setPageSize(s);
            setPage(1);
          }}
        />
      ) : null}
    </div>
  );
}

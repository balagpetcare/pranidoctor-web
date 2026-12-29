"use client";

import type { ReactNode } from "react";

import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import type { Paged } from "./shared";

type Props<T> = Readonly<{
  list: { data: Paged<T> | null; error: unknown; loading: boolean; reload: () => Promise<void> };
  caption: string;
  empty: string;
  headers: string[];
  row: (item: T) => ReactNode[];
  onPage: (page: number) => void;
}>;

/** One page of rows with its loading, error and empty states. */
export function PagedTable<T>({ list, caption, empty, headers, row, onPage }: Props<T>) {
  const { lang, pick } = useAdminI18n();
  const { data, error, loading, reload } = list;
  if (error) {
    return (
      <div className="p-6">
        <AdminErrorState
          message={adminErrorText(error, lang, pick("তালিকা লোড করা যায়নি।", "Could not load the list."))}
          onRetry={() => void reload()}
        />
      </div>
    );
  }
  if (!data) return <AdminLoadingState message={pick("তালিকা লোড হচ্ছে…", "Loading the list…")} />;
  if (data.items.length === 0) return <AdminEmptyState className="shadow-none" title={empty} />;
  return (
    <div aria-busy={loading} className={loading ? "opacity-60 transition-opacity" : undefined}>
      <AdminTable className="rounded-none shadow-none" caption={caption} headers={headers} rows={data.items.map(row)} />
      <AdminPagination
        page={data.page}
        pageSize={data.pageSize}
        total={data.total}
        loading={loading}
        pageSizes={[data.pageSize]}
        onPage={onPage}
        onPageSize={() => onPage(1)}
      />
    </div>
  );
}

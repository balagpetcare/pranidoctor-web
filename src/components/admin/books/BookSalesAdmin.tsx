"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminToast as toast } from "@/lib/admin/toast";
import { booksApi, type SalesData } from "@/lib/admin/books-api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const bnDigits = (n: number): string => String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯".charAt(Number(c)));
const taka = (n: number): string => `৳ ${bnDigits(Math.round(n))}`;

/** W08: real numbers only, amount per author, Excel download, and a clear empty state while sales are closed. */
export function BookSalesAdmin() {
  const { t, lang } = useAdminI18n();
  const [data, setData] = useState<SalesData | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setData(await booksApi.sales());
      } catch {
        toast.error(t("books.loadFailed"));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const orders = data?.orders.filter((o) => o.status === "PAID") ?? [];

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={t("books.sales.title")}
        description={t("books.sales.desc")}
        actions={
          <AdminActionButton variant="ghost" href="/api/admin/books/sales/export">
            <Download className="me-1 h-4 w-4" aria-hidden />
            {t("books.sales.download")}
          </AdminActionButton>
        }
      />

      {data && !data.salesOpen ? <AdminBadge variant="warning">{t("books.sales.closed")}</AdminBadge> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <AdminStatCard title={t("books.sales.total")} value={taka(data?.total.amountBdt ?? 0)} />
        <AdminStatCard title={t("books.sales.count")} value={bnDigits(data?.total.count ?? 0)} />
        <AdminStatCard title={t("books.sales.byAuthor")} value={bnDigits(data?.authors.length ?? 0)} />
      </div>

      <AdminCard title={t("books.sales.orders")}>
        {orders.length === 0 ? (
          <p className="text-sm text-[var(--pd-admin-muted)]">{t("books.sales.empty")}</p>
        ) : (
          <AdminTable
            caption={t("books.sales.orders")}
            headers={[t("books.sales.orderNo"), t("books.sales.book"), t("books.sales.amount"), t("books.sales.date")]}
            rows={orders.map((o) => [o.orderNo, o.book.titleBn, taka(o.priceBdt), new Date(o.placedAt).toLocaleString()])}
          />
        )}
      </AdminCard>

      <AdminCard title={t("books.sales.byAuthor")}>
        {data && data.authors.length > 0 ? (
          <AdminTable
            caption={t("books.sales.byAuthor")}
            headers={[t("books.sales.book"), t("books.authors.ownerType"), t("books.authors.share"), t("books.sales.amount"), t("books.authors.document")]}
            rows={data.authors.map((a) => [a.bookId.slice(0, 8), a.ownerType, a.sharePercent === null ? "—" : `${bnDigits(a.sharePercent)}%`, taka(a.amountBdt), a.documentName ?? "—"])}
          />
        ) : (
          <p className="text-sm text-[var(--pd-admin-muted)]">{t("books.sales.empty")}</p>
        )}
      </AdminCard>
    </div>
  );
}

"use client";

import { BookOpen, FileText, Library, Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { adminToast as toast } from "@/lib/admin/toast";
import { booksApi, type BookRow, type BookStatus, type SubjectRow } from "@/lib/admin/books-api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const STATUS_VARIANT: Record<BookStatus, "default" | "info" | "success" | "warning" | "neutral"> = {
  DRAFT: "warning",
  READY: "info",
  PUBLISHED: "success",
  HIDDEN: "neutral",
  ARCHIVED: "default",
};

const bnDigits = (n: number | string | null): string =>
  n === null ? "—" : String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯".charAt(Number(c)));

const field = "rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm";

export function BooksAdminList() {
  const { t, lang } = useAdminI18n();
  const [rows, setRows] = useState<BookRow[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [subject, setSubject] = useState("");
  const [sort, setSort] = useState("new");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await booksApi.list({ q, status, subject, sort, page, pageSize });
      setRows(data.items);
      setSubjects(data.subjects);
      setCounts(data.counts);
      setTotal(data.total);
    } catch {
      toast.error(t("books.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [q, status, subject, sort, page, pageSize, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const title = (book: BookRow) => (lang === "bn" ? book.titleBn : (book.titleEn || book.titleBn));

  const act = async (book: BookRow, action: "publish" | "hide" | "archive") => {
    const confirmText =
      action === "publish"
        ? `${t("books.action.publish")}: ${book.titleBn}?`
        : `${action === "hide" ? t("books.action.hide") : t("books.action.archive")}: ${book.titleBn}?`;
    if (!(await adminConfirm(confirmText))) return;
    setBusy(book.id);
    try {
      await booksApi.status(book.id, action);
      toast.success(`${book.titleBn}: ${t(`books.status.${action === "hide" ? "HIDDEN" : action === "archive" ? "ARCHIVED" : "PUBLISHED"}`)}`);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
    } finally {
      setBusy(null);
    }
  };

  const remove = async (book: BookRow) => {
    if (!(await adminConfirm(`${t("books.action.delete")}: ${book.titleBn}?`))) return;
    setBusy(book.id);
    try {
      await booksApi.remove(book.id);
      toast.success(`${book.titleBn}: ${t("books.status.DRAFT")} → —`);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
    } finally {
      setBusy(null);
    }
  };

  const stats = useMemo(
    () => [
      { key: "all" as const, value: counts["all"] ?? 0, tone: "orange" as const, icon: Library },
      { key: "draft" as const, value: counts["DRAFT"] ?? 0, tone: "yellow" as const, icon: FileText },
      { key: "published" as const, value: counts["PUBLISHED"] ?? 0, tone: "green" as const, icon: BookOpen },
      { key: "hidden" as const, value: counts["HIDDEN"] ?? 0, tone: "blue" as const, icon: Search },
    ],
    [counts],
  );

  const headers = [
    t("books.col.book"),
    t("books.col.author"),
    t("books.col.subjects"),
    t("books.col.pages"),
    t("books.col.price"),
    t("books.col.status"),
    t("books.col.actions"),
  ];

  const tableRows = rows.map((book) => [
    <div key="t" className="min-w-0">
      <Link className="font-semibold text-[var(--pd-admin-primary)] hover:underline" href={`/admin/books/${book.id}`}>
        {title(book)}
      </Link>
      <p className="truncate text-xs text-[var(--pd-admin-muted)]">{book.slug}</p>
    </div>,
    book.author ?? "—",
    book.subjects.map((s) => s.nameBn).join(", ") || "—",
    bnDigits(book.pageCount),
    book.access === "FREE" ? t("books.access.free") : book.priceBdt === null ? t("books.field.priceUnset") : `৳ ${bnDigits(book.priceBdt)}`,
    <AdminBadge key="s" variant={STATUS_VARIANT[book.status]}>{t(`books.status.${book.status}`)}</AdminBadge>,
    <div key="a" className="flex flex-wrap gap-1">
      <AdminActionButton variant="ghost" href={`/admin/books/${book.id}`}>{t("books.action.edit")}</AdminActionButton>
      {book.status !== "PUBLISHED" ? (
        <AdminActionButton variant="ghost" disabled={busy === book.id} onClick={() => void act(book, "publish")}>
          {t("books.action.publish")}
        </AdminActionButton>
      ) : (
        <AdminActionButton variant="ghost" disabled={busy === book.id} onClick={() => void act(book, "hide")}>
          {t("books.action.hide")}
        </AdminActionButton>
      )}
      {book.status !== "ARCHIVED" ? (
        <AdminActionButton variant="ghost" disabled={busy === book.id} onClick={() => void act(book, "archive")}>
          {t("books.action.archive")}
        </AdminActionButton>
      ) : null}
      {book.status === "DRAFT" ? (
        <AdminActionButton variant="ghost" disabled={busy === book.id} onClick={() => void remove(book)}>
          {t("books.action.delete")}
        </AdminActionButton>
      ) : null}
    </div>,
  ]);

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={t("books.title")}
        description={t("books.desc")}
        actions={<AdminActionButton href="/admin/books/new">{t("books.new.title")}</AdminActionButton>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <AdminStatCard key={s.key} title={t(`books.stat.${s.key}`)} value={bnDigits(s.value)} icon={s.icon} tone={s.tone} />
        ))}
      </div>

      <AdminCard
        title={t("books.title")}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input aria-label={t("books.search")} className={field} placeholder={t("books.search")} value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} />
            <select aria-label={t("books.filter.subject")} className={field} value={subject} onChange={(e) => { setPage(1); setSubject(e.target.value); }}>
              <option value="">{t("books.filter.allSubjects")}</option>
              {subjects.filter((s) => s.active).map((s) => (
                <option key={s.id} value={s.slug}>{s.nameBn}</option>
              ))}
            </select>
            <select aria-label={t("books.filter.status")} className={field} value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
              <option value="">{t("books.filter.allStatuses")}</option>
              {(["DRAFT", "READY", "PUBLISHED", "HIDDEN", "ARCHIVED"] as BookStatus[]).map((s) => (
                <option key={s} value={s}>{t(`books.status.${s}`)}</option>
              ))}
            </select>
            <select aria-label={t("books.sort")} className={field} value={sort} onChange={(e) => { setPage(1); setSort(e.target.value); }}>
              <option value="new">{t("books.sort.new")}</option>
              <option value="old">{t("books.sort.old")}</option>
              <option value="name">{t("books.sort.name")}</option>
            </select>
          </div>
        }
      >
        {loading ? (
          <AdminLoadingState />
        ) : rows.length === 0 ? (
          <AdminEmptyState title={t("books.empty")} description={t("books.emptyHint")} action={<AdminActionButton href="/admin/books/new">{t("books.new.title")}</AdminActionButton>} />
        ) : (
          <>
            <AdminTable caption={t("books.title")} headers={headers} rows={tableRows} />
            <AdminPagination page={page} pageSize={pageSize} total={total} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
          </>
        )}
      </AdminCard>
    </div>
  );
}

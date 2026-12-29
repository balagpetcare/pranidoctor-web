"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { adminToast as toast } from "@/lib/admin/toast";
import { booksApi, type BookDetail, type TocRow } from "@/lib/admin/books-api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const cell = "w-full rounded border border-[var(--pd-admin-border)] bg-transparent px-1 py-0.5 text-sm";

const bnDigits = (n: number | null): string => (n === null ? "" : String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯".charAt(Number(c))));

/** W05: printed page, pdf page, sample and emergency, beside the page itself. */
export function BookTocTab({ detail, reload, fileId }: { detail: BookDetail; reload: () => Promise<void>; fileId?: string | null }) {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<TocRow[]>(detail.toc);
  const [offset, setOffset] = useState("0");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const activeFileId = fileId ?? detail.currentFile?.id ?? null;
  const firstMapped = rows.find((r) => r.printedPage !== null);

  const change = (id: string, key: keyof TocRow, value: unknown) =>
    setRows((list) => list.map((r) => (r.id === id ? { ...r, [key]: value } : r)));

  const save = async (extra: Record<string, unknown> = {}) => {
    setBusy(true);
    try {
      const result = await booksApi.saveToc(detail.book.id, {
        fileId: activeFileId,
        entries: rows.map((r, index) => ({ ...r, sortOrder: index })),
        ...extra,
      });
      setRows(result.toc);
      toast.success(t("books.toc.saved"));
      await reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <AdminCard
        title={t("books.toc.title")}
        subtitle={t("books.toc.offset")}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input aria-label={t("books.toc.offset")} className="w-20 rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-2 py-1 text-sm" value={offset} onChange={(e) => setOffset(e.target.value)} inputMode="numeric" />
            {/* P9: shows what the offset will do to the first mapped chapter before it is saved. */}
            {firstMapped ? (
              <span className="text-xs text-[var(--pd-admin-muted)]">
                {t("books.toc.printed")} {bnDigits(firstMapped.printedPage)} → {bnDigits((firstMapped.printedPage ?? 0) + (Number(offset) || 0))}
              </span>
            ) : null}
            <AdminActionButton
              variant="ghost"
             
              disabled={busy}
              onClick={() => void save({ offset: Number(offset) || 0, applyTo: rows.filter((r) => r.printedPage !== null).map((r) => r.id) })}
            >
              {t("books.toc.applyOffset")}
            </AdminActionButton>
            <AdminActionButton
              variant="ghost"
             
              disabled={busy}
              onClick={() =>
                setRows([
                  ...rows,
                  { id: `new-${Date.now()}`, parentId: null, sortOrder: rows.length, chapterLabel: null, title: "", printedPage: null, pdfPage: null, isSample: false, isEmergency: false },
                ])
              }
            >
              {t("books.toc.add")}
            </AdminActionButton>
            <AdminActionButton disabled={busy} onClick={() => void save()}>{t("books.action.save")}</AdminActionButton>
          </div>
        }
      >
        <div className="max-h-[70vh] space-y-1 overflow-auto text-sm">
          <div className="grid grid-cols-[150px_minmax(0,1fr)_64px_64px_44px_44px_60px] gap-1 text-xs font-semibold text-[var(--pd-admin-muted)]">
            <span>{t("books.toc.chapter")}</span>
            <span>{t("books.toc.titleCol")}</span>
            <span>{t("books.toc.printed")}</span>
            <span>{t("books.toc.pdfPage")}</span>
            <span>{t("books.toc.sample")}</span>
            <span>{t("books.toc.emergency")}</span>
            <span />
          </div>
          {rows.map((row, index) => (
            <div key={row.id} className="grid grid-cols-[150px_minmax(0,1fr)_64px_64px_44px_44px_60px] items-center gap-1">
              <input aria-label={t("books.toc.chapter")} className={cell} value={row.chapterLabel ?? ""} onChange={(e) => change(row.id, "chapterLabel", e.target.value)} />
              <input aria-label={t("books.toc.titleCol")} className={cell} value={row.title} onChange={(e) => change(row.id, "title", e.target.value)} />
              <input aria-label={t("books.toc.printed")} className={cell} inputMode="numeric" value={row.printedPage === null ? "" : String(row.printedPage)} onChange={(e) => change(row.id, "printedPage", e.target.value === "" ? null : Number(e.target.value))} />
              <input aria-label={t("books.toc.pdfPage")} className={cell} inputMode="numeric" value={row.pdfPage === null ? "" : String(row.pdfPage)} onChange={(e) => change(row.id, "pdfPage", e.target.value === "" ? null : Number(e.target.value))} />
              <input aria-label={t("books.toc.sample")} type="checkbox" checked={row.isSample} onChange={(e) => change(row.id, "isSample", e.target.checked)} />
              <input aria-label={t("books.toc.emergency")} type="checkbox" checked={row.isEmergency} onChange={(e) => change(row.id, "isEmergency", e.target.checked)} />
              <span className="flex gap-1">
                <button type="button" title={t("books.toc.openPage")} className="px-1 text-xs underline" onClick={() => row.pdfPage && setPage(row.pdfPage)}>
                  {bnDigits(row.pdfPage)}
                </button>
                <button
                  type="button"
                  title={t("books.toc.moveUp")}
                  disabled={index === 0}
                  className="px-1 text-xs"
                  onClick={() => {
                    const next = [...rows];
                    [next[index - 1], next[index]] = [next[index]!, next[index - 1]!];
                    setRows(next);
                  }}
                >
                  ↑
                </button>
                <button
                  type="button"
                  title={t("books.toc.remove")}
                  className="px-1 text-xs text-[#dc2626]"
                  onClick={async () => {
                    if (row.id.startsWith("new-")) {
                      setRows(rows.filter((r) => r.id !== row.id));
                      return;
                    }
                    await save({ deleteIds: [row.id] });
                  }}
                >
                  ✕
                </button>
              </span>
            </div>
          ))}
        </div>
      </AdminCard>

      <AdminCard title={`${t("books.toc.pdfPage")} ${bnDigits(page)}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt={`${t("books.toc.pdfPage")} ${bnDigits(page)}`} className="w-full rounded-lg border border-[var(--pd-admin-border)]" src={booksApi.pageImageUrl(detail.book.id, page, activeFileId)} />
      </AdminCard>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { adminToast as toast } from "@/lib/admin/toast";
import { booksApi, type BookDetail } from "@/lib/admin/books-api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const bnDigits = (n: number | null): string => (n === null ? "—" : String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯".charAt(Number(c))));

/** W04 and B3: steps, issues with the action that solves them, page picture and the text beside it. */
export function BookPdfTab({ detail, reload, fileId }: { detail: BookDetail; reload: () => Promise<void>; fileId?: string | null }) {
  const { t } = useAdminI18n();
  const [page, setPage] = useState(1);
  const [text, setText] = useState("");
  const [source, setSource] = useState("NONE");
  const [emptyPages, setEmptyPages] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  // P3: every preview/text/approve call is tied to the one selected file, not to whatever is current.
  const file = (fileId ? detail.files.find((f) => f.id === fileId) : null) ?? detail.currentFile;

  const loadText = useCallback(
    async (target: number) => {
      if (!file) return;
      try {
        const row = await booksApi.pageText(detail.book.id, target, file.id);
        setText(row.text);
        setSource(row.source);
      } catch {
        setText("");
        setSource("NONE");
      }
    },
    [detail.book.id, file],
  );

  useEffect(() => {
    void loadText(page);
  }, [page, loadText]);

  useEffect(() => {
    void booksApi.problemPages(detail.book.id, file?.id).then((p) => setEmptyPages(p.emptyPages)).catch(() => setEmptyPages([]));
  }, [detail.book.id, detail.textStatus, file?.id]);

  if (!file) {
    return (
      <AdminCard title={t("books.tab.pdf")}>
        <p className="text-sm text-[var(--pd-admin-muted)]">{t("books.action.upload")}</p>
      </AdminCard>
    );
  }

  const total = Math.max(1, file.pageCount);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-5">
        <AdminCard title={t("books.tab.pdf")} subtitle={`${file.status} · ${bnDigits(file.progress)}%`}>
          <ul className="space-y-2 text-sm">
            <li>{t("books.upload.version").replace("{version}", bnDigits(file.version))} · {bnDigits(file.pageCount)} {t("books.col.pages")}</li>
            {file.error ? <li className="text-[#dc2626]">{file.error}</li> : null}
            <li className="flex gap-2">
              <AdminActionButton
                variant="ghost"
               
                disabled={busy || file.status === "PREPARING"}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await booksApi.prepare(file.id);
                    toast.success(t("books.action.prepare"));
                    await reload();
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {t("books.action.prepare")}
              </AdminActionButton>
            </li>
          </ul>
        </AdminCard>

        <AdminCard title={t("books.checklist.title")}>
          {detail.issues.length === 0 ? (
            <p className="text-sm text-[var(--pd-admin-muted)]">{t("books.issue.none")}</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {detail.issues.map((issue) => (
                <li key={issue.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--pd-admin-border)] px-3 py-2">
                  <span className="min-w-0">
                    <AdminBadge variant={issue.severity === "BLOCKER" ? "danger" : "warning"}>
                      {issue.severity === "BLOCKER" ? t("books.issue.blocker") : t("books.issue.warning")}
                    </AdminBadge>{" "}
                    {issue.message}
                    {issue.pdfPage ? ` · ${t("books.toc.pdfPage")} ${bnDigits(issue.pdfPage)}` : ""}
                  </span>
                  {issue.severity === "WARNING" && !issue.acceptedAt ? (
                    <AdminActionButton
                      variant="ghost"
                     
                      onClick={async () => {
                        const note = await adminPrompt(t("books.issue.accept"));
                        if (!note) return;
                        try {
                          await booksApi.acceptIssue(detail.book.id, issue.id, note);
                          await reload();
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
                        }
                      }}
                    >
                      {t("books.issue.accept")}
                    </AdminActionButton>
                  ) : issue.acceptedAt ? (
                    <AdminBadge variant="success">✓</AdminBadge>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>

      <AdminCard title={t("books.text.title")} subtitle={t("books.text.desc")}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <AdminActionButton variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</AdminActionButton>
            <span className="text-sm">{bnDigits(page)} / {bnDigits(total)}</span>
            <AdminActionButton variant="ghost" disabled={page >= total} onClick={() => setPage(page + 1)}>›</AdminActionButton>
            <span className="text-xs text-[var(--pd-admin-muted)]">{t("books.text.source").replace("{source}", source)}</span>
          </div>
          {emptyPages.length ? (
            <p className="text-xs text-[var(--pd-admin-muted)]">
              {t("books.text.emptyPages").replace("{pages}", emptyPages.slice(0, 20).map((p) => bnDigits(p)).join(", "))}
            </p>
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt={`${t("books.toc.pdfPage")} ${bnDigits(page)}`}
            className="w-full rounded-lg border border-[var(--pd-admin-border)]"
            src={booksApi.pageImageUrl(detail.book.id, page, file.id)}
          />
          <textarea
            aria-label={t("books.text.title")}
            className="w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent p-2 text-sm"
            rows={10}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <AdminActionButton
              variant="ghost"
             
              onClick={async () => {
                try {
                  await booksApi.savePageText(detail.book.id, page, text, file.id);
                  toast.success(t("books.text.saved"));
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
                }
              }}
            >
              {t("books.action.save")}
            </AdminActionButton>
            <AdminActionButton
             
              onClick={async () => {
                try {
                  await booksApi.approveText(detail.book.id, file.id);
                  toast.success(t("books.text.approved"));
                  await reload();
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
                }
              }}
            >
              {t("books.action.approveText")}
            </AdminActionButton>
          </div>
        </div>
      </AdminCard>
    </div>
  );
}

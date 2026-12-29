"use client";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { adminToast as toast } from "@/lib/admin/toast";
import { booksApi, type BookDetail } from "@/lib/admin/books-api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const bnDigits = (n: number): string => String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯".charAt(Number(c)));

export function BookReviewsTab({ detail, reload }: { detail: BookDetail; reload: () => Promise<void> }) {
  const { t } = useAdminI18n();
  const hide = async (reviewId: string, hidden: boolean) => {
    const reason = hidden ? await adminPrompt(t("books.issue.accept")) : "";
    if (reason === null) return;
    try {
      await booksApi.setReviewHidden(detail.book.id, reviewId, hidden, reason);
      await reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
    }
  };

  const rows = detail.reviews.map((r) => [
    "★".repeat(r.stars),
    r.text ?? "—",
    r.hidden ? <AdminBadge key="h" variant="neutral">{t("books.action.hide")}</AdminBadge> : <AdminBadge key="v" variant="success">✓</AdminBadge>,
    <AdminActionButton key="a" variant="ghost" onClick={() => void hide(r.id, !r.hidden)}>
      {r.hidden ? t("books.action.open") : t("books.action.hide")}
    </AdminActionButton>,
  ]);

  return (
    <AdminCard title={t("books.tab.reviews")}>
      {detail.reviews.length === 0 ? (
        <p className="text-sm text-[var(--pd-admin-muted)]">—</p>
      ) : (
        <AdminTable
          caption={t("books.tab.reviews")}
          headers={[t("books.sales.amount"), t("books.tab.reviews"), t("books.col.status"), t("books.col.actions")]}
          rows={rows}
        />
      )}
    </AdminCard>
  );
}

export function BookHistoryTab({ detail, reload }: { detail: BookDetail; reload: () => Promise<void> }) {
  const { t } = useAdminI18n();
  const versionRows = detail.files.map((f) => [
    bnDigits(f.version),
    f.status,
    bnDigits(f.pageCount),
    new Date(f.createdAt).toLocaleString(),
    f.status === "READY" ? (
      <AdminActionButton
        key="u"
        variant="ghost"
       
        onClick={async () => {
          try {
            await booksApi.useVersion(detail.book.id, f.version);
            toast.success(`${t("books.upload.version").replace("{version}", bnDigits(f.version))}`);
            await reload();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
          }
        }}
      >
        {t("books.action.open")}
      </AdminActionButton>
    ) : "—",
  ]);

  const changeRows = detail.changes.map((c) => [new Date(c.createdAt).toLocaleString(), c.action, c.actorId ?? "—"]);

  return (
    <div className="space-y-5">
      <AdminCard title={t("books.upload.version").replace("{version}", "")}>
        <AdminTable caption={t("books.tab.history")} headers={["#", t("books.col.status"), t("books.col.pages"), t("books.sales.date"), t("books.col.actions")]} rows={versionRows} />
      </AdminCard>
      <AdminCard title={t("books.tab.history")}>
        <AdminTable caption={t("books.tab.history")} headers={[t("books.sales.date"), t("books.col.actions"), "ID"]} rows={changeRows} />
      </AdminCard>
    </div>
  );
}

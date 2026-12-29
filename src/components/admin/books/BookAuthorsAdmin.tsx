"use client";

import { useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminToast as toast } from "@/lib/admin/toast";
import { booksApi, type AuthorRow, type RightsRow } from "@/lib/admin/books-api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const field = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-2 py-1 text-sm";

/** W07: authors, their rights documents, share and valid dates, with a warning before a permission ends. */
export function BookAuthorsAdmin() {
  const { t, lang } = useAdminI18n();
  const [items, setItems] = useState<AuthorRow[]>([]);
  const [rights, setRights] = useState<RightsRow[]>([]);
  const [endingSoon, setEndingSoon] = useState<RightsRow[]>([]);
  const [draft, setDraft] = useState({ nameBn: "", nameEn: "", title: "", degree: "", photoUrl: "", bio: "", doctorId: "" });

  const load = async () => {
    try {
      const data = await booksApi.authors();
      setItems(data.items);
      setRights(data.rights);
      setEndingSoon(data.rightsEndingSoon);
    } catch {
      toast.error(t("books.loadFailed"));
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const authorRows = items.map((row) => [
    <input key="n" aria-label={t("books.authors.name")} className={field} value={row.nameBn} onChange={(e) => setItems(items.map((x) => (x.id === row.id ? { ...x, nameBn: e.target.value } : x)))} />,
    <input key="e" aria-label={t("books.authors.nameEn")} className={field} value={row.nameEn ?? ""} onChange={(e) => setItems(items.map((x) => (x.id === row.id ? { ...x, nameEn: e.target.value } : x)))} />,
    <input key="r" aria-label={t("books.authors.role")} className={field} value={row.title ?? ""} onChange={(e) => setItems(items.map((x) => (x.id === row.id ? { ...x, title: e.target.value } : x)))} />,
    <input key="d" aria-label={t("books.authors.degree")} className={field} value={row.degree ?? ""} onChange={(e) => setItems(items.map((x) => (x.id === row.id ? { ...x, degree: e.target.value } : x)))} />,
    <input key="p" aria-label={t("books.authors.photo")} className={field} value={row.photoUrl ?? ""} onChange={(e) => setItems(items.map((x) => (x.id === row.id ? { ...x, photoUrl: e.target.value } : x)))} />,
    (row.books ?? []).map((b) => b.book.titleBn).join(", ") || "—",
    <AdminActionButton
      key="s"
      variant="ghost"
     
      onClick={async () => {
        try {
          await booksApi.saveAuthor(
            { nameBn: row.nameBn, nameEn: row.nameEn, title: row.title, degree: row.degree, photoUrl: row.photoUrl, bio: row.bio, doctorId: row.doctorId },
            row.id,
          );
          await load();
        } catch (error) {
          toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
        }
      }}
    >
      {t("books.action.save")}
    </AdminActionButton>,
  ]);

  const rightsRows = rights.map((row) => [
    row.bookId.slice(0, 8),
    row.ownerType,
    row.documentName ?? "—",
    row.authorSharePercent === null ? "—" : `${row.authorSharePercent}%`,
    row.validTo ? new Date(row.validTo).toLocaleDateString() : "—",
    <AdminBadge key="s" variant={endingSoon.some((r) => r.id === row.id) ? "warning" : row.status === "ACTIVE" ? "success" : "neutral"}>{row.status}</AdminBadge>,
  ]);

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={t("books.authors.title")}
        description={t("books.authors.desc")}
        actions={endingSoon.length ? <AdminBadge variant="warning">{t("books.authors.endingSoon").replace("{count}", String(endingSoon.length))}</AdminBadge> : undefined}
      />

      <AdminCard title={t("books.authors.add")}>
        <div className="grid gap-2 sm:grid-cols-4">
          <input aria-label={t("books.authors.name")} className={field} placeholder={t("books.authors.name")} value={draft.nameBn} onChange={(e) => setDraft({ ...draft, nameBn: e.target.value })} />
          <input aria-label={t("books.authors.nameEn")} className={field} placeholder={t("books.authors.nameEn")} value={draft.nameEn} onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })} />
          <input aria-label={t("books.authors.role")} className={field} placeholder={t("books.authors.role")} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <input aria-label={t("books.authors.degree")} className={field} placeholder={t("books.authors.degree")} value={draft.degree} onChange={(e) => setDraft({ ...draft, degree: e.target.value })} />
          <input aria-label={t("books.authors.photo")} className={field} placeholder={t("books.authors.photo")} value={draft.photoUrl} onChange={(e) => setDraft({ ...draft, photoUrl: e.target.value })} />
          <input aria-label={t("books.authors.doctorId")} className={field} placeholder={t("books.authors.doctorId")} value={draft.doctorId} onChange={(e) => setDraft({ ...draft, doctorId: e.target.value })} />
          <input aria-label={t("books.authors.bio")} className={field} placeholder={t("books.authors.bio")} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
          <AdminActionButton
            onClick={async () => {
              if (!draft.nameBn.trim()) return;
              try {
                await booksApi.saveAuthor(draft);
                setDraft({ nameBn: "", nameEn: "", title: "", degree: "", photoUrl: "", bio: "", doctorId: "" });
                await load();
              } catch (error) {
                toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
              }
            }}
          >
            {t("books.action.add")}
          </AdminActionButton>
        </div>
      </AdminCard>

      <AdminCard title={t("books.authors.title")}>
        <AdminTable
          caption={t("books.authors.title")}
          headers={[t("books.authors.name"), t("books.authors.nameEn"), t("books.authors.role"), t("books.authors.degree"), t("books.authors.photo"), t("books.authors.books"), t("books.col.actions")]}
          rows={authorRows}
        />
      </AdminCard>

      <AdminCard title={t("books.authors.rights")}>
        <AdminTable
          caption={t("books.authors.rights")}
          headers={[t("books.sales.book"), t("books.authors.ownerType"), t("books.authors.document"), t("books.authors.share"), t("books.authors.validTo"), t("books.col.status")]}
          rows={rightsRows}
        />
      </AdminCard>
    </div>
  );
}

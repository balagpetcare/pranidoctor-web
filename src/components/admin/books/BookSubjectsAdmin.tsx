"use client";

import { useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { adminToast as toast } from "@/lib/admin/toast";
import { booksApi, type SubjectRow } from "@/lib/admin/books-api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const field = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-2 py-1 text-sm";
const bnDigits = (n: number): string => String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯".charAt(Number(c)));

/** W06: add, change, picture, order, switch off. */
export function BookSubjectsAdmin() {
  const { t, lang } = useAdminI18n();
  const [items, setItems] = useState<SubjectRow[]>([]);
  const [draft, setDraft] = useState({ nameBn: "", nameEn: "", kind: "ANIMAL", pictureUrl: "" });

  const load = async () => {
    try {
      const data = await booksApi.subjects();
      setItems(data.items);
    } catch {
      toast.error(t("books.loadFailed"));
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async (row: SubjectRow) => {
    try {
      await booksApi.saveSubject(
        {
          nameBn: row.nameBn,
          nameEn: row.nameEn,
          kind: row.kind,
          pictureUrl: row.pictureUrl,
          sortOrder: row.sortOrder,
          active: row.active,
        },
        row.id,
      );
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
    }
  };

  const rows = items.map((row, index) => [
    <input key="n" aria-label={t("books.subjects.name")} className={field} value={row.nameBn} onChange={(e) => setItems(items.map((x) => (x.id === row.id ? { ...x, nameBn: e.target.value } : x)))} />,
    <input key="e" aria-label={t("books.subjects.nameEn")} className={field} value={row.nameEn ?? ""} onChange={(e) => setItems(items.map((x) => (x.id === row.id ? { ...x, nameEn: e.target.value } : x)))} />,
    <select key="k" aria-label={t("books.subjects.kind")} className={field} value={row.kind} onChange={(e) => setItems(items.map((x) => (x.id === row.id ? { ...x, kind: e.target.value as SubjectRow["kind"] } : x)))}>
      <option value="ANIMAL">{t("books.subjects.kindAnimal")}</option>
      <option value="TOPIC">{t("books.subjects.kindTopic")}</option>
    </select>,
    <input key="p" aria-label={t("books.subjects.picture")} className={field} value={row.pictureUrl ?? ""} onChange={(e) => setItems(items.map((x) => (x.id === row.id ? { ...x, pictureUrl: e.target.value } : x)))} />,
    <input
      key="o"
      aria-label={t("books.field.sortOrder")}
      className={field}
      inputMode="numeric"
      value={String(row.sortOrder)}
      onChange={(e) => setItems(items.map((x) => (x.id === row.id ? { ...x, sortOrder: Number(e.target.value) || 0 } : x)))}
    />,
    <label key="a" className="flex items-center gap-1 text-xs">
      <input type="checkbox" checked={row.active} onChange={(e) => setItems(items.map((x) => (x.id === row.id ? { ...x, active: e.target.checked } : x)))} />
      {t("books.subjects.active")}
    </label>,
    <span key="b">{bnDigits(row._count?.books ?? 0)}</span>,
    <span key="x" className="flex gap-1">
      <AdminActionButton variant="ghost" onClick={() => void save(row)}>{t("books.action.save")}</AdminActionButton>
      <AdminActionButton
        variant="ghost"
       
        onClick={async () => {
          if (!(await adminConfirm(t("books.action.delete")))) return;
          try {
            await booksApi.removeSubject(row.id);
            await load();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
          }
        }}
      >
        {t("books.action.delete")}
      </AdminActionButton>
    </span>,
  ]);

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader title={t("books.subjects.title")} description={t("books.subjects.desc")} />
      <AdminCard title={t("books.subjects.add")}>
        <div className="grid gap-2 sm:grid-cols-5">
          <input aria-label={t("books.subjects.name")} className={field} placeholder={t("books.subjects.name")} value={draft.nameBn} onChange={(e) => setDraft({ ...draft, nameBn: e.target.value })} />
          <input aria-label={t("books.subjects.nameEn")} className={field} placeholder={t("books.subjects.nameEn")} value={draft.nameEn} onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })} />
          <select aria-label={t("books.subjects.kind")} className={field} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>
            <option value="ANIMAL">{t("books.subjects.kindAnimal")}</option>
            <option value="TOPIC">{t("books.subjects.kindTopic")}</option>
          </select>
          <input aria-label={t("books.subjects.picture")} className={field} placeholder={t("books.subjects.picture")} value={draft.pictureUrl} onChange={(e) => setDraft({ ...draft, pictureUrl: e.target.value })} />
          <AdminActionButton
            onClick={async () => {
              if (!draft.nameBn.trim()) return;
              try {
                await booksApi.saveSubject({ ...draft, sortOrder: items.length, active: true });
                setDraft({ nameBn: "", nameEn: "", kind: "ANIMAL", pictureUrl: "" });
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
      <AdminCard title={t("books.subjects.title")}>
        <AdminTable
          caption={t("books.subjects.title")}
          headers={[t("books.subjects.name"), t("books.subjects.nameEn"), t("books.subjects.kind"), t("books.subjects.picture"), t("books.field.sortOrder"), t("books.subjects.active"), t("books.subjects.books"), t("books.col.actions")]}
          rows={rows}
        />
        {items.length === 0 ? <AdminBadge variant="neutral">—</AdminBadge> : null}
      </AdminCard>
    </div>
  );
}

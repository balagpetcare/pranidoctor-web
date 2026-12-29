"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminToast as toast } from "@/lib/admin/toast";
import { booksApi, uploadPdf, type AuthorRow, type SubjectRow } from "@/lib/admin/books-api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const field = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm";
const labelOf = "mb-1 block text-xs font-semibold text-[var(--pd-admin-muted)]";

export function BookNewAdmin() {
  const { t, lang } = useAdminI18n();
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [authors, setAuthors] = useState<AuthorRow[]>([]);
  const [form, setForm] = useState({
    titleBn: "",
    titleEn: "",
    subtitle: "",
    description: "",
    language: "bn",
    access: "FREE",
    priceBdt: "",
    coverUrl: "",
  });
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [authorIds, setAuthorIds] = useState<string[]>([]);
  const [progress, setProgress] = useState<{ percent: number; state: "idle" | "running" | "done" }>({ percent: 0, state: "idle" });
  const [saving, setSaving] = useState(false);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [s, a] = await Promise.all([booksApi.subjects(), booksApi.authors()]);
        setSubjects(s.items.filter((x) => x.active));
        setAuthors(a.items);
      } catch {
        toast.error(t("books.loadFailed"));
      }
    })();
  }, [t]);

  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const toggle = (list: string[], id: string, apply: (next: string[]) => void) =>
    apply(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const save = async () => {
    if (!form.titleBn.trim()) {
      toast.error(t("books.field.titleBn"));
      return;
    }
    setSaving(true);
    try {
      const created = await booksApi.create({
        titleBn: form.titleBn,
        titleEn: form.titleEn,
        subtitle: form.subtitle,
        description: form.description,
        language: form.language,
        access: form.access,
        priceBdt: form.access === "PAID" && form.priceBdt ? Number(form.priceBdt) : null,
        coverUrl: form.coverUrl || undefined,
        authorIds,
        subjectIds,
      });
      const file = fileInput.current?.files?.[0];
      if (file) {
        abort.current = new AbortController();
        setProgress({ percent: 0, state: "running" });
        await uploadPdf(created.id, file, (percent, state) => setProgress({ percent, state }), { signal: abort.current.signal });
        toast.success(t("books.upload.done").replace("{pages}", "—"));
      } else {
        toast.success(t("books.action.saveDraft"));
      }
      router.push(`/admin/books/${created.id}`);
    } catch (error) {
      if (error instanceof Error && error.message === "cancelled") toast.info(t("books.upload.cancel"));
      else toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={t("books.new.title")}
        description={t("books.new.desc")}
        actions={
          <>
            <AdminActionButton variant="ghost" href="/admin/books">{t("books.action.back")}</AdminActionButton>
            <AdminActionButton disabled={saving} onClick={() => void save()}>{t("books.action.saveDraft")}</AdminActionButton>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminCard title={t("books.tab.info")}>
          <div className="space-y-3">
            <div>
              <label className={labelOf} htmlFor="book-titleBn">{t("books.field.titleBn")}</label>
              <input id="book-titleBn" className={field} value={form.titleBn} onChange={(e) => set("titleBn", e.target.value)} />
            </div>
            <div>
              <label className={labelOf} htmlFor="book-titleEn">{t("books.field.titleEn")}</label>
              <input id="book-titleEn" className={field} value={form.titleEn} onChange={(e) => set("titleEn", e.target.value)} />
            </div>
            <div>
              <label className={labelOf} htmlFor="book-subtitle">{t("books.field.subtitle")}</label>
              <input id="book-subtitle" className={field} value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} />
            </div>
            <div>
              <label className={labelOf} htmlFor="book-desc">{t("books.field.description")}</label>
              <textarea id="book-desc" className={field} rows={6} value={form.description} onChange={(e) => set("description", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelOf} htmlFor="book-lang">{t("books.field.language")}</label>
                <select id="book-lang" className={field} value={form.language} onChange={(e) => set("language", e.target.value)}>
                  <option value="bn">বাংলা</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div>
                <label className={labelOf} htmlFor="book-access">{t("books.field.access")}</label>
                <select id="book-access" className={field} value={form.access} onChange={(e) => set("access", e.target.value)}>
                  <option value="FREE">{t("books.access.free")}</option>
                  <option value="PAID">{t("books.access.paid")}</option>
                </select>
              </div>
            </div>
            {form.access === "PAID" ? (
              <div>
                <label className={labelOf} htmlFor="book-price">{t("books.field.price")}</label>
                <input id="book-price" className={field} inputMode="decimal" value={form.priceBdt} onChange={(e) => set("priceBdt", e.target.value)} placeholder={t("books.field.priceUnset")} />
              </div>
            ) : null}
            <div>
              <label className={labelOf} htmlFor="book-cover">{t("books.field.cover")}</label>
              <input id="book-cover" className={field} value={form.coverUrl} onChange={(e) => set("coverUrl", e.target.value)} />
            </div>
          </div>
        </AdminCard>

        <div className="space-y-5">
          <AdminCard title={t("books.action.upload")}>
            <div className="space-y-3">
              <input ref={fileInput} type="file" accept="application/pdf" aria-label={t("books.action.upload")} />
              {progress.state !== "idle" ? (
                <div className="space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--pd-admin-border)]">
                    <div className="h-full bg-[var(--pd-admin-primary)]" style={{ width: `${progress.percent}%` }} />
                  </div>
                  <p className="text-xs text-[var(--pd-admin-muted)]">
                    {t("books.upload.running").replace("{percent}", String(progress.percent))}
                  </p>
                </div>
              ) : null}
            </div>
          </AdminCard>

          <AdminCard title={t("books.field.subjects")}>
            <div className="flex flex-wrap gap-2">
              {subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={subjectIds.includes(s.id)}
                  className={`rounded-full border px-3 py-1 text-sm ${subjectIds.includes(s.id) ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)]" : "border-[var(--pd-admin-border)]"}`}
                  onClick={() => toggle(subjectIds, s.id, setSubjectIds)}
                >
                  {s.nameBn}
                </button>
              ))}
            </div>
          </AdminCard>

          <AdminCard title={t("books.field.author")}>
            <div className="flex flex-wrap gap-2">
              {authors.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={authorIds.includes(a.id)}
                  className={`rounded-full border px-3 py-1 text-sm ${authorIds.includes(a.id) ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)]" : "border-[var(--pd-admin-border)]"}`}
                  onClick={() => toggle(authorIds, a.id, setAuthorIds)}
                >
                  {a.nameBn}
                </button>
              ))}
            </div>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}

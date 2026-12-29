"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminConfirmDialog } from "@/components/admin-ui/AdminConfirmDialog";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { adminToast as toast } from "@/lib/admin/toast";
import { BookPdfTab } from "./BookPdfTab";
import { BookReviewsTab, BookHistoryTab } from "./BookReviewsHistoryTabs";
import { BookTocTab } from "./BookTocTab";
import {
  booksApi,
  uploadPdf,
  type BookDetail,
  type Checklist,
  type RightsRow,
  type SubjectRow,
  type TocRow,
} from "@/lib/admin/books-api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const field = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-2 py-1 text-sm";
const labelOf = "mb-1 block text-xs font-semibold text-[var(--pd-admin-muted)]";
const bnDigits = (n: number | null): string => (n === null ? "—" : String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯".charAt(Number(c))));

type Tab = "info" | "pdf" | "toc" | "reviews" | "history";
const TABS: Tab[] = ["info", "pdf", "toc", "reviews", "history"];

export function BookDetailAdmin({ bookId }: { bookId: string }) {
  const { t, lang } = useAdminI18n();
  const [detail, setDetail] = useState<BookDetail | null>(null);
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [tab, setTab] = useState<Tab>("info");
  const [busy, setBusy] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  // P3: the file every contents/preview/text/sample call is tied to. `null` means the current file.
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [d, c, s] = await Promise.all([booksApi.get(bookId), booksApi.checklist(bookId).catch(() => ({ ok: false, items: [] })), booksApi.subjects()]);
      setDetail(d);
      setChecklist(c);
      setSubjects(s.items);
    } catch {
      toast.error(t("books.loadFailed"));
    }
  }, [bookId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const status = detail?.currentFile?.status;
    if (status !== "PREPARING" && status !== "UPLOADING") return;
    const id = setInterval(() => void load(), 5000);
    return () => clearInterval(id);
  }, [detail?.currentFile?.status, load]);

  if (!detail) {
    return (
      <div className="space-y-5" lang={lang}>
        <AdminPageHeader title={t("books.title")} />
        <AdminLoadingState />
      </div>
    );
  }

  const book = detail.book;
  const activeFileId = selectedFileId ?? detail.currentFile?.id ?? detail.files[0]?.id ?? null;
  const patch = async (input: Record<string, unknown>, message = t("books.action.save")) => {
    setBusy(true);
    try {
      await booksApi.update(bookId, input);
      toast.success(message);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
    } finally {
      setBusy(false);
    }
  };

  const publish = async () => {
    setBusy(true);
    try {
      await booksApi.status(bookId, "publish");
      toast.success(t("books.status.PUBLISHED"));
      await load();
    } catch (error) {
      const message = error instanceof Error ? error.message : t("books.loadFailed");
      toast.error(message);
      setChecklist(await booksApi.checklist(bookId).catch(() => null));
    } finally {
      setBusy(false);
    }
  };

  const upload = async () => {
    const file = fileInput.current?.files?.[0];
    if (!file) return;
    setBusy(true);
    setProgress(0);
    try {
      const done = await uploadPdf(bookId, file, (percent) => setProgress(percent));
      toast.success(t("books.upload.done").replace("{pages}", bnDigits(done.pageCount)));
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={book.titleBn}
        description={`${t(`books.status.${book.status}`)} · ${book.access === "FREE" ? t("books.access.free") : `৳ ${bnDigits(book.priceBdt)}`} · ${book.slug}`}
        actions={
          <>
            <AdminActionButton variant="ghost" href="/admin/books">{t("books.action.back")}</AdminActionButton>
            {book.status === "PUBLISHED" ? (
              <AdminActionButton
                variant="ghost"
                disabled={busy}
                onClick={async () => {
                  if (!(await adminPrompt(t("books.action.hide")))) return;
                  await booksApi.status(bookId, "hide");
                  await load();
                }}
              >
                {t("books.action.hide")}
              </AdminActionButton>
            ) : (
              <AdminActionButton disabled={busy} onClick={() => void publish()}>{t("books.action.publish")}</AdminActionButton>
            )}
            <AdminActionButton variant="ghost" disabled={busy} onClick={() => setConfirmArchive(true)}>{t("books.action.archive")}</AdminActionButton>
          </>
        }
      />

      {confirmArchive ? (
        <AdminConfirmDialog
          title={t("books.action.archive")}
          message={book.titleBn}
          confirmLabel={t("books.action.archive")}
          cancelLabel={t("books.action.cancel")}
          danger
          onCancel={() => setConfirmArchive(false)}
          onConfirm={async () => {
            setConfirmArchive(false);
            await booksApi.status(bookId, "archive");
            await load();
          }}
        />
      ) : null}

      {checklist ? (
        <AdminCard title={t("books.checklist.title")} subtitle={checklist.ok ? t("books.checklist.ok") : t("books.checklist.missing").replace("{count}", bnDigits(checklist.items.filter((i) => !i.done).length))}>
          <ul className="grid gap-2 sm:grid-cols-2">
            {checklist.items.map((item) => (
              <li key={item.key} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--pd-admin-border)] px-3 py-2 text-sm">
                <span>{item.message}</span>
                <span className="flex items-center gap-2">
                  <AdminBadge variant={item.done ? "success" : "warning"}>{item.done ? "✓" : "!"}</AdminBadge>
                  {!item.done ? <AdminActionButton variant="ghost" href={item.href}>{t("books.action.open")}</AdminActionButton> : null}
                </span>
              </li>
            ))}
          </ul>
        </AdminCard>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] px-3 py-2 text-sm">
        <label className="text-xs font-semibold text-[var(--pd-admin-muted)]" htmlFor="bd-file">{t("books.upload.version").replace("{version}", "")}</label>
        <select
          id="bd-file"
          className="rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-2 py-1 text-sm"
          value={activeFileId ?? ""}
          onChange={(e) => setSelectedFileId(e.target.value || null)}
        >
          {detail.files.map((f) => (
            <option key={f.id} value={f.id}>
              {`v${f.version} · ${f.status} · ${f.id.slice(0, 10)}${f.id === detail.currentFile?.id ? " *" : ""}`}
            </option>
          ))}
        </select>
        <span className="text-xs text-[var(--pd-admin-muted)]">{activeFileId ? `fileId: ${activeFileId}` : "—"}</span>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("books.title")}>
        {TABS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`rounded-full border px-4 py-2 text-sm ${tab === key ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)]" : "border-[var(--pd-admin-border)]"}`}
            onClick={() => setTab(key)}
          >
            {t(`books.tab.${key}`)}
          </button>
        ))}
      </div>

      {tab === "info" ? <InfoTab detail={detail} subjects={subjects} busy={busy} onSave={patch} fileInput={fileInput} progress={progress} onUpload={upload} reload={load} /> : null}
      {tab === "pdf" ? <BookPdfTab detail={detail} reload={load} fileId={activeFileId} /> : null}
      {tab === "toc" ? <BookTocTab detail={detail} reload={load} fileId={activeFileId} /> : null}
      {tab === "reviews" ? <BookReviewsTab detail={detail} reload={load} /> : null}
      {tab === "history" ? <BookHistoryTab detail={detail} reload={load} /> : null}
    </div>
  );
}

function RightsForm({
  book,
  rights,
  reload,
}: {
  book: BookDetail["book"];
  rights: RightsRow[];
  reload: () => Promise<void>;
}) {
  const { t } = useAdminI18n();
  const [ownerType, setOwnerType] = useState("OWN_WORK");
  const [share, setShare] = useState("");
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const [documentKey, setDocumentKey] = useState("");
  const [documentName, setDocumentName] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await booksApi.addRights(book.id, {
        ownerType,
        authorSharePercent: share ? Number(share) : null,
        validFrom: validFrom || null,
        validTo: validTo || null,
        documentKey: documentKey || undefined,
        documentName: documentName || undefined,
      });
      toast.success(t("books.action.save"));
      setShare("");
      setValidFrom("");
      setValidTo("");
      setDocumentKey("");
      setDocumentName("");
      await reload();
    } catch {
      toast.error(t("books.saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {rights.length === 0 ? (
        <p className="text-sm text-[var(--pd-admin-muted)]">{t("books.rights.add")}</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {rights.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2">
              <span>{r.ownerType} · {r.documentName ?? "—"}</span>
              <AdminBadge variant={r.status === "ACTIVE" ? "success" : "neutral"}>{r.status}</AdminBadge>
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelOf} htmlFor="rt-owner">{t("books.authors.ownerType")}</label>
          <select id="rt-owner" className={field} value={ownerType} onChange={(e) => setOwnerType(e.target.value)}>
            <option value="OWN_WORK">OWN_WORK</option>
            <option value="AUTHOR">AUTHOR</option>
            <option value="PUBLISHER">PUBLISHER</option>
            <option value="PUBLIC_DOMAIN">PUBLIC_DOMAIN</option>
          </select>
        </div>
        <div>
          <label className={labelOf} htmlFor="rt-share">{t("books.authors.share")}</label>
          <input id="rt-share" className={field} inputMode="numeric" value={share} onChange={(e) => setShare(e.target.value)} placeholder="%" />
        </div>
        <div>
          <label className={labelOf} htmlFor="rt-from">{t("books.authors.validFrom")}</label>
          <input id="rt-from" type="date" className={field} value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />
        </div>
        <div>
          <label className={labelOf} htmlFor="rt-to">{t("books.authors.validTo")}</label>
          <input id="rt-to" type="date" className={field} value={validTo} onChange={(e) => setValidTo(e.target.value)} />
        </div>
      </div>
      <div>
        <label className={labelOf} htmlFor="rt-doc">{t("books.authors.document")}</label>
        <div className="flex items-center gap-2">
          <input id="rt-doc" className={field} value={documentName} onChange={(e) => setDocumentName(e.target.value)} />
          {/* P7: the signed rights document uploads privately; only its key is stored. */}
          <input
            type="file"
            accept="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            aria-label={t("books.authors.document")}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              void booksApi
                .uploadMedia(file, "document")
                .then((r) => {
                  setDocumentKey(r.url);
                  setDocumentName(file.name);
                })
                .catch(() => toast.error(t("books.saveFailed")));
            }}
          />
        </div>
      </div>
      <AdminActionButton disabled={busy} onClick={() => void submit()}>
        {t("books.rights.add")}
      </AdminActionButton>
    </div>
  );
}

function InfoTab({
  detail,
  subjects,
  busy,
  onSave,
  fileInput,
  progress,
  onUpload,
  reload,
}: {
  detail: BookDetail;
  subjects: SubjectRow[];
  busy: boolean;
  onSave: (input: Record<string, unknown>) => Promise<void>;
  fileInput: React.RefObject<HTMLInputElement | null>;
  progress: number | null;
  onUpload: () => Promise<void>;
  reload: () => Promise<void>;
}) {
  const { t } = useAdminI18n();
  const book = detail.book;
  const [form, setForm] = useState({
    titleBn: book.titleBn,
    titleEn: book.titleEn ?? "",
    subtitle: book.subtitle ?? "",
    description: book.description ?? "",
    access: book.access,
    priceBdt: book.priceBdt === null ? "" : String(book.priceBdt),
    coverUrl: book.coverUrl ?? "",
    downloadAllowed: book.downloadAllowed,
    isPinned: book.isPinned,
    isNew: book.isNew,
    sortOrder: String(book.sortOrder),
  });
  const subjectIds = book.subjects.map((s) => s.subject.id);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <AdminCard title={t("books.tab.info")}>
        <div className="space-y-3">
          <div>
            <label className={labelOf} htmlFor="bd-titleBn">{t("books.field.titleBn")}</label>
            <input id="bd-titleBn" className={field} value={form.titleBn} onChange={(e) => setForm({ ...form, titleBn: e.target.value })} />
          </div>
          <div>
            <label className={labelOf} htmlFor="bd-titleEn">{t("books.field.titleEn")}</label>
            <input id="bd-titleEn" className={field} value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} />
          </div>
          <div>
            <label className={labelOf} htmlFor="bd-subtitle">{t("books.field.subtitle")}</label>
            <input id="bd-subtitle" className={field} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
          </div>
          <div>
            <label className={labelOf} htmlFor="bd-desc">{t("books.field.description")}</label>
            <textarea id="bd-desc" className={field} rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelOf} htmlFor="bd-access">{t("books.field.access")}</label>
              <select id="bd-access" className={field} value={form.access} onChange={(e) => setForm({ ...form, access: e.target.value as "FREE" | "PAID" })}>
                <option value="FREE">{t("books.access.free")}</option>
                <option value="PAID">{t("books.access.paid")}</option>
              </select>
            </div>
            <div>
              <label className={labelOf} htmlFor="bd-price">{t("books.field.price")}</label>
              <input id="bd-price" className={field} inputMode="decimal" value={form.priceBdt} onChange={(e) => setForm({ ...form, priceBdt: e.target.value })} placeholder={t("books.field.priceUnset")} />
            </div>
          </div>
          <div>
            <label className={labelOf} htmlFor="bd-cover">{t("books.field.cover")}</label>
            <div className="flex items-center gap-2">
              <input id="bd-cover" className={field} value={form.coverUrl} onChange={(e) => setForm({ ...form, coverUrl: e.target.value })} />
              {/* P7: a real image file uploads to storage; its URL fills the field and shows a preview. */}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label={t("books.action.upload")}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  void booksApi
                    .uploadMedia(file, "image")
                    .then((r) => setForm((f) => ({ ...f, coverUrl: r.url })))
                    .catch(() => toast.error(t("books.saveFailed")));
                }}
              />
            </div>
            {form.coverUrl ? <img alt={t("books.field.cover")} className="mt-2 h-32 w-auto rounded border border-[var(--pd-admin-border)]" src={form.coverUrl} /> : null}
          </div>
          <div>
            <label className={labelOf} htmlFor="bd-sort">{t("books.field.sortOrder")}</label>
            <input id="bd-sort" className={field} inputMode="numeric" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.downloadAllowed} onChange={(e) => setForm({ ...form, downloadAllowed: e.target.checked })} />
              {t("books.field.downloadAllowed")}
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} />
              {t("books.field.pinned")}
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.isNew} onChange={(e) => setForm({ ...form, isNew: e.target.checked })} />
              {t("books.field.newBadge")}
            </label>
          </div>
          <AdminActionButton
            disabled={busy}
            onClick={() =>
              void onSave({
                titleBn: form.titleBn,
                titleEn: form.titleEn,
                subtitle: form.subtitle,
                description: form.description,
                access: form.access,
                priceBdt: form.access === "PAID" && form.priceBdt ? Number(form.priceBdt) : null,
                coverUrl: form.coverUrl || undefined,
                downloadAllowed: form.downloadAllowed,
                isPinned: form.isPinned,
                isNew: form.isNew,
                sortOrder: Number(form.sortOrder) || 0,
              })
            }
          >
            {t("books.action.save")}
          </AdminActionButton>
        </div>
      </AdminCard>

      <div className="space-y-5">
        <AdminCard title={t("books.action.upload")} subtitle={detail.currentFile ? t("books.upload.version").replace("{version}", bnDigits(detail.currentFile.version)) : undefined}>
          <div className="space-y-3">
            <input ref={fileInput} type="file" accept="application/pdf" aria-label={t("books.action.upload")} />
            {progress === null ? null : (
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--pd-admin-border)]">
                <div className="h-full bg-[var(--pd-admin-primary)]" style={{ width: `${progress}%` }} />
              </div>
            )}
            <AdminActionButton disabled={busy} onClick={() => void onUpload()}>{t("books.action.upload")}</AdminActionButton>
          </div>
        </AdminCard>

        <AdminCard title={t("books.field.subjects")}>
          <div className="flex flex-wrap gap-2">
            {subjects.filter((s) => s.active).map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={subjectIds.includes(s.id)}
                className={`rounded-full border px-3 py-1 text-sm ${subjectIds.includes(s.id) ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)]" : "border-[var(--pd-admin-border)]"}`}
                onClick={() =>
                  void onSave({ subjectIds: subjectIds.includes(s.id) ? subjectIds.filter((x) => x !== s.id) : [...subjectIds, s.id] })
                }
              >
                {s.nameBn}
              </button>
            ))}
          </div>
        </AdminCard>

        <AdminCard title={t("books.authors.rights")}>
          {/* P6: the form that makes a rights record, without which no new book can publish. */}
          <RightsForm book={detail.book} rights={detail.rights} reload={reload} />
        </AdminCard>
      </div>
    </div>
  );
}


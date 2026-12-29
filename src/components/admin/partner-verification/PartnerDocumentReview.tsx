"use client";

import { ArrowRight, Check, ExternalLink, FileText, FileX, RotateCw, Undo2, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { technicianDate } from "@/components/admin/ai-technicians/technician-ui";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

export type ReviewDocument = {
  id: string;
  reviewStatus: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
  reviewNote: string | null;
  awaitingReupload?: boolean;
  createdAt: string;
  fileId: string;
  mimeType: string;
  sizeBytes: number;
  originalName: string;
};
export type DocumentDecision = "approve" | "reject" | "request_changes";

const STATUS: Record<ReviewDocument["reviewStatus"], { bn: string; en: string; variant: AdminBadgeVariant }> = {
  PENDING_REVIEW: { bn: "যাচাই বাকি", en: "Needs review", variant: "warning" },
  APPROVED: { bn: "গৃহীত", en: "Accepted", variant: "success" },
  REJECTED: { bn: "প্রত্যাখ্যাত", en: "Rejected", variant: "danger" },
};

/** One document type: the file large enough to read, and the decision beside it. */
export function PartnerDocumentReview({
  title,
  hint,
  required,
  documents,
  busy,
  allowReupload,
  notes,
  onNote,
  onDecision,
  onNextPending,
  upload,
}: Readonly<{
  title: string;
  hint: string;
  required: boolean;
  documents: ReviewDocument[];
  busy: boolean;
  /** Asking for the file again exists for doctors only; the server refuses it for the other roles. */
  allowReupload: boolean;
  notes: Record<string, string>;
  onNote: (id: string, value: string) => void;
  onDecision: (id: string, action: DocumentDecision) => void;
  onNextPending: (() => void) | null;
  upload: ReactNode;
}>) {
  const { lang, pick, n } = useAdminI18n();
  const [chosen, setChosen] = useState<string | null>(null);
  const doc =
    documents.find((item) => item.id === chosen) ??
    documents.find((item) => item.reviewStatus === "PENDING_REVIEW" && !item.awaitingReupload) ??
    documents[0];
  const status = doc ? STATUS[doc.reviewStatus] : null;
  const canDecide = doc?.reviewStatus === "PENDING_REVIEW" && !doc.awaitingReupload;
  const canAskAgain = Boolean(doc) && allowReupload && !doc?.awaitingReupload;

  return (
    <div className="space-y-5">
      <AdminCard
        title={
          <>
            {title}
            {required ? <span className="text-red-600"> *</span> : null}
          </>
        }
        subtitle={hint || undefined}
        action={
          <AdminBadge variant={status?.variant ?? "danger"}>
            {!status
              ? pick("জমা হয়নি", "Not submitted")
              : doc?.awaitingReupload
                ? pick("পুনরায় জমার অপেক্ষায়", "Awaiting re-upload")
                : pick(status.bn, status.en)}
          </AdminBadge>
        }
      >
        {!doc ? (
          <div className="flex flex-col items-center gap-3 rounded-lg bg-[var(--pd-admin-app-bg)] px-4 py-10 text-center text-sm text-[var(--pd-admin-muted)]">
            <FileX className="size-8" aria-hidden />
            <p>
              {required
                ? pick("এই আবশ্যিক নথি এখনো জমা হয়নি। হাতে থাকলে নিচ থেকে আপলোড করুন।", "This required document has not been submitted. Upload it below if you have it.")
                : pick("এই নথি জমা হয়নি। এটি আবশ্যিক নয়।", "This document has not been submitted. It is optional.")}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {documents.length > 1 ? (
              <div className="flex flex-wrap gap-2" role="group" aria-label={pick("ফাইল", "Files")}>
                {documents.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={item.id === doc.id}
                    onClick={() => setChosen(item.id)}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#ff6c2f]",
                      item.id === doc.id
                        ? "border-[#ff6c2f] bg-[#ff6c2f]/10 text-[#ff6c2f]"
                        : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)]",
                    )}
                  >
                    {pick("ফাইল", "File")} {n(index + 1)} · {pick(STATUS[item.reviewStatus].bn, STATUS[item.reviewStatus].en)}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="grid grid-cols-1 items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_18rem]">
              <DocumentViewer key={doc.id} document={doc} />
              <div className="min-w-0 space-y-4">
                <dl className="grid gap-3 text-sm sm:grid-cols-3 2xl:grid-cols-1">
                  <Fact label={pick("ফাইলের নাম", "File name")}>{doc.originalName}</Fact>
                  <Fact label={pick("জমার সময়", "Submitted")}>{technicianDate(doc.createdAt, lang)}</Fact>
                  <Fact label={pick("আকার", "Size")}>
                    {n(Math.max(1, Math.round(doc.sizeBytes / 1024)))} {pick("কেবি", "KB")}
                  </Fact>
                  {doc.reviewNote ? <Fact label={pick("আগের মন্তব্য", "Earlier note")}>{doc.reviewNote}</Fact> : null}
                </dl>
                {canDecide || canAskAgain ? (
                  <div className="space-y-3 border-t border-[var(--pd-admin-border)] pt-4">
                    <label className="block">
                      <span className={adminLabelClass("mb-1.5")}>{pick("মন্তব্য", "Note")}</span>
                      <textarea
                        rows={3}
                        maxLength={500}
                        disabled={busy}
                        value={notes[doc.id] ?? ""}
                        onChange={(event) => onNote(doc.id, event.target.value)}
                        className={adminInputClass()}
                      />
                      <span className={adminHintClass}>
                        {pick("প্রত্যাখ্যান করলে কারণ লেখা আবশ্যিক।", "A reason is required when rejecting.")}
                      </span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {canDecide ? (
                        <>
                          <AdminActionButton variant="success" disabled={busy} onClick={() => onDecision(doc.id, "approve")}>
                            <Check className="size-4" aria-hidden />
                            {pick("নথি গ্রহণ", "Accept document")}
                          </AdminActionButton>
                          <AdminActionButton variant="danger" disabled={busy} onClick={() => onDecision(doc.id, "reject")}>
                            <X className="size-4" aria-hidden />
                            {pick("প্রত্যাখ্যান", "Reject")}
                          </AdminActionButton>
                        </>
                      ) : null}
                      {canAskAgain ? (
                        <AdminActionButton variant="secondary" disabled={busy} onClick={() => onDecision(doc.id, "request_changes")}>
                          <Undo2 className="size-4" aria-hidden />
                          {pick("আবার আপলোড চাই", "Request re-upload")}
                        </AdminActionButton>
                      ) : null}
                    </div>
                  </div>
                ) : null}
                {!canDecide && onNextPending ? (
                  <AdminActionButton onClick={onNextPending}>
                    {pick("পরের বাকি নথি", "Next document to review")}
                    <ArrowRight className="size-4" aria-hidden />
                  </AdminActionButton>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </AdminCard>
      {upload}
    </div>
  );
}

function Fact({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div>
      <dt className="text-[var(--pd-admin-muted)]">{label}</dt>
      <dd className="mt-0.5 break-words font-medium text-[var(--pd-admin-app-fg)]">{children}</dd>
    </div>
  );
}

function DocumentViewer({ document }: Readonly<{ document: ReviewDocument }>) {
  const { pick } = useAdminI18n();
  const [turn, setTurn] = useState(0);
  const [failed, setFailed] = useState(false);
  const url = `/api/admin/uploads/${encodeURIComponent(document.fileId)}`;
  const isImage = document.mimeType.startsWith("image/");
  const isPdf = document.mimeType === "application/pdf";
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-[var(--pd-admin-border)]">
      <div
        className="flex items-center justify-center overflow-hidden bg-[var(--pd-admin-app-bg)]"
        style={{ height: "min(26rem, 60vh)", containerType: "size" }}
      >
        {isImage && !failed ? (
          // Authenticated same-origin file endpoint.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={document.originalName}
            onError={() => setFailed(true)}
            className="object-contain"
            // Turned sideways, the picture's width has to fit the frame's height and the other way round.
            style={{
              maxWidth: turn % 2 ? "100cqh" : "100cqw",
              maxHeight: turn % 2 ? "100cqw" : "100cqh",
              transform: `rotate(${turn * 90}deg)`,
            }}
          />
        ) : isPdf ? (
          <iframe src={url} title={document.originalName} className="h-full w-full" />
        ) : (
          <p role={failed ? "alert" : undefined} className="flex items-center gap-2 text-sm text-[var(--pd-admin-muted)]">
            <FileText className="size-5" aria-hidden />
            {failed
              ? pick("ছবিটি লোড করা যায়নি।", "The picture could not be loaded.")
              : pick("ফাইলটি নতুন ট্যাবে খুলুন।", "Open this file in a new tab.")}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--pd-admin-border)] p-2">
        {isImage && !failed ? (
          <AdminActionButton variant="ghost" onClick={() => setTurn((value) => (value + 1) % 4)}>
            <RotateCw className="size-4" aria-hidden />
            {pick("ঘোরান", "Rotate")}
          </AdminActionButton>
        ) : null}
        <AdminActionButton variant="ghost" href={url} target="_blank" rel="noreferrer" prefetch={false}>
          <ExternalLink className="size-4" aria-hidden />
          {pick("বড় করে দেখুন", "Open full size")}
        </AdminActionButton>
      </div>
    </div>
  );
}

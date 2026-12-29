"use client";

import { Check, ExternalLink, List, TriangleAlert, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminActionModal, AdminField } from "@/components/admin-ui/AdminActionModal";
import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminInputClass } from "@/components/admin-ui/form-styles";
import { ReviewEvidencePreview } from "@/components/admin/partner-verification/ReviewEvidencePreview";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { adminToast } from "@/lib/admin/toast";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { AI_TECHNICIAN_STATUS, type AiTechnicianApplicationStatus } from "./ai-technician-status-constants";
import { applicationStatusBadgeVariant, applicationStatusLabel } from "./application-labels";
import {
  providerStatusBadgeVariant,
  technicianStatusLabel,
  userStatusBadgeVariant,
} from "./technician-labels";
import { Fact, FactList, TechnicianAvatar, technicianDate, technicianFee, useAdminList } from "./technician-ui";

type Text = readonly [bn: string, en: string];

const DOC_TYPE: Record<string, Text> = {
  NID_FRONT: ["এনআইডি (সামনে)", "National ID (front)"],
  NID_BACK: ["এনআইডি (পিছনে)", "National ID (back)"],
  SELFIE: ["সেলফি", "Selfie"],
  PROFILE_PHOTO: ["প্রোফাইল ছবি", "Profile photo"],
  TRAINING_CERTIFICATE: ["প্রশিক্ষণ সার্টিফিকেট", "Training certificate"],
  AI_CERTIFICATE: ["কৃত্রিম প্রজনন সার্টিফিকেট", "Artificial insemination certificate"],
  COMPANY_ID: ["কোম্পানি পরিচয়পত্র", "Company ID"],
  EXPERIENCE_PROOF: ["অভিজ্ঞতার প্রমাণ", "Proof of experience"],
  OTHER: ["অন্যান্য নথি", "Other document"],
};

const DOC_REVIEW: Record<string, { text: Text; variant: AdminBadgeVariant }> = {
  PENDING_REVIEW: { text: ["যাচাই বাকি", "To review"], variant: "warning" },
  APPROVED: { text: ["অনুমোদিত", "Approved"], variant: "success" },
  REJECTED: { text: ["প্রত্যাখ্যাত", "Rejected"], variant: "danger" },
};

const GENDER: Record<string, Text> = {
  MALE: ["পুরুষ", "Male"],
  FEMALE: ["নারী", "Female"],
  OTHER: ["অন্যান্য", "Other"],
};

type Transition = {
  action: string;
  label: Text;
  message: Text;
  variant: ComponentProps<typeof AdminActionButton>["variant"];
  /** The note the applicant reads. Required by the API for these actions. */
  noteLabel?: Text;
  adminNote?: boolean;
};

const SUSPEND: Transition = {
  action: "suspend",
  label: ["স্থগিত করুন", "Suspend"],
  message: ["প্রোফাইল ও অ্যাকাউন্ট দুটিই স্থগিত হবে।", "Both the profile and the account will be suspended."],
  variant: "danger",
};

/** What an admin may do from each status. The server checks the transition again. */
const TRANSITIONS: Partial<Record<AiTechnicianApplicationStatus, Transition[]>> = {
  [AI_TECHNICIAN_STATUS.SUBMITTED]: [
    {
      action: "mark_under_review",
      label: ["পর্যালোচনায় নিন", "Start review"],
      message: ["আবেদনটি পর্যালোচনাধীন হবে।", "The application will move to under review."],
      variant: "primary",
    },
  ],
  [AI_TECHNICIAN_STATUS.UNDER_REVIEW]: [
    {
      action: "approve",
      label: ["অনুমোদন", "Approve"],
      message: ["আবেদনটি অনুমোদিত হবে। এরপর আলাদাভাবে প্রকাশ করতে হবে।", "The application will be approved. Publishing is a separate step."],
      variant: "success",
      adminNote: true,
    },
    {
      action: "request_correction",
      label: ["সংশোধন চান", "Request correction"],
      message: ["আবেদনটি সংশোধনের জন্য ফেরত যাবে।", "The application will go back for correction."],
      variant: "secondary",
      noteLabel: ["কী সংশোধন করতে হবে (আবশ্যক)", "What to correct (required)"],
      adminNote: true,
    },
    {
      action: "reject",
      label: ["প্রত্যাখ্যান", "Reject"],
      message: ["প্রত্যাখ্যান করলে আর ফিরিয়ে নেওয়া যাবে না।", "A rejection cannot be undone."],
      variant: "danger",
      noteLabel: ["প্রত্যাখ্যানের কারণ (আবশ্যক)", "Reason for rejection (required)"],
    },
  ],
  [AI_TECHNICIAN_STATUS.APPROVED]: [
    {
      action: "publish",
      label: ["প্রকাশ করুন", "Publish"],
      message: ["ব্যবহারকারী টেকনিশিয়ানের ভূমিকা পাবেন।", "The user will get the technician role."],
      variant: "success",
    },
    SUSPEND,
  ],
  [AI_TECHNICIAN_STATUS.PUBLISHED]: [
    {
      action: "unpublish",
      label: ["প্রকাশ বন্ধ করুন", "Unpublish"],
      message: ["প্রোফাইলটি আবার অনুমোদিত অবস্থায় ফিরবে।", "The profile will go back to approved."],
      variant: "secondary",
    },
    SUSPEND,
  ],
  [AI_TECHNICIAN_STATUS.SUSPENDED]: [
    {
      action: "lift_suspension",
      label: ["স্থগিতাদেশ তুলুন", "Lift suspension"],
      message: ["প্রোফাইলটি অনুমোদিত অবস্থায় ফিরবে।", "The profile will go back to approved."],
      variant: "success",
    },
  ],
};

type UploadedFileMeta = {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  fileCategory: string;
  createdAt: string;
};

type DocumentRow = {
  id: string;
  type: string;
  title: string;
  fileUrl: string | null;
  storageKey: string | null;
  mimeType: string | null;
  uploadedFileId: string | null;
  reviewStatus: string;
  uploadedAt: string;
  uploadedFile: UploadedFileMeta | null;
};

type AreaRow = {
  id: string;
  district: string;
  upazila: string;
  unionOrArea: string | null;
  districtId: string | null;
  upazilaId: string | null;
  unionId: string | null;
  isActive: boolean;
  createdAt: string;
};

type TechnicianApplicationDetail = {
  id: string;
  applicationStatus: AiTechnicianApplicationStatus;
  displayName: string | null;
  nidNumber: string | null;
  districtId: string | null;
  upazilaId: string | null;
  unionId: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  presentAddress: string | null;
  district: string | null;
  upazila: string | null;
  unionOrArea: string | null;
  experienceYears: number | null;
  trainingProvider: string | null;
  certificateNumber: string | null;
  certification: string | null;
  bio: string | null;
  serviceFeeBdt: string | null;
  acceptsEmergency: boolean;
  providerStatus: string;
  verifiedAt: string | null;
  adminNote: string | null;
  correctionNote: string | null;
  reviewedAt: string | null;
  publishedAt: string | null;
  reviewedBy: { id: string; email: string; displayName: string | null } | null;
  documents: DocumentRow[];
  divisionCoverageAreas: AreaRow[];
  statusHistoryNote: string;
  user: {
    id: string;
    email: string;
    phone: string | null;
    role: string;
    status: string;
  };
  workingAreas: unknown[];
  villageServiceAreas: unknown[];
  serviceCategories: unknown[];
};

function docResolvedMime(d: DocumentRow): string | null {
  const m = d.uploadedFile?.mimeType?.trim() || d.mimeType?.trim();
  return m || null;
}

function documentAccessHref(d: DocumentRow): string | null {
  if (d.uploadedFileId) {
    return `/api/admin/uploads/${d.uploadedFileId}`;
  }
  const u = d.fileUrl?.trim();
  if (u && (u.startsWith("http://") || u.startsWith("https://"))) {
    return u;
  }
  return null;
}

function isImageMime(mime: string | null): boolean {
  return Boolean(mime && mime.toLowerCase().startsWith("image/"));
}

function formatBytesShort(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function displayFileName(d: DocumentRow): string {
  return d.uploadedFile?.originalName?.trim() || d.title || "—";
}

function hasDocWithAccess(docs: DocumentRow[], docType: string): boolean {
  return docs.some((d) => d.type === docType && documentAccessHref(d) != null);
}

function nonEmpty(s: string | null | undefined): boolean {
  return Boolean(s?.trim());
}


export function ApplicationReviewPanel({ applicationId }: Readonly<{ applicationId: string }>) {
  const router = useRouter();
  const { lang, pick, n } = useAdminI18n();
  const [transition, setTransition] = useState<Transition | null>(null);
  const { data, error, reload } = useAdminList<{ technician: TechnicianApplicationDetail }>(
    `/api/admin/ai-technician-applications/${applicationId}`,
  );

  const header = (
    <AdminPageHeader
      title={pick("আবেদন পর্যালোচনা", "Application review")}
      description={pick("তথ্য ও নথি মিলিয়ে সিদ্ধান্ত নিন।", "Check the details and documents, then decide.")}
      actions={
        <>
          <AdminActionButton href="/admin/ai-technicians/applications" variant="secondary">
            <List className="size-4" aria-hidden />
            {pick("সব আবেদন", "All applications")}
          </AdminActionButton>
          <AdminActionButton href={`/admin/ai-technicians/${applicationId}`} variant="secondary">
            <UserRound className="size-4" aria-hidden />
            {pick("প্রোফাইল", "Profile")}
          </AdminActionButton>
        </>
      }
    />
  );

  if (!data) {
    return (
      <div className="space-y-5" lang={lang}>
        {header}
        {error ? (
          <AdminErrorState
            message={adminErrorText(error, lang, pick("আবেদন লোড করা যায়নি।", "Could not load the application."))}
            onRetry={() => void reload()}
          />
        ) : (
          <AdminLoadingState message={pick("আবেদন লোড হচ্ছে…", "Loading the application…")} />
        )}
      </div>
    );
  }

  const row = data.technician;
  const text = (value: Text) => pick(value[0], value[1]);
  const activeAreas = row.divisionCoverageAreas.filter((area) => area.isActive).length;
  const photo = row.documents.find((doc) => doc.type === "PROFILE_PHOTO");
  const photoHref = photo && isImageMime(docResolvedMime(photo)) ? documentAccessHref(photo) : null;
  const checks: { label: string; ok: boolean; detail?: string }[] = [
    { label: pick("এনআইডির সামনের দিক", "National ID, front"), ok: hasDocWithAccess(row.documents, "NID_FRONT") },
    { label: pick("এনআইডির পিছনের দিক", "National ID, back"), ok: hasDocWithAccess(row.documents, "NID_BACK") },
    {
      label: pick("সক্রিয় সেবা এলাকা", "Active service area"),
      ok: activeAreas > 0,
      detail: activeAreas > 0 ? n(activeAreas) : undefined,
    },
    {
      label: pick("নাম, এনআইডি নম্বর ও ঠিকানা", "Name, ID number and address"),
      ok: [row.displayName, row.nidNumber, row.presentAddress, row.district, row.upazila].every(nonEmpty),
    },
  ];
  const missing = checks.filter((check) => !check.ok).length;
  const transitions = TRANSITIONS[row.applicationStatus] ?? [];

  return (
    <div className="space-y-5" lang={lang}>
      {header}

      <AdminCard>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
          <TechnicianAvatar name={row.displayName} src={photoHref} size="lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="text-xl font-semibold text-[var(--pd-admin-app-fg)]">
              {row.displayName?.trim() || pick("নাম দেওয়া হয়নি", "No name given")}
            </h2>
            <p className="break-words text-sm text-[var(--pd-admin-muted)]">
              {row.user.phone ?? pick("ফোন নেই", "No phone")} · {row.user.email}
            </p>
            <div className="flex flex-wrap gap-2">
              <AdminBadge variant={applicationStatusBadgeVariant(row.applicationStatus)}>
                {pick("আবেদন: ", "Application: ")}
                {applicationStatusLabel(row.applicationStatus, lang)}
              </AdminBadge>
              <AdminBadge variant={providerStatusBadgeVariant(row.providerStatus)}>
                {pick("সেবাদাতা: ", "Provider: ")}
                {technicianStatusLabel(row.providerStatus, lang)}
              </AdminBadge>
              <AdminBadge variant={userStatusBadgeVariant(row.user.status)}>
                {pick("অ্যাকাউন্ট: ", "Account: ")}
                {technicianStatusLabel(row.user.status, lang)}
              </AdminBadge>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end">
            {transitions.map((item) => (
              <AdminActionButton key={item.action} variant={item.variant} onClick={() => setTransition(item)}>
                {text(item.label)}
              </AdminActionButton>
            ))}
          </div>
        </div>
      </AdminCard>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <AdminCard title={pick("ব্যক্তিগত তথ্য", "Personal details")}>
            <FactList>
              <Fact label={pick("এনআইডি নম্বর", "National ID number")}>{row.nidNumber}</Fact>
              <Fact label={pick("জন্মতারিখ", "Date of birth")}>{technicianDate(row.dateOfBirth, lang, false)}</Fact>
              <Fact label={pick("লিঙ্গ", "Gender")}>
                {row.gender ? (GENDER[row.gender] ? text(GENDER[row.gender]!) : row.gender) : null}
              </Fact>
              <Fact label={pick("জেলা ও উপজেলা", "District and upazila")}>
                {[row.district, row.upazila].filter(Boolean).join(", ")}
              </Fact>
              <Fact label={pick("ইউনিয়ন বা এলাকা", "Union or area")}>{row.unionOrArea}</Fact>
              <Fact label={pick("ঠিকানা", "Address")}>{row.presentAddress}</Fact>
            </FactList>
          </AdminCard>

          <AdminCard title={pick("পেশাগত তথ্য", "Professional details")}>
            <FactList>
              <Fact label={pick("অভিজ্ঞতা", "Experience")}>
                {row.experienceYears == null
                  ? null
                  : pick(`${n(row.experienceYears)} বছর`, `${n(row.experienceYears)} years`)}
              </Fact>
              <Fact label={pick("প্রশিক্ষণ প্রতিষ্ঠান", "Training provider")}>{row.trainingProvider}</Fact>
              <Fact label={pick("সার্টিফিকেট নম্বর", "Certificate number")}>{row.certificateNumber}</Fact>
              <Fact label={pick("সার্টিফিকেট বা নিবন্ধন", "Certificate or registration")}>{row.certification}</Fact>
              <Fact label={pick("সেবা ফি", "Service fee")}>{technicianFee(row.serviceFeeBdt, n)}</Fact>
              <Fact label={pick("জরুরি সেবা", "Emergency service")}>
                {row.acceptsEmergency ? pick("হ্যাঁ", "Yes") : pick("না", "No")}
              </Fact>
              <Fact label={pick("পরিচিতি", "About")} wide>{row.bio}</Fact>
            </FactList>
          </AdminCard>

          <AdminCard title={pick("নথি", "Documents")} subtitle={pick("বড় করে দেখতে নথিতে চাপুন।", "Select a document to enlarge it.")}>
            {row.documents.length === 0 ? (
              <p className="text-sm text-[var(--pd-admin-muted)]">{pick("কোনো নথি জমা পড়েনি।", "No documents were submitted.")}</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {row.documents.map((doc) => {
                  const review = DOC_REVIEW[doc.reviewStatus];
                  const type = DOC_TYPE[doc.type];
                  const href = documentAccessHref(doc);
                  const name = displayFileName(doc);
                  return (
                    <article key={doc.id} className="min-w-0 space-y-3 rounded-lg border border-[var(--pd-admin-border)] p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[var(--pd-admin-app-fg)]">{type ? text(type) : doc.type}</h3>
                        <AdminBadge variant={review?.variant ?? "neutral"}>
                          {review ? text(review.text) : doc.reviewStatus}
                        </AdminBadge>
                      </div>
                      {doc.uploadedFileId ? (
                        <ReviewEvidencePreview fileId={doc.uploadedFileId} mime={docResolvedMime(doc)} name={name} />
                      ) : href ? (
                        <AdminActionButton href={href} target="_blank" rel="noreferrer" variant="secondary">
                          <ExternalLink className="size-4" aria-hidden />
                          {pick("ফাইল খুলুন", "Open file")}
                        </AdminActionButton>
                      ) : (
                        <p className="text-sm text-red-600 dark:text-red-400">{pick("ফাইলটি খোলা যাচ্ছে না।", "The file cannot be opened.")}</p>
                      )}
                      <p className="break-all text-xs text-[var(--pd-admin-muted)]">
                        {name}
                        {doc.uploadedFile ? ` · ${formatBytesShort(doc.uploadedFile.sizeBytes)}` : ""}
                        {` · ${technicianDate(doc.uploadedAt, lang)}`}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </AdminCard>

          <AdminCard title={pick("সেবা এলাকা", "Service areas")}>
            {row.divisionCoverageAreas.length === 0 ? (
              <p className="text-sm text-[var(--pd-admin-muted)]">{pick("কোনো এলাকা দেওয়া হয়নি।", "No areas are set.")}</p>
            ) : (
              <ul className="divide-y divide-[var(--pd-admin-border)]">
                {row.divisionCoverageAreas.map((area) => (
                  <li key={area.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
                    <span className="font-medium text-[var(--pd-admin-app-fg)]">
                      {[area.unionOrArea, area.upazila, area.district].filter(Boolean).join(", ")}
                    </span>
                    <span className="flex flex-wrap gap-1">
                      {area.districtId && area.upazilaId ? null : (
                        <AdminBadge variant="warning">{pick("মূল লোকেশনের সঙ্গে যুক্ত নয়", "Not linked to a location")}</AdminBadge>
                      )}
                      <AdminBadge variant={area.isActive ? "success" : "neutral"}>
                        {area.isActive ? pick("সক্রিয়", "Active") : pick("নিষ্ক্রিয়", "Inactive")}
                      </AdminBadge>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </AdminCard>
        </div>

        <div className="space-y-5">
          <AdminCard
            title={pick("যাচাইয়ের তালিকা", "Checklist")}
            subtitle={
              missing === 0
                ? pick("প্রয়োজনীয় সব তথ্য আছে।", "Everything required is present.")
                : pick(`${n(missing)}টি বিষয় বাকি আছে।`, `${n(missing)} missing.`)
            }
          >
            <ul className="space-y-3">
              {checks.map((check) => (
                <li key={check.label} className="flex items-center gap-3 text-sm text-[var(--pd-admin-app-fg)]">
                  {check.ok ? (
                    <Check className="size-4 shrink-0 text-green-600 dark:text-green-400" aria-label={pick("আছে", "Present")} />
                  ) : (
                    <TriangleAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-label={pick("নেই", "Missing")} />
                  )}
                  <span className="flex-1">{check.label}</span>
                  <span className="text-xs text-[var(--pd-admin-muted)]">{check.ok ? check.detail : pick("নেই", "Missing")}</span>
                </li>
              ))}
            </ul>
          </AdminCard>

          <AdminCard title={pick("পর্যালোচনার ইতিহাস", "Review history")}>
            <dl className="space-y-4">
              <Fact label={pick("পর্যালোচক", "Reviewer")}>{row.reviewedBy?.displayName ?? row.reviewedBy?.email}</Fact>
              <Fact label={pick("পর্যালোচনার সময়", "Reviewed")}>{technicianDate(row.reviewedAt, lang)}</Fact>
              <Fact label={pick("প্রকাশের সময়", "Published")}>{technicianDate(row.publishedAt, lang)}</Fact>
              <Fact label={pick("সংশোধনের নোট", "Correction note")}>{row.correctionNote}</Fact>
              <Fact label={pick("অ্যাডমিন নোট", "Admin note")}>{row.adminNote}</Fact>
            </dl>
          </AdminCard>
        </div>
      </div>

      {transition ? (
        <TransitionModal
          applicationId={applicationId}
          transition={transition}
          onClose={() => setTransition(null)}
          onDone={async () => {
            setTransition(null);
            await reload();
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function TransitionModal({
  applicationId,
  transition,
  onClose,
  onDone,
}: Readonly<{ applicationId: string; transition: Transition; onClose: () => void; onDone: () => Promise<void> }>) {
  const { lang, pick } = useAdminI18n();
  const [note, setNote] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const { action, label, message, noteLabel, variant } = transition;
  const title = pick(label[0], label[1]);

  return (
    <AdminActionModal
      title={title}
      description={pick(message[0], message[1])}
      submitLabel={title}
      submitBusyLabel={pick("অপেক্ষা করুন…", "Please wait…")}
      cancelLabel={pick("বাতিল", "Cancel")}
      closeLabel={pick("বন্ধ করুন", "Close")}
      danger={variant === "danger"}
      submitDisabled={Boolean(noteLabel) && !note.trim()}
      onClose={onClose}
      onSubmit={async () => {
        try {
          await readAdminJson(
            await adminFetch(`/api/admin/ai-technician-applications/${applicationId}/transition`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action,
                ...(note.trim() ? { note: note.trim() } : {}),
                ...(adminNote.trim() ? { adminNote: adminNote.trim() } : {}),
              }),
            }),
          );
        } catch (e) {
          throw new Error(adminErrorText(e, lang, pick("কাজটি সম্পন্ন হয়নি।", "The action failed.")));
        }
        adminToast.success(pick("আবেদনের অবস্থা আপডেট হয়েছে।", "Application status updated."));
        await onDone();
      }}
    >
      {noteLabel ? (
        <AdminField htmlFor="application-note" label={pick(noteLabel[0], noteLabel[1])}>
          <textarea id="application-note" rows={4} maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} className={adminInputClass()} />
        </AdminField>
      ) : null}
      {transition.adminNote ? (
        <AdminField htmlFor="application-admin-note" label={pick("অ্যাডমিন নোট (ঐচ্ছিক)", "Admin note (optional)")}>
          <textarea id="application-admin-note" rows={3} maxLength={4000} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} className={adminInputClass()} />
        </AdminField>
      ) : null}
      {!noteLabel && !transition.adminNote ? (
        <p className="text-sm text-[var(--pd-admin-app-fg)]">{pick("এগিয়ে যেতে চান?", "Do you want to continue?")}</p>
      ) : null}
    </AdminActionModal>
  );
}

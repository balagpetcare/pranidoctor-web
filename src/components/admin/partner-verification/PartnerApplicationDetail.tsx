"use client";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { translateDoctorCopy } from "@/components/admin/doctors/doctor-copy";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardCheck, FileCheck, House, MapPin, ShieldCheck, UserRound, Stethoscope, ChevronDown } from "lucide-react";
import { ReviewEvidencePreview } from "./ReviewEvidencePreview";
import { AddDoctorPractice, DoctorPracticeEditor, type PetSpeciesOption } from "./DoctorPracticeEditor";
import { PartnerDocumentUpload } from "./PartnerDocumentUpload";
import { PartnerDocumentReview } from "./PartnerDocumentReview";
import { PartnerReviewNav, type ReviewMark, type ReviewNavItem } from "./PartnerReviewNav";
import { PartnerProfileDetailsEditor } from "./PartnerProfileDetailsEditor";
import { OtherPartnerEditors } from "./OtherPartnerEditors";
import { DoctorLocationEditor } from "./DoctorLocationEditor";
import { PartnerCoverageEditor } from "./PartnerCoverageEditor";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";

import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { DoctorErrorState as AdminErrorState } from "@/components/admin/doctors/DoctorErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { adminSectionScrollClass } from "@/components/admin-ui/AdminSectionNav";
import { adminInputClass } from "@/components/admin-ui/form-styles";
import { TechnicianAvatar, technicianDate } from "@/components/admin/ai-technicians/technician-ui";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";

type Role = "DOCTOR" | "AI_TECHNICIAN" | "HEALTH_WORKER";
type Bucket = "PENDING" | "CORRECTION" | "ACTIVE" | "REJECTED" | "SUSPENDED";
type DocState = "MISSING" | "PENDING_REVIEW" | "APPROVED" | "REJECTED";
type Action = "approve" | "reject" | "request_changes" | "suspend" | "reactivate";
type PetReview = {
  submittedAt?: string;
  status: "PENDING_VERIFICATION" | "ACTIVE" | "SUSPENDED" | "REJECTED";
  reviewNote: string | null;
  practiceName: string | null;
  practiceType: string | null;
  practiceAddress: string | null;
  practiceLicenseNo: string | null;
  yearsPracticing: number | null;
  monthlyCases: number | null;
  experienceSummary?: string | null;
  evidenceDocumentIds?: string[];
  confirmedReusableDocumentIds?: string[];
  legacy: boolean;
  history?: { action: Action; at: string; reviewerId: string | null; note: string | null }[];
};

type Detail = {
  petSpeciesOptions: PetSpeciesOption[];
  coverage?: {
    pending: { id: string; areaIds: string[]; createdAt: string } | null;
    selectedIds: string[];
    areas: { id: string; name: string; nameBn: string | null; type: string; parentId: string | null }[];
  };
  row: {
    id: string;
    userId: string;
    role: Role;
    name: string;
    email: string;
    phone: string | null;
    bucket: Bucket;
    reviewNote: string | null;
    reviewedAt: string | null;
    submittedAt: string;
    details: { label: string; value: string }[];
  };
  checklist: { type: string; labelBn: string; hintBn: string; required: boolean; state: DocState; count: number }[];
  documents: {
    id: string;
    type: string;
    title: string | null;
    reviewStatus: Exclude<DocState, "MISSING">;
    reviewNote: string | null;
    awaitingReupload?: boolean;
    createdAt: string;
    fileId: string;
    mimeType: string;
    sizeBytes: number;
    originalName: string;
  }[];
  legacyDocuments: { id: string; type: string; title: string; reviewStatus: string; fileId: string; mimeType: string | null }[];
  serviceBases: { id: string; areaId: string | null; area: { name: string; nameBn: string | null } | null; latitude: number; longitude: number; radiusKm: number; status: string; reviewNote: string | null; createdAt: string }[];
  tracks: {
    kind: "CATTLE_GOAT" | "POULTRY_DUCK" | "PET";
    status: "PENDING_VERIFICATION" | "ACTIVE" | "SUSPENDED" | "REJECTED";
    reviewNote: string | null;
    needsCorrection: boolean;
    practiceName: string | null;
    practiceType: string | null;
    practiceAddress: string | null;
    practiceLicenseNo: string | null;
    petSpecies?: string[];
    petReviews?: Record<string, PetReview>;
    yearsPracticing: number | null;
    monthlyCases: number | null;
  }[];
};

const PET_SPECIES_LABEL: Record<string, string> = { cat: "বিড়াল", dog: "কুকুর", rabbit: "খরগোশ", bird: "পাখি", reptile: "সরীসৃপ", other_pet: "অন্যান্য পোষা প্রাণী" };

const TRACK_LABEL: Record<string, string> = {
  CATTLE_GOAT: "গরু-ছাগল",
  POULTRY_DUCK: "হাঁস-মুরগি",
  PET: "পোষা প্রাণী",
};
const PRACTICE_TYPE: Record<string, string> = {
  CLINIC: "ক্লিনিক",
  HOSPITAL: "পোষা প্রাণীর হাসপাতাল",
  HOME_BASED: "বাসা/চেম্বার",
  OTHER: "অন্যান্য",
};
const TRACK_STATUS: Record<string, { label: string; variant: AdminBadgeVariant }> = {
  PENDING_VERIFICATION: { label: "অপেক্ষমান", variant: "warning" },
  ACTIVE: { label: "অনুমোদিত", variant: "success" },
  SUSPENDED: { label: "স্থগিত", variant: "neutral" },
  REJECTED: { label: "প্রত্যাখ্যাত", variant: "danger" },
};

const ROLE_LABEL: Record<Role, string> = {
  DOCTOR: "ডাক্তার",
  AI_TECHNICIAN: "এআই টেকনিশিয়ান",
  HEALTH_WORKER: "প্রাণী স্বাস্থ্যকর্মী",
};
const BUCKET: Record<Bucket, { label: string; variant: AdminBadgeVariant }> = {
  PENDING: { label: "অপেক্ষমান", variant: "warning" },
  CORRECTION: { label: "সংশোধন চাওয়া হয়েছে", variant: "info" },
  ACTIVE: { label: "অনুমোদিত", variant: "success" },
  REJECTED: { label: "প্রত্যাখ্যাত", variant: "danger" },
  SUSPENDED: { label: "স্থগিত", variant: "neutral" },
};
const DOC_STATE: Record<DocState, { label: string; variant: AdminBadgeVariant }> = {
  MISSING: { label: "জমা হয়নি", variant: "danger" },
  PENDING_REVIEW: { label: "যাচাই বাকি", variant: "warning" },
  APPROVED: { label: "গৃহীত", variant: "success" },
  REJECTED: { label: "প্রত্যাখ্যাত", variant: "danger" },
};
const ACTION_LABEL: Record<Action, string> = {
  approve: "অনুমোদন দিন",
  request_changes: "সংশোধন/বাড়তি কাগজ চাই",
  reject: "প্রত্যাখ্যান",
  suspend: "স্থগিত করুন",
  reactivate: "সক্রিয় করুন",
};
const TYPE_LABEL: Record<string, string> = {
  NID_FRONT: "এনআইডি (সামনে)",
  NID_BACK: "এনআইডি (পিছনে)",
  SELFIE: "সেলফি",
  BVC_CERTIFICATE: "বিভিসি সনদ",
  DEGREE_CERTIFICATE: "ডিগ্রি সনদ",
  TRAINING_CERTIFICATE: "প্রশিক্ষণ সনদ",
  AI_CERTIFICATE: "এআই প্রশিক্ষণ সনদ",
  EXPERIENCE_PROOF: "অভিজ্ঞতার প্রমাণ",
  PET_EXPERIENCE_CERTIFICATE: "পোষা প্রাণীর অভিজ্ঞতার সনদ",
  PET_PRACTICE_PROOF: "প্র্যাকটিসের জায়গার প্রমাণ",
  PET_CLINIC_PHOTO: "ক্লিনিকের ছবি",
  SIGNATURE: "স্বাক্ষর",
  STAMP_SEAL: "সিল/স্ট্যাম্প",
  ORGANIZATION_ID: "প্রতিষ্ঠানের পরিচয়পত্র",
  OTHER: "অন্যান্য",
  PROFILE_PHOTO: "প্রোফাইল ছবি",
  COMPANY_ID: "প্রতিষ্ঠানের আইডি",
  COVER_IMAGE: "কভার ছবি",
};

function actionsFor(b: Bucket): Action[] {
  switch (b) {
    case "PENDING":
      return ["approve", "request_changes", "reject"];
    case "CORRECTION":
      return ["approve", "reject"];
    case "REJECTED":
      return ["approve"];
    case "ACTIVE":
      return ["suspend"];
    case "SUSPENDED":
      return ["reactivate"];
  }
}

function Preview({ fileId, mime, name }: { fileId: string; mime: string | null; name: string }) {
  return <ReviewEvidencePreview fileId={fileId} mime={mime} name={name} />;
}

function PracticeDisclosure({ id, title, badge, children }: {
  id: string; title: string; badge?: React.ReactNode; children: React.ReactNode;
}) {
  return <details id={id} className="scroll-mt-24 rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)]">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
      <span className="flex min-w-0 flex-wrap items-center gap-3 font-semibold">{title}{badge}</span>
      <ChevronDown size={18} className="shrink-0 text-[var(--pd-admin-muted)]" aria-hidden />
    </summary>
    <div className="space-y-4 border-t border-[var(--pd-admin-border)] p-4">{children}</div>
  </details>;
}

function DocumentReviewRow({ document: doc, number, busy, note, allowReupload, onNote, onDecision }: {
  document: Detail["documents"][number]; number: number; busy: boolean; note: string;
  allowReupload: boolean; onNote: (value: string) => void; onDecision: (action: "approve" | "reject" | "request_changes") => void;
}) {
  const { pick, lang, n } = useAdminI18n();
  const [expanded, setExpanded] = useState(false);
  const status = DOC_STATE[doc.reviewStatus];
  return <details onToggle={e => setExpanded(e.currentTarget.open)}
    className="group/document rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)]">
    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-3 focus-visible:outline-2 focus-visible:outline-[var(--pd-admin-primary)] [&::-webkit-details-marker]:hidden">
      <span className="min-w-0 flex-1 basis-36 break-words text-sm font-medium">{n(number)}. {doc.originalName}</span>
      <span className="text-sm text-[var(--pd-admin-muted)]">{new Date(doc.createdAt).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB")}</span>
      <AdminBadge variant={status.variant}>{doc.awaitingReupload ? pick("পুনরায় জমার অপেক্ষায়", "Awaiting re-upload") : lang === "bn" ? status.label : ({ PENDING_REVIEW: "Needs review", APPROVED: "Accepted", REJECTED: "Needs attention", MISSING: "Missing" }[doc.reviewStatus])}</AdminBadge>
      <ChevronDown size={16} className="shrink-0 group-open/document:rotate-180" aria-hidden />
    </summary>
    {expanded && <div className="space-y-3 border-t border-[var(--pd-admin-border)] p-3">
      <div className="max-w-md"><Preview fileId={doc.fileId} mime={doc.mimeType} name={doc.originalName} /></div>
      {doc.reviewNote && <p className="break-words text-sm text-[var(--pd-admin-muted)]">{doc.reviewNote}</p>}
      {!doc.awaitingReupload && (doc.reviewStatus === "PENDING_REVIEW" || allowReupload) && <>
      <label className="block space-y-1 text-sm">
        <span className="font-medium">{pick("সংশোধনের কারণ বা নির্দেশনা", "Reason or correction instructions")}</span>
        <input value={note} disabled={busy} onChange={e => onNote(e.target.value)}
          className="block w-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[var(--pd-admin-primary)]" />
      </label>
      <div className="flex flex-wrap gap-2">
        {doc.reviewStatus === "PENDING_REVIEW" && <AdminActionButton variant="success" disabled={busy} onClick={() => onDecision("approve")}>{pick("গ্রহণ", "Accept")}</AdminActionButton>}
        {doc.reviewStatus === "PENDING_REVIEW" && <AdminActionButton variant="warning" disabled={busy} onClick={() => onDecision("reject")}>{pick("মনোযোগ প্রয়োজন", "Needs attention")}</AdminActionButton>}
        {allowReupload && <AdminActionButton variant="secondary" disabled={busy} onClick={() => onDecision("request_changes")}>{pick("আবার আপলোড চাই", "Request re-upload")}</AdminActionButton>}
      </div>
      </>}
    </div>}
  </details>;
}

const REVIEW_MARK: Record<DocState, ReviewMark> = { APPROVED: "done", PENDING_REVIEW: "todo", REJECTED: "problem", MISSING: "problem" };
const hashView = () => decodeURIComponent(window.location.hash.slice(1));

export type PartnerReviewSection = "application" | "practice" | "locations" | "documents" | "decision" | "activity" | "coverage";

export function PartnerApplicationDetail({ role, id, section, onUpdated }: {
  role: string; id: string; section?: PartnerReviewSection; onUpdated?: () => void;
}) {
  const { lang, pick, n } = useAdminI18n();
  const tr = useCallback((text: string) => translateDoctorCopy(text, lang), [lang]);
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [docNote, setDocNote] = useState<Record<string, string>>({});
  const [trackNote, setTrackNote] = useState<Record<string, string>>({});
  const [evidenceChecked, setEvidenceChecked] = useState<Record<string, boolean>>({});
  const [coverageNote, setCoverageNote] = useState("");
  // The full page shows one section at a time; its name is the hash, so a reload or a shared link opens the same one.
  const [view, setView] = useState(() => (typeof window === "undefined" ? "" : hashView()));
  const speciesTitle = (code: string) => {
    const option = data?.petSpeciesOptions?.find(s => s.code === code);
    return option ? pick(option.labelBn, option.labelEn) : tr(PET_SPECIES_LABEL[code] ?? code);
  };

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await readAdminJson<Detail>(await adminFetch(`/api/admin/partner-verifications/${role}/${id}`)));
      setEvidenceChecked({});
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : tr("তথ্য লোড করা যায়নি"));
      return false;
    }
  }, [role, id, tr]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (section) return;
    const follow = () => setView(hashView());
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [section]);

  useEffect(() => {
    if (!data || section !== "practice") return;
    const hash = window.location.hash;
    if (/^#pet-species-[a-z0-9_]+$/.test(hash)) {
      const target = document.getElementById(hash.slice(1));
      for (let node: HTMLElement | null = target; node; node = node.parentElement) {
        if (node instanceof HTMLDetailsElement) node.open = true;
      }
      target?.scrollIntoView({ block: "start" });
    }
  }, [data, section]);

  async function post(url: string, body: unknown, after?: () => void) {
    const action = (body as { action?: string }).action;
    if ((action === "reject" || action === "suspend") && !await adminConfirm({
      message: action === "reject" ? pick("এই আবেদন বা নথি প্রত্যাখ্যান করবেন?", "Reject this application or document?") : pick("এটি স্থগিত করবেন?", "Suspend this item?"),
      title: pick("সিদ্ধান্ত নিশ্চিত করুন", "Confirm decision"),
      confirmLabel: pick("নিশ্চিত করুন", "Confirm"),
      cancelLabel: pick("বাতিল", "Cancel"), danger: true,
    })) return;
    setBusy(true);
    setMsg(null);
    setSuccess(false);
    try {
      await readAdminJson(
        await adminFetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      after?.();
      if (await load()) { setSuccess(true); onUpdated?.(); }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : tr("কাজটি সম্পন্ন হয়নি"));
    } finally {
      setBusy(false);
    }
  }

  const decide = async (action: Action) => {
    if ((action === "reject" || action === "request_changes") && !note.trim()) {
      setMsg(tr("কারণ বা কী কী কাগজ/সংশোধন লাগবে তা লিখুন। আবেদনকারী এটি দেখতে পাবেন।"));
      return;
    }
    const open = data?.checklist.filter((c) => c.required && c.state !== "APPROVED").length ?? 0;
    if (action === "approve" && open > 0 && !await adminConfirm({
      title: pick("নথি যাচাই বাকি", "Documents still open"),
      message: pick(`${n(open)}টি আবশ্যিক নথি এখনো গৃহীত হয়নি। তবু অনুমোদন দেবেন?`, `${n(open)} required documents are not accepted yet. Approve anyway?`),
      confirmLabel: pick("অনুমোদন দিন", "Approve"), cancelLabel: pick("বাতিল", "Cancel"),
    })) return;
    void post(
      `/api/admin/partner-verifications/${role}/${id}/decision`,
      { action, ...(note.trim() ? { note: note.trim() } : {}) },
      () => setNote(""),
    );
  };

  const decideDoc = (docId: string, action: "approve" | "reject" | "request_changes") => {
    const n = docNote[docId]?.trim();
    if ((action === "reject" || action === "request_changes") && !n) {
      setMsg(pick("সংশোধনের কারণ বা নির্দেশনা লিখুন।", "Enter a reason or correction instructions."));
      return;
    }
    void post(`/api/admin/partner-documents/${docId}/decision`, { action, ...(n ? { note: n } : {}) });
  };

  const decideTrack = (kind: string, action: Action, species?: string) => {
    const n = trackNote[species ?? kind]?.trim();
    if ((action === "reject" || action === "request_changes") && !n) {
      setMsg(tr("ট্র্যাকের সিদ্ধান্তে কারণ বা নির্দেশনা লিখুন।"));
      return;
    }
    void post(`/api/admin/partner-verifications/${role}/${id}/tracks/${kind}/decision`, {
      action,
      ...(species ? { species } : {}),
      ...(species && evidenceChecked[species] ? { evidenceReviewed: true } : {}),
      ...(n ? { note: n } : {}),
    });
  };

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <AdminLoadingState message={tr("আবেদন লোড হচ্ছে…")} />;

  const { row } = data;
  const b = BUCKET[row.bucket];
  const documentTypes = [
    ...data.checklist,
    ...Array.from(new Set(data.documents.filter(d => !data.checklist.some(c => c.type === d.type)).map(d => d.type)))
      .map(type => ({ type, labelBn: TYPE_LABEL[type] ?? type, hintBn: "", required: false,
        state: "PENDING_REVIEW" as DocState, count: data.documents.filter(d => d.type === type).length })),
  ];
  const unaccepted = data.checklist.filter((c) => c.required && c.state !== "APPROVED").length;
  const requiredCount = data.checklist.filter((c) => c.required).length;
  const navItems: ReviewNavItem[] = [
    { view: "application", label: pick("আবেদনের তথ্য", "Application"), icon: ClipboardCheck },
    ...(data.coverage ? [{ view: "coverage", label: pick("সার্ভিস কভারেজ", "Service coverage"), icon: MapPin,
      mark: data.coverage.pending || !data.coverage.selectedIds.length ? "todo" as const : "done" as const }] : []),
    ...(row.role === "DOCTOR" ? [
      { view: "practice", label: pick("কাজের ক্ষেত্র", "Practice"), icon: Stethoscope },
      { view: "locations", label: pick("হোম ভিজিটের অবস্থান", "Home visit locations"), icon: House },
    ] : []),
    { view: "documents", label: pick("ডকুমেন্ট", "Documents"), icon: FileCheck, mark: unaccepted ? "todo" : "done",
      children: documentTypes.map((c) => ({ view: "documents/" + c.type, label: tr(c.labelBn), required: c.required,
        mark: c.state === "MISSING" && !c.required ? "none" as const : REVIEW_MARK[c.state] })) },
    { view: "decision", label: pick("সিদ্ধান্ত", "Decision"), icon: ShieldCheck, mark: row.bucket === "PENDING" || row.bucket === "CORRECTION" ? "todo" : "none" },
  ];
  const steps = navItems.flatMap((item) => [{ view: item.view, label: item.label }, ...(item.children ?? [])]);
  const currentView = steps.some((step) => step.view === view) ? view : "application";
  const shown = section ?? currentView.split("/")[0];
  const documentType = section ? undefined : documentTypes.find((c) => c.type === currentView.split("/")[1]);
  const visible = (name: PartnerReviewSection) => shown === name;
  // Editors with unsaved input stay mounted on the full page while another section is open.
  const mounted = (name: PartnerReviewSection) => !section || visible(name);
  const openView = (target: string) => {
    window.history.replaceState(window.history.state, "", "#" + target);
    setView(target);
    window.scrollTo({ top: 0 });
  };
  const fieldClass = adminInputClass();
  const muted = "text-sm text-[var(--pd-admin-muted)]";
  const noteField = (key: string, label: string) => (
    <label className="mt-3 block space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <input className={fieldClass} value={trackNote[key] ?? ""} disabled={busy}
        onChange={(e) => setTrackNote((m) => ({ ...m, [key]: e.target.value }))} />
    </label>
  );
  const actionButtons = (actions: Action[], run: (a: Action) => void) => (
    <div className="mt-3 flex flex-wrap gap-2">
      {actions.map((a) => <AdminActionButton key={a} disabled={busy}
        variant={a === "approve" || a === "reactivate" ? "success" : a === "reject" ? "danger" : a === "request_changes" || a === "suspend" ? "warning" : "secondary"}
        onClick={() => run(a)}>{tr(ACTION_LABEL[a])}</AdminActionButton>)}
    </div>
  );
  const trackActions = (status: string): Action[] => status === "PENDING_VERIFICATION"
    ? ["approve", "request_changes", "reject"] : status === "ACTIVE" ? ["suspend"]
      : status === "SUSPENDED" ? ["reactivate"] : ["approve"];
  const itemClass = "rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4";
  const facts = (entries: [string, string | number | null | undefined][]) => (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
      {entries.map(([label, value]) => <div key={label} className="min-w-0">
        <dt className={muted}>{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words font-medium">{value ?? "—"}</dd>
      </div>)}
    </dl>
  );
  const evidenceCards = (ids: string[] | undefined, shared: string[] = []) => {
    const docs = (ids ?? []).map(docId => data.documents.find(d => d.id === docId)).filter(
      (d): d is Detail["documents"][number] => !!d,
    );
    return <div className="space-y-3">
      <h4 className="font-semibold">{pick("সংযুক্ত প্রমাণপত্র", "Attached evidence")}</h4>
      {!docs.length ? <p className={muted}>{pick("সংযুক্ত নথি পাওয়া যায়নি।", "No linked documents available.")}</p> :
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{docs.map(d => <div key={d.id} className={itemClass + " space-y-2"}>
          <Preview fileId={d.fileId} mime={d.mimeType} name={d.originalName} />
          <p className="break-words text-sm font-medium">{tr(TYPE_LABEL[d.type] ?? d.type)}</p>
          <p className={"break-all " + muted}>{d.originalName}</p>
          {shared.includes(d.id) && <p className={muted}>{pick("অন্য প্রজাতিতেও যুক্ত। এই প্রজাতির জন্য প্রযোজ্যতা যাচাই করুন।", "Also linked to another species. Verify relevance to this species.")}</p>}
          <AdminBadge variant={DOC_STATE[d.reviewStatus].variant}>{tr(DOC_STATE[d.reviewStatus].label)}</AdminBadge>
          {d.reviewNote && <p className={muted}>{d.reviewNote}</p>}
          {d.reviewStatus === "PENDING_REVIEW" && <>
            <label className="block space-y-1 text-sm"><span>{pick("বাতিলের কারণ", "Reason for rejection")}</span>
              <input className={fieldClass} value={docNote[d.id] ?? ""} disabled={busy}
                onChange={e => setDocNote(m => ({ ...m, [d.id]: e.target.value }))} />
            </label>
            <div className="flex flex-wrap gap-2">
              <AdminActionButton disabled={busy} variant="secondary" onClick={() => decideDoc(d.id, "approve")}>{pick("নথি গ্রহণ", "Approve document")}</AdminActionButton>
              <AdminActionButton disabled={busy} variant="danger" onClick={() => decideDoc(d.id, "reject")}>{pick("নথি প্রত্যাখ্যান", "Reject document")}</AdminActionButton>
            </div>
          </>}
        </div>)}</div>}
    </div>;
  };
  const trackDecision = (kind: string, status: string, species?: string, awaitingResubmission = false, verifyEvidence = false) => <>
    {noteField(species ?? kind, pick("সিদ্ধান্তের কারণ বা সংশোধনের নির্দেশনা", "Decision reason or correction instructions"))}
    {species && verifyEvidence && (status === "PENDING_VERIFICATION" || status === "SUSPENDED") && <label className="mt-3 flex items-start gap-2 text-sm">
      <input type="checkbox" checked={!!evidenceChecked[species]} disabled={busy}
        onChange={e => setEvidenceChecked(m => ({ ...m, [species]: e.target.checked }))} />
      {pick("এই প্রজাতির জন্য প্রমাণপত্রের প্রযোজ্যতা যাচাই করেছি", "I verified the evidence for this species")}
    </label>}
    <div className="mt-3 flex flex-wrap gap-2">{(species && status === "ACTIVE" ? ["request_changes" as Action, ...trackActions(status)] : trackActions(status).filter(action => !awaitingResubmission || action !== "approve")).map(action =>
      <AdminActionButton key={action} disabled={busy || (!!species && verifyEvidence && (action === "approve" || action === "reactivate") && !evidenceChecked[species])} variant={action === "approve" || action === "reactivate" ? "success" : action === "reject" ? "danger" : action === "request_changes" || action === "suspend" ? "warning" : "secondary"}
        onClick={() => decideTrack(kind, action, species)}>
        {action === "request_changes" ? (status === "ACTIVE" && species
          ? pick("প্রমাণপত্র পুনরায় যাচাই চান", "Request evidence re-verification")
          : pick("সংশোধন ও পুনরায় জমার অনুরোধ", "Request changes and resubmission")) : tr(ACTION_LABEL[action])}
      </AdminActionButton>)}</div>
  </>;
  const nextPending = documentTypes.find((c) => c.type !== documentType?.type && c.state === "PENDING_REVIEW");
  const reviewed = <>
    {mounted("application") && <div id="application" hidden={!visible("application")} className={adminSectionScrollClass}>
      <AdminFormSection title={<span className="flex items-center gap-2"><ClipboardCheck size={19} />{tr("আবেদনের তথ্য")}</span>}
        description={tr("আবেদনকারীর দেওয়া পেশাগত তথ্য")}>
        {role === "DOCTOR" && <AdminActionButton href={`/admin/doctors/${id}/edit`} variant="secondary">
          {pick("প্রোফাইল ও ফি সম্পাদনা", "Edit profile and fees")}</AdminActionButton>}
        {(role === "AI_TECHNICIAN" || role === "HEALTH_WORKER") && <OtherPartnerEditors role={role} id={id} onSaved={load} />}
        <PartnerProfileDetailsEditor userId={row.userId} onSaved={load} />
        {row.details.length ? facts(row.details.map((d) => [tr(d.label), d.value]))
          : <p className={muted}>{pick("পেশাগত তথ্য নেই।", "No professional details provided.")}</p>}
      </AdminFormSection>
    </div>}
    {mounted("coverage") && data.coverage && <div id="coverage" hidden={!visible("coverage")} className={adminSectionScrollClass}><AdminFormSection
      title={pick("সার্ভিস কভারেজ", "Service coverage")}
      description={pick("অনুমোদিত এলাকা এবং পরিবর্তনের আবেদন যাচাই করুন।", "Review current coverage and requested changes.")}>
      {[
        { label: pick("বর্তমান কভারেজ", "Current coverage"), ids: data.coverage.selectedIds },
        ...(data.coverage.pending ? [{ label: pick("প্রস্তাবিত কভারেজ", "Requested coverage"), ids: data.coverage.pending.areaIds }] : []),
      ].map((group) => <div key={group.label} className="space-y-2">
        <h3 className="font-semibold">{group.label}</h3>
        {group.ids.length ? <ul className="flex flex-wrap gap-2">{group.ids.map((id) => {
          const area = data.coverage?.areas.find((a) => a.id === id);
          return <li key={id} className="rounded-lg border border-[var(--pd-admin-border)] px-3 py-2 text-sm">
            {area ? (lang === "bn" ? area.nameBn ?? area.name : area.name) : id}
            {area && <span className="ml-2 text-[var(--pd-admin-muted)]">{area.type === "DISTRICT" ? pick("জেলা", "District") :
              area.type === "UPAZILA" ? pick("উপজেলা", "Upazila") : area.type === "UNION" ? pick("ইউনিয়ন", "Union") : area.type}</span>}
          </li>;
        })}</ul> : <p className="text-sm text-[var(--pd-admin-muted)]">—</p>}
      </div>)}
      <PartnerCoverageEditor key={data.coverage.selectedIds.join(",")} role={row.role} id={id}
        selectedIds={data.coverage.selectedIds} areas={data.coverage.areas} onSaved={load} />
      {data.coverage.pending && <>
        <label className="block space-y-1 text-sm"><span>{pick("সিদ্ধান্তের কারণ", "Decision reason")}</span>
          <input className={fieldClass} value={coverageNote} onChange={(e) => setCoverageNote(e.target.value)} disabled={busy} />
        </label>
        {actionButtons(["approve", "request_changes", "reject"], (action) => {
          const requestId = data.coverage?.pending?.id;
          if (!requestId) return;
          if (action !== "approve" && !coverageNote.trim()) { setMsg(tr("সিদ্ধান্তের কারণ লিখুন।")); return; }
          void post("/api/admin/partner-verifications/" + role + "/" + id + "/coverage/" + requestId + "/decision",
            { action, ...(coverageNote.trim() ? { note: coverageNote.trim() } : {}) }, () => setCoverageNote(""));
        })}
      </>}
    </AdminFormSection></div>}
    {(section || role === "DOCTOR") && (visible("practice") || visible("locations")) && <div id="practice" className={adminSectionScrollClass + " space-y-5"}>
      {visible("locations") && role === "DOCTOR" && <AdminFormSection
        title={<span className="flex items-center gap-2"><MapPin size={19} />{tr("হোম ভিজিটের সেবা-লোকেশন")}</span>}
        description={tr("স্থানাঙ্ক ব্যক্তিগত। অবস্থান ও ব্যাসার্ধ যাচাই করে সিদ্ধান্ত দিন।")}>
        <div className="grid gap-4 lg:grid-cols-2">{data.serviceBases.map((base) => <div key={base.id} className={itemClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">{tr("ব্যাসার্ধ")} {n(base.radiusKm)} {tr("কিমি")}</span>
            <AdminBadge variant={TRACK_STATUS[base.status]?.variant ?? "neutral"}>{tr(TRACK_STATUS[base.status]?.label ?? base.status)}</AdminBadge>
          </div>
          <p className="mt-2">{(lang === "bn" ? base.area?.nameBn ?? base.area?.name : base.area?.name) ?? tr("আগের অবস্থান")}</p>
          <details className={"mt-2 " + muted}><summary className="cursor-pointer">{tr("ব্যক্তিগত স্থানাঙ্ক")}</summary>
            <p className="break-all">{base.latitude}, {base.longitude}</p>
          </details>
          <p className={"mt-2 " + muted}>{new Date(base.createdAt).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")}</p>
          {base.reviewNote && <p className="mt-2 text-sm">{base.reviewNote}</p>}
          {(base.status === "ACTIVE" || base.status === "PENDING_VERIFICATION") &&
            <DoctorLocationEditor doctorId={id} initial={base} onSaved={load} />}
          {(base.status === "PENDING_VERIFICATION" || base.status === "ACTIVE") && <>
            {noteField(base.id, tr("সিদ্ধান্তের কারণ"))}
            {actionButtons(base.status === "ACTIVE" ? ["suspend"] : ["approve", "reject"], (action) => {
              const note = trackNote[base.id]?.trim();
              if (action !== "approve" && !note) { setMsg(tr("সিদ্ধান্তের কারণ লিখুন।")); return; }
              void post("/api/admin/partner-verifications/" + role + "/" + id + "/service-bases/" + base.id + "/decision",
                { action, ...(note ? { note } : {}) });
            })}
          </>}
        </div>)}</div>
        <DoctorLocationEditor doctorId={id} onSaved={load} />
      </AdminFormSection>}
      {visible("practice") && role === "DOCTOR" && <AdminFormSection
        title={<span className="flex items-center gap-2"><Stethoscope size={19} />{tr("প্র্যাকটিস ট্র্যাক")}</span>}
        description={pick("বিভাগ খুলে তথ্য, প্রমাণপত্র ও সিদ্ধান্ত দেখুন।", "Expand a section to review details, evidence and decisions.")}>
        <div className="space-y-3">{data.tracks.map((t) => t.kind === "PET"
          ? <PracticeDisclosure key={t.kind} id="practice-pets" title={tr(TRACK_LABEL.PET)}
              badge={<span className={muted}>{pick("প্রজাতিভিত্তিক", "By species")} · {n(Object.keys(t.petReviews ?? {}).length)}</span>}>
            {Object.entries(t.petReviews ?? {}).map(([species, r]) => <PracticeDisclosure key={species}
              id={"pet-species-" + species} title={speciesTitle(species)}
              badge={<AdminBadge variant={TRACK_STATUS[r.status]?.variant ?? "neutral"}>{r.status === "PENDING_VERIFICATION" && r.reviewNote ? pick("সংশোধন চাওয়া হয়েছে", "Changes requested") : tr(TRACK_STATUS[r.status]?.label ?? r.status)}</AdminBadge>}>
            {facts([[tr("প্র্যাকটিসের নাম"), r.practiceName], [tr("ধরন"), r.practiceType ? tr(PRACTICE_TYPE[r.practiceType] ?? r.practiceType) : null],
              [tr("ঠিকানা"), r.practiceAddress], [tr("লাইসেন্স"), r.practiceLicenseNo],
              [tr("অভিজ্ঞতা (বছর)"), r.yearsPracticing], [tr("মাসিক কেস"), r.monthlyCases],
              [tr("প্রজাতির অভিজ্ঞতার বিবরণ"), r.experienceSummary],
              [tr("সিদ্ধান্তের মন্তব্য"), r.reviewNote]])}
            <DoctorPracticeEditor key={species + ":" + (r.submittedAt ?? "")} doctorId={id} kind="PET" species={species}
              initial={r} documents={data.documents} onSaved={load} />
            {evidenceCards(r.evidenceDocumentIds, (r.evidenceDocumentIds ?? []).filter(docId =>
              Object.entries(t.petReviews ?? {}).some(([other, review]) => other !== species && review.evidenceDocumentIds?.includes(docId))))}
            {r.legacy && <p className={"mt-3 " + muted}>{tr("পুরোনো যৌথ আবেদন থেকে এসেছে। প্রজাতির প্রমাণ যাচাই করুন।")}</p>}
            {!!r.history?.length && <details className={"mt-3 " + muted}><summary className="cursor-pointer">{tr("সিদ্ধান্তের ইতিহাস")}</summary>
              <ul className="space-y-1">{r.history.map((event, index) => <li key={event.at + index}>
                {tr(ACTION_LABEL[event.action])} · {new Date(event.at).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")}
                {event.reviewerId ? " · " + event.reviewerId : ""}{event.note ? " · " + event.note : ""}
              </li>)}</ul>
            </details>}
            {trackDecision("PET", r.status, species, r.status === "PENDING_VERIFICATION" && !!r.reviewNote,
              !!r.history?.some(event => event.action === "request_changes") || (r.evidenceDocumentIds ?? []).some(docId =>
                Object.entries(t.petReviews ?? {}).some(([other, review]) => other !== species && review.evidenceDocumentIds?.includes(docId))))}
          </PracticeDisclosure>)}
            {!Object.keys(t.petReviews ?? {}).length && <p className={muted}>{pick("কোনো প্রজাতির আবেদন নেই।", "No species applications.")}</p>}
          </PracticeDisclosure>
          : <PracticeDisclosure key={t.kind} id={"practice-" + t.kind} title={tr(TRACK_LABEL[t.kind])}
              badge={<AdminBadge variant={TRACK_STATUS[t.status]?.variant ?? "neutral"}>{t.needsCorrection ? tr("সংশোধন চাওয়া হয়েছে") : tr(TRACK_STATUS[t.status]?.label ?? t.status)}</AdminBadge>}>
            {t.reviewNote && <p className={"mt-2 " + muted}>{t.reviewNote}</p>}
            <DoctorPracticeEditor doctorId={id} kind={t.kind} initial={t} documents={data.documents} onSaved={load} />
            <p className={muted}>{pick("সাধারণ নথিগুলো প্রোফাইলের সঙ্গে জমা দেওয়া হয়েছে। এই ট্র্যাকের সঙ্গে আলাদা নথি সংযুক্ত নেই।", "These general documents belong to the profile. This track has no separate document links.")}</p>
            {evidenceCards(data.documents.filter(d => ["BVC_CERTIFICATE", "DEGREE_CERTIFICATE", "EXPERIENCE_PROOF"].includes(d.type)).map(d => d.id))}
            {trackDecision(t.kind, t.status)}
          </PracticeDisclosure>)}</div>
        <AddDoctorPractice doctorId={id} tracks={data.tracks} speciesOptions={data.petSpeciesOptions ?? []} documents={data.documents} onSaved={load} />
        {data.tracks.some((t) => t.kind === "PET" && !Object.keys(t.petReviews ?? {}).length) &&
          <p className={muted}>{tr("কোনো প্রজাতির আবেদন নেই।")}</p>}
      </AdminFormSection>}
      {((visible("practice") && !data.tracks.length) || (visible("locations") && !data.serviceBases?.length)) && <AdminFormSection
        title={visible("locations") ? pick("হোম ভিজিটের অবস্থান", "Home visit locations") : pick("কাজের ক্ষেত্র", "Practice areas")}>
        <p className={muted}>{pick("কাজের ক্ষেত্র বা হোম ভিজিট লোকেশন জমা হয়নি।", "No practice areas or home visit locations submitted.")}</p>
      </AdminFormSection>}
    </div>}
    {visible("documents") && documentType && <PartnerDocumentReview key={documentType.type}
      title={tr(documentType.labelBn)} hint={documentType.hintBn ? tr(documentType.hintBn) : ""} required={documentType.required}
      documents={data.documents.filter(d => d.type === documentType.type)} busy={busy} allowReupload={role === "DOCTOR"}
      notes={docNote} onNote={(docId, value) => setDocNote(m => ({ ...m, [docId]: value }))} onDecision={decideDoc}
      onNextPending={nextPending ? () => openView("documents/" + nextPending.type) : null}
      upload={data.checklist.some(c => c.type === documentType.type)
        ? <PartnerDocumentUpload role={role} id={id} types={data.checklist} fixedType={documentType.type} onUploaded={load} /> : null} />}
    {visible("documents") && !documentType && <div id="documents" className={adminSectionScrollClass + " space-y-5"}>
      {!section && <AdminCard flush title={pick("সব নথি", "All documents")}
        subtitle={pick("যাচাই করতে নথির নামে চাপুন। * চিহ্নিতগুলো আবশ্যিক।", "Choose a document to review it. * Required.")}>
        <ul className="divide-y divide-[var(--pd-admin-border)]">{documentTypes.map((c) => <li key={c.type}>
          <button type="button" onClick={() => openView("documents/" + c.type)}
            className="flex w-full items-center gap-3 px-5 py-3.5 text-start text-sm hover:bg-[var(--pd-admin-app-bg)] focus-visible:outline-2 focus-visible:outline-[#ff6c2f]">
            <FileCheck className="size-4 shrink-0 text-[var(--pd-admin-muted)]" aria-hidden />
            <span className="min-w-0 flex-1 break-words font-medium text-[var(--pd-admin-app-fg)]">{tr(c.labelBn)}{c.required ? <span className="text-red-600"> *</span> : null}</span>
            <AdminBadge variant={c.state === "MISSING" && !c.required ? "neutral" : DOC_STATE[c.state].variant}>{tr(DOC_STATE[c.state].label)}{c.count > 1 ? " (" + n(c.count) + ")" : ""}</AdminBadge>
            <ChevronRight className="size-4 shrink-0 text-[var(--pd-admin-muted)]" aria-hidden />
          </button></li>)}</ul>
      </AdminCard>}
      {section && <><PartnerDocumentUpload role={role} id={id} types={data.checklist} onUploaded={load} />
      <AdminFormSection title={<span className="flex items-center gap-2"><FileCheck size={19} />{tr("ডকুমেন্ট চেকলিস্ট")}</span>}
        description={pick("বিস্তারিত দেখতে প্রতিটি সারি খুলুন। * চিহ্নিতগুলো বাধ্যতামূলক।", "Expand a row to review its documents. * Required.")}>
        <div className="divide-y divide-[var(--pd-admin-border)] overflow-hidden rounded-lg border border-[var(--pd-admin-border)]">
          {documentTypes.map((c, index) => {
            const documents = data.documents.filter(d => d.type === c.type);
            return <details key={c.type} className="group">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-3 py-3 focus-visible:outline-2 focus-visible:outline-[var(--pd-admin-primary)] sm:px-4 [&::-webkit-details-marker]:hidden">
                <span className="min-w-7 text-sm tabular-nums text-[var(--pd-admin-muted)]">{n(index + 1)}.</span>
                <span className="min-w-0 flex-1 basis-36 break-words text-sm font-semibold">{tr(c.labelBn)}{c.required ? " *" : ""}</span>
                <AdminBadge variant={DOC_STATE[c.state].variant}>{tr(DOC_STATE[c.state].label)}{c.count > 1 ? " (" + n(c.count) + ")" : ""}</AdminBadge>
                <ChevronDown size={18} className="shrink-0 text-[var(--pd-admin-muted)] group-open:rotate-180" aria-hidden />
              </summary>
              <div className="space-y-3 border-t border-[var(--pd-admin-border)] bg-[var(--pd-admin-app-bg)] p-3 sm:p-4">
                {c.hintBn && <p className={muted}>{tr(c.hintBn)}</p>}
                {!documents.length && <p className={muted}>{pick("এই ধরনের কোনো নথি জমা হয়নি।", "No documents submitted for this type.")}</p>}
                {documents.map((d, documentIndex) => <DocumentReviewRow key={d.id} document={d}
                  number={documentIndex + 1} busy={busy} allowReupload={role === "DOCTOR"} note={docNote[d.id] ?? ""}
                  onNote={value => setDocNote(m => ({ ...m, [d.id]: value }))}
                  onDecision={action => decideDoc(d.id, action)} />)}
              </div>
            </details>;
          })}
        </div>
      </AdminFormSection></>}
      {!!data.legacyDocuments.length && <AdminFormSection title={tr("আগের আবেদন প্রক্রিয়ার ডকুমেন্ট")}
        description={tr("এআই টেকনিশিয়ানের আগের আবেদন থেকে (শুধু দেখার জন্য)")}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{data.legacyDocuments.map((d) => <div key={d.id} className={itemClass + " space-y-2"}>
          <Preview fileId={d.fileId} mime={d.mimeType} name={d.title} /><p className="font-medium">{tr(TYPE_LABEL[d.type] ?? d.title)}</p>
          <AdminBadge variant="neutral">{tr(DOC_STATE[d.reviewStatus as DocState]?.label ?? d.reviewStatus)}</AdminBadge>
        </div>)}</div>
      </AdminFormSection>}
    </div>}
  </>;
  const decision = <>
    {visible("decision") && <div id="decision" className={adminSectionScrollClass + " space-y-5"}>
      {!section && <AdminCard flush title={pick("আবশ্যিক নথির অবস্থা", "Required documents")}
        subtitle={pick(`${n(requiredCount)}টির মধ্যে ${n(requiredCount - unaccepted)}টি গৃহীত`, `${n(requiredCount - unaccepted)} of ${n(requiredCount)} accepted`)}>
        <ul className="divide-y divide-[var(--pd-admin-border)]">{data.checklist.filter(c => c.required).map(c => <li key={c.type}
          className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
          <span className="min-w-0 flex-1 break-words font-medium text-[var(--pd-admin-app-fg)]">{tr(c.labelBn)}</span>
          <AdminBadge variant={DOC_STATE[c.state].variant}>{tr(DOC_STATE[c.state].label)}</AdminBadge>
          {c.state !== "APPROVED" && <AdminActionButton variant="secondary" onClick={() => openView("documents/" + c.type)}>{pick("খুলুন", "Open")}</AdminActionButton>}
        </li>)}</ul>
      </AdminCard>}
      <AdminFormSection title={<span className="flex items-center gap-2"><ShieldCheck size={19} />{role === "DOCTOR" ? pick("পেশাগত অনুমোদন", "Professional approval") : tr("সিদ্ধান্ত")}</span>}
        description={role === "DOCTOR"
          ? pick("আবশ্যিক নথি যাচাই করে এখানে পেশাগত অনুমোদন দিন। সংশোধন চাইলে কারণ লিখুন।", "Review required documents, then approve the professional profile here. Add a reason to request changes.")
          : pick("সংশোধন বা প্রত্যাখ্যানের কারণ আবেদনকারী দেখতে পাবেন।", "The applicant can see reasons for changes or rejection.")}>
        {role === "DOCTOR" && row.bucket !== "ACTIVE" && <>
          <AdminBadge variant={b.variant}>{tr(b.label)}</AdminBadge>
          {data.checklist.some(c => c.required && c.state !== "APPROVED") && <p className="text-sm text-[var(--pd-admin-muted)]">
            {pick("অনুমোদনের আগে সব আবশ্যিক নথি গ্রহণ করতে হবে।", "All required documents must be accepted before approval.")}
          </p>}
          {section && <AdminActionButton href={`/admin/doctors/${encodeURIComponent(id)}?section=documents`} variant="secondary">
            {pick("নথি যাচাই করুন", "Review documents")}
          </AdminActionButton>}
        </>}
        {row.reviewNote && <p className={muted}>{tr("সর্বশেষ মন্তব্য:")} {row.reviewNote}</p>}
        <label className="block space-y-2 text-sm"><span className="font-medium">{pick("সিদ্ধান্তের মন্তব্য", "Decision note")}</span>
          <textarea className={fieldClass} rows={4} maxLength={1000} value={note} disabled={busy}
            onChange={(e) => setNote(e.target.value)}
            placeholder={pick("প্রয়োজনীয় সংশোধন বা কারণ লিখুন", "Enter required changes or a reason")} />
        </label>
        {role === "DOCTOR" && actionsFor(row.bucket).includes("approve") ? <>
          <AdminActionButton variant="success" disabled={busy || data.checklist.some(c => c.required && c.state !== "APPROVED")} onClick={() => decide("approve")}>
            {pick("পেশাগত অনুমোদন দিন", "Approve professional profile")}
          </AdminActionButton>
          {actionButtons(actionsFor(row.bucket).filter(a => a !== "approve"), (a) => void decide(a))}
        </> : actionButtons(actionsFor(row.bucket), (a) => void decide(a))}
      </AdminFormSection>
    </div>}
  </>;
  const notices = (msg || success) && <AdminToastNotice message={msg || pick("সিদ্ধান্ত সংরক্ষিত হয়েছে।", "Decision saved.")}
    kind={msg ? "error" : "success"} onDismiss={() => { setMsg(null); setSuccess(false); }} />;

  if (!section) {
    const at = steps.findIndex((step) => step.view === currentView);
    const previous = steps[at - 1];
    const next = steps[at + 1];
    const profileHref = row.role === "DOCTOR" ? `/admin/doctors/${id}` : row.role === "AI_TECHNICIAN" ? `/admin/ai-technicians/${id}` : null;
    return <div className="w-full min-w-0 space-y-5" lang={lang}>
      <AdminPageHeader title={pick("আবেদন যাচাই", "Application review")}
        description={pick("পরিচয়, পেশাগত যোগ্যতা ও সেবার তথ্য যাচাই করুন।", "Review identity, credentials and service information.")}
        actions={profileHref ? <AdminActionButton href={profileHref} variant="secondary">
          <UserRound className="size-4" aria-hidden />{pick("প্রোফাইল দেখুন", "View profile")}
        </AdminActionButton> : null} />

      <AdminCard>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <TechnicianAvatar name={row.name} size="lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="break-words text-xl font-semibold text-[var(--pd-admin-app-fg)]">{row.name}</h2>
            <p className={"break-words " + muted}>{[row.phone, row.email].filter(Boolean).join(" · ") || "—"}</p>
            <div className="flex flex-wrap gap-2">
              <AdminBadge variant={b.variant}>{tr(b.label)}</AdminBadge>
              <AdminBadge>{tr(ROLE_LABEL[row.role])}</AdminBadge>
            </div>
          </div>
          <dl className="text-sm sm:text-end">
            <dt className={muted}>{pick("আবেদনের সময়", "Submitted")}</dt>
            <dd className="mt-1 font-medium text-[var(--pd-admin-app-fg)]">{technicianDate(row.submittedAt, lang)}</dd>
          </dl>
        </div>
      </AdminCard>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5 lg:sticky lg:top-[calc(var(--bs-topbar-height)+0.5rem)] lg:max-h-[calc(100vh-var(--bs-topbar-height)-1rem)] lg:overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
          <PartnerReviewNav items={navItems} view={currentView} onView={openView} />
          <AdminCard>
            <div className="space-y-2 text-sm">
              <p className="flex justify-between gap-3">
                <span className={muted}>{pick("আবশ্যিক নথি গৃহীত", "Required documents accepted")}</span>
                <span className="font-semibold text-[var(--pd-admin-app-fg)]">{n(requiredCount - unaccepted)}/{n(requiredCount)}</span>
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--pd-admin-border)]" aria-hidden>
                <div className="h-full rounded-full bg-[#ff6c2f]" style={{ width: `${requiredCount ? ((requiredCount - unaccepted) / requiredCount) * 100 : 100}%` }} />
              </div>
            </div>
          </AdminCard>
        </div>
        <div className="min-w-0 space-y-5">
          {reviewed}
          {decision}
          <div className="flex items-center justify-between gap-3">
            {previous ? <AdminActionButton variant="secondary" onClick={() => openView(previous.view)}>
              <ChevronLeft className="size-4 shrink-0" aria-hidden />{previous.label}
            </AdminActionButton> : <span />}
            {next ? <AdminActionButton variant="secondary" onClick={() => openView(next.view)}>
              {next.label}<ChevronRight className="size-4 shrink-0" aria-hidden />
            </AdminActionButton> : null}
          </div>
        </div>
      </div>
      {notices}
    </div>;
  }

  return <div className="w-full min-w-0 space-y-5" lang={lang}>
    {reviewed}
    {decision}
    {section === "activity" && <AdminFormSection title={pick("সংরক্ষিত যাচাইয়ের ইতিহাস", "Recorded review history")}>
      {row.reviewedAt && <p className="text-sm">
        {pick("সর্বশেষ আবেদন যাচাই", "Last application review")} · {new Date(row.reviewedAt).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")}
      </p>}
      {row.reviewNote && <p className={"mt-2 " + muted}>{row.reviewNote}</p>}
      {data.tracks.flatMap((track) => Object.entries(track.petReviews ?? {}).flatMap(([species, review]) =>
        (review.history ?? []).map((event, index) => <div key={species + event.at + index} className="border-b border-[var(--pd-admin-border)] py-3 text-sm">
          <p className="font-medium">{speciesTitle(species)} · {tr(ACTION_LABEL[event.action])}</p>
          <p className={muted}>{new Date(event.at).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")}</p>
          {event.note && <p className={muted}>{event.note}</p>}
        </div>)))}
      {!row.reviewedAt && !data.tracks.some((track) => Object.values(track.petReviews ?? {}).some((review) => !!review.history?.length)) &&
        <p className={muted}>{pick("সংরক্ষিত যাচাইয়ের ইতিহাস নেই।", "No recorded review history available.")}</p>}
    </AdminFormSection>}
    {notices}
  </div>;
}

"use client";

import dynamic from "next/dynamic";
import {
  BadgeCheck,
  Banknote,
  ClipboardList,
  Dna,
  FileText,
  Image as ImageIcon,
  ListChecks,
  Loader2,
  Plus,
  Save,
  Tags,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminIconButton } from "@/components/admin-ui/AdminRowActions";
import { AdminSectionNav, adminSectionScrollClass, type AdminSectionNavItem } from "@/components/admin-ui/AdminSectionNav";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { FormAsyncControlSkeleton } from "@/components/admin-ui/FormAsyncControlSkeleton";
import { adminHintClass } from "@/components/admin-ui/form-styles";
import { khInputClass, khLabelClass } from "@/components/admin/knowledge-hub/styles";
import { MetadataBuilder } from "@/components/admin/semen-template/MetadataBuilder";
import { ProviderSelect } from "@/components/admin/semen-template/ProviderSelect";
import { fmt } from "@/components/admin/portal/api";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { withRetry } from "@/lib/admin/fetch-with-retry";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";
import { useClientMountReady } from "@/lib/admin/use-client-mount-ready";
import { sanitizeAdminRichHtml } from "@/lib/sanitize-admin-html";

import type { AdminLivestockBreedRow } from "./LivestockBreedsList";
import type { AdminSemenProviderRow } from "./SemenProvidersList";
import type { SemenTemplateMediaFormRow } from "./semen-template-media-types";
import {
  ANIMAL_TYPE_OPTIONS,
  DEFAULT_SEMEN_TEMPLATE_MEDIA_KIND,
  SEMEN_PRODUCT_KIND_OPTIONS,
  SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS,
  type AnimalTypeValue,
  type SemenProductKindValue,
  type SemenTemplateApprovalStatusValue,
  type SemenTemplateMediaKindValue,
  optionLabel,
} from "./semen-ui-options";

function MediaUiSkeleton() {
  const { pick } = useAdminI18n();
  return (
    <div className="animate-pulse space-y-3 rounded-[var(--pd-admin-radius)] border border-zinc-200/80 bg-[var(--pd-admin-surface)] p-4 dark:border-zinc-800">
      <div className="h-4 w-28 rounded bg-zinc-200 dark:bg-zinc-700" />
      <div className="h-24 rounded-lg bg-zinc-100 dark:bg-zinc-800/80" />
      <div className="h-3 w-full rounded bg-zinc-100 dark:bg-zinc-800/60" />
      <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
        {pick("মিডিয়া ইউআই লোড হচ্ছে…", "Loading the media UI…")}
      </p>
    </div>
  );
}

function RichTextSkeleton() {
  const { pick } = useAdminI18n();
  return (
    <div className="animate-pulse space-y-2 rounded-lg border border-zinc-200/80 bg-zinc-50/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
      <div className="h-3 w-24 rounded bg-zinc-200 dark:bg-zinc-700" />
      <div className="h-20 rounded-md bg-white dark:bg-zinc-950" />
      <p className="text-center text-[11px] text-zinc-500 dark:text-zinc-400">
        {pick("সম্পাদক লোড হচ্ছে…", "Loading the editor…")}
      </p>
    </div>
  );
}

const LazyGalleryUploader = dynamic(
  () => import("@/components/admin/semen-template/GalleryUploader").then((m) => m.GalleryUploader),
  { ssr: false, loading: () => <MediaUiSkeleton /> },
);

const LazyRichTextEditor = dynamic(
  () => import("@/components/admin/semen-template/RichTextEditor").then((m) => m.RichTextEditor),
  { ssr: false, loading: () => <RichTextSkeleton /> },
);

export type SemenServiceTemplateFormProps = { mode: "create" } | { mode: "edit"; templateId: string };

type BreedPickRow = { clientKey: string; breedId: string; percentage: string };

type SemenBullOption = { id: string; code: string; name: string | null; nameBn: string | null; status: string };

type AdminSemenTemplateDetail = {
  id: string;
  internalName: string;
  animalType: string;
  semenProviderId: string;
  bullId: string | null;
  semenProductKind: string;
  otherSemenLabel: string | null;
  shortDescription: string | null;
  detailedDescription: string | null;
  expectedBenefits: string | null;
  recommendedAnimalCondition: string | null;
  warningsContraindications: string | null;
  defaultBasePrice: string;
  defaultOfferPrice: string | null;
  defaultDiscountPercent: string | null;
  tagsJson: unknown;
  isActive: boolean;
  approvalStatus: string;
  approvedById: string | null;
  approvedBy: { id: string; email: string } | null;
  approvedAt: string | null;
  rejectedReason: string | null;
  createdAt: string;
  updatedAt: string;
  breedMix?: {
    id: string;
    breedId: string;
    percentage: string;
    breed: { id: string; nameEn: string; nameBn: string };
  }[] | null;
  media?: {
    id: string;
    kind: string;
    uploadedFileId: string | null;
    externalUrl: string | null;
    sortOrder: number;
  }[] | null;
};

type SaveIntent = "stay" | "list";

function approvalVariant(status: SemenTemplateApprovalStatusValue): AdminBadgeVariant {
  if (status === "APPROVED") return "success";
  if (status === "REJECTED") return "danger";
  return "warning";
}

function htmlPlainLen(html: string): number {
  return html.replace(/<[^>]+>/g, "").replace(/\u00a0/g, " ").trim().length;
}

const DEFAULT_BREED_ROW_KEY = "breed-row-default";

function SemenAdminFormCard({
  id,
  title,
  description,
  action,
  children,
}: Readonly<{
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}>) {
  return (
    <div id={id} className={adminSectionScrollClass}>
      <AdminCard title={title} subtitle={description} action={action}>
        <div className="space-y-4">{children}</div>
      </AdminCard>
    </div>
  );
}

function richToStored(html: string): string | null {
  const sanitized = sanitizeAdminRichHtml(html);
  const text = sanitized.replace(/<[^>]+>/g, "").replace(/\u00a0/g, " ").trim();
  return text.length > 0 ? sanitized : null;
}

/**
 * One spelling for the same rich text. Older rows are stored as plain text and the editor returns them wrapped in
 * `<p>`, which must not count as an edit.
 */
function richForCompare(html: string): string {
  const stored = richToStored(html)?.trim() ?? "";
  return stored === "" || stored.startsWith("<") ? stored : `<p>${stored}</p>`;
}

/**
 * A validation failure that also names the card it came from.
 *
 * The scroll target travels with the error rather than being re-derived from the message text: the message is
 * translated, so matching on its prefix would only ever work in one language.
 */
class TemplateValidationError extends Error {
  readonly sectionId: string;

  constructor(message: string, sectionId: string) {
    super(message);
    this.sectionId = sectionId;
  }
}

export function SemenServiceTemplateForm(props: SemenServiceTemplateFormProps) {
  const router = useRouter();
  const { lang, pick, n } = useAdminI18n();
  const templateId = props.mode === "edit" ? props.templateId : "";
  const [loadKey, setLoadKey] = useState(0);
  const [loading, setLoading] = useState(props.mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [providers, setProviders] = useState<AdminSemenProviderRow[]>([]);
  const [providersLoading, setProvidersLoading] = useState(true);
  const [providersError, setProvidersError] = useState<string | null>(null);
  const [breeds, setBreeds] = useState<AdminLivestockBreedRow[]>([]);
  const [breedsLoading, setBreedsLoading] = useState(true);
  const clientMountReady = useClientMountReady();

  const [internalName, setInternalName] = useState("");
  const [animalType, setAnimalType] = useState<AnimalTypeValue>("CATTLE");
  const [semenProviderId, setSemenProviderId] = useState("");
  const [bullId, setBullId] = useState("");
  const [bullOptions, setBullOptions] = useState<SemenBullOption[]>([]);
  const [bullsLoading, setBullsLoading] = useState(false);
  const [semenProductKind, setSemenProductKind] = useState<SemenProductKindValue>("NORMAL");
  const [otherSemenLabel, setOtherSemenLabel] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [detailedDescription, setDetailedDescription] = useState("");
  const [expectedBenefits, setExpectedBenefits] = useState("");
  const [recommendedAnimalCondition, setRecommendedAnimalCondition] = useState("");
  const [warningsContraindications, setWarningsContraindications] = useState("");
  const [defaultBasePrice, setDefaultBasePrice] = useState("");
  const [defaultOfferPrice, setDefaultOfferPrice] = useState("");
  const [defaultDiscountPercent, setDefaultDiscountPercent] = useState("");
  const [tagsJsonText, setTagsJsonText] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [approvalStatus, setApprovalStatus] =
    useState<SemenTemplateApprovalStatusValue>("DRAFT");
  const [breedRows, setBreedRows] = useState<BreedPickRow[]>([
    { clientKey: DEFAULT_BREED_ROW_KEY, breedId: "", percentage: "100" },
  ]);
  const [mediaRows, setMediaRows] = useState<SemenTemplateMediaFormRow[]>([]);
  const saveIntentRef = useRef<SaveIntent>("stay");

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectDraft, setRejectDraft] = useState("");
  const [rejectedReasonField, setRejectedReasonField] = useState("");
  const [approvalBusy, setApprovalBusy] = useState(false);
  const [mediaSectionBusy, setMediaSectionBusy] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const [auditMeta, setAuditMeta] = useState<{
    id: string;
    createdAt: string;
    updatedAt: string;
    approvedAt: string | null;
    approvedBy: { id: string; email: string } | null;
  } | null>(null);

  const breedSum = useMemo(() => {
    return breedRows.reduce((acc, r) => acc + (Number(r.percentage) || 0), 0);
  }, [breedRows]);

  const formSnapshot = useMemo(
    () =>
      JSON.stringify({
        internalName: internalName.trim(),
        animalType,
        semenProviderId: semenProviderId.trim(),
        bullId: bullId.trim(),
        semenProductKind,
        otherSemenLabel: otherSemenLabel.trim(),
        shortDescription: richForCompare(shortDescription),
        detailedDescription: richForCompare(detailedDescription),
        expectedBenefits: richForCompare(expectedBenefits),
        recommendedAnimalCondition: richForCompare(recommendedAnimalCondition),
        warningsContraindications: richForCompare(warningsContraindications),
        defaultBasePrice: defaultBasePrice.trim(),
        defaultOfferPrice: defaultOfferPrice.trim(),
        defaultDiscountPercent: defaultDiscountPercent.trim(),
        tagsJsonText,
        isActive,
        approvalStatus,
        rejectedReasonField: rejectedReasonField.trim(),
        breedRows: breedRows.map((r) => ({ breedId: r.breedId.trim(), percentage: r.percentage.trim() })),
        mediaRows: mediaRows.map((r) => ({
          kind: r.kind,
          uploadedFileId: r.uploadedFileId.trim(),
          externalUrl: r.externalUrl.trim(),
        })),
      }),
    [
      internalName,
      animalType,
      semenProviderId,
      bullId,
      semenProductKind,
      otherSemenLabel,
      shortDescription,
      detailedDescription,
      expectedBenefits,
      recommendedAnimalCondition,
      warningsContraindications,
      defaultBasePrice,
      defaultOfferPrice,
      defaultDiscountPercent,
      tagsJsonText,
      isActive,
      approvalStatus,
      rejectedReasonField,
      breedRows,
      mediaRows,
    ],
  );

  const initialSnapshotRef = useRef<string | null>(null);
  const providersListBusy = !clientMountReady || providersLoading;
  const breedsListBusy = !clientMountReady || breedsLoading;
  const providerSelectDisabled = saving || providersListBusy;
  const breedSelectDisabled = saving || breedsListBusy;
  const saveDisabled = saving || approvalBusy || mediaSectionBusy || providersListBusy || breedsListBusy;

  useEffect(() => {
    if (loading) {
      initialSnapshotRef.current = null;
      return;
    }
    if (initialSnapshotRef.current === null) {
      initialSnapshotRef.current = formSnapshot;
      setIsDirty(false);
      return;
    }
    setIsDirty(formSnapshot !== initialSnapshotRef.current);
  }, [formSnapshot, loading]);

  // Closing or reloading the tab asks first while something is unsaved.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const loadTemplate = useCallback(async () => {
    if (props.mode !== "edit") return;
    setLoading(true);
    setError(null);
    try {
      const data = await readAdminJson<{ template: AdminSemenTemplateDetail }>(
        await adminFetch(`/api/admin/semen-service-templates/${templateId}`),
      );
      const t = data.template;
      setInternalName(t.internalName);
      setAnimalType(t.animalType as AnimalTypeValue);
      setSemenProviderId(t.semenProviderId);
      setBullId(t.bullId ?? "");
      setSemenProductKind(t.semenProductKind as SemenProductKindValue);
      setOtherSemenLabel(t.otherSemenLabel ?? "");
      setShortDescription(t.shortDescription ?? "");
      setDetailedDescription(t.detailedDescription ?? "");
      setExpectedBenefits(t.expectedBenefits ?? "");
      setRecommendedAnimalCondition(t.recommendedAnimalCondition ?? "");
      setWarningsContraindications(t.warningsContraindications ?? "");
      setDefaultBasePrice(t.defaultBasePrice);
      setDefaultOfferPrice(t.defaultOfferPrice ?? "");
      setDefaultDiscountPercent(t.defaultDiscountPercent ?? "");
      setTagsJsonText(
        t.tagsJson == null ? "" : JSON.stringify(t.tagsJson, null, 2),
      );
      setIsActive(t.isActive);
      setApprovalStatus(t.approvalStatus as SemenTemplateApprovalStatusValue);
      setRejectedReasonField(t.rejectedReason ?? "");
      setAuditMeta({
        id: t.id,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
        approvedAt: t.approvedAt ?? null,
        approvedBy: t.approvedBy ?? null,
      });
      const mix = t.breedMix ?? [];
      setBreedRows(
        mix.length > 0
          ? mix.map((m) => ({
              clientKey: m.id,
              breedId: m.breedId,
              percentage: m.percentage,
            }))
          : [{ clientKey: DEFAULT_BREED_ROW_KEY, breedId: "", percentage: "100" }],
      );
      setMediaRows(
        (t.media ?? []).map((m) => ({
          clientKey: m.id,
          kind: m.kind as SemenTemplateMediaKindValue,
          uploadedFileId: m.uploadedFileId ?? "",
          externalUrl: m.externalUrl ?? "",
        })),
      );
    } catch (e) {
      setError(adminErrorText(e, lang, pick("লোড করা যায়নি।", "Could not load.")));
    } finally {
      setLoading(false);
    }
  }, [props.mode, templateId, pick, lang]);

  const formAliveRef = useRef(true);
  useEffect(() => {
    formAliveRef.current = true;
    return () => {
      formAliveRef.current = false;
    };
  }, []);

  const loadProviders = useCallback(async () => {
    setProvidersLoading(true);
    setProvidersError(null);
    try {
      const data = await withRetry(
        async () =>
          readAdminJson<{ providers: AdminSemenProviderRow[] }>(
            await adminFetch("/api/admin/semen-providers?limit=200&isActive=true"),
          ),
        { retries: 2, baseDelayMs: 450 },
      );
      if (formAliveRef.current) {
        setProviders(data.providers);
      }
    } catch (e) {
      const msg = adminErrorText(e, lang, pick("প্রদানকারী লোড করা যায়নি।", "Could not load providers."));
      if (formAliveRef.current) {
        setProvidersError(msg);
        setProviders([]);
        toast.error(msg);
      }
    } finally {
      if (formAliveRef.current) {
        setProvidersLoading(false);
      }
    }
  }, [pick, lang]);

  useEffect(() => {
     
    void loadProviders();
  }, [loadProviders]);

  /**
   * Bull options follow the provider: a listing may only point at a bull of its own provider, so the picker reloads
   * whenever the provider changes. Changing the provider through the select also clears `bullId` there, because a
   * choice made under the old provider is not a choice this one honours.
   */
  useEffect(() => {
    const provider = semenProviderId.trim();
    if (!provider) {
      setBullOptions([]);
      setBullId("");
      return;
    }
    let cancelled = false;
    setBullsLoading(true);
    void (async () => {
      try {
        const query = new URLSearchParams({ semenProviderId: provider });
        const data = await readAdminJson<{ bulls: SemenBullOption[] }>(
          await adminFetch(`/api/admin/semen-service-templates/bulls?${query.toString()}`),
        );
        if (!cancelled) setBullOptions(data.bulls);
      } catch {
        if (!cancelled) setBullOptions([]);
      } finally {
        if (!cancelled) setBullsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [semenProviderId]);

  useEffect(() => {
    let cancelled = false;
    const at = animalType;
     
    setBreedsLoading(true);
    (async () => {
      try {
        const qs = new URLSearchParams({
          animalType: at,
          limit: "200",
          isActive: "true",
        });
        const data = await withRetry(
          async () =>
            readAdminJson<{ breeds: AdminLivestockBreedRow[] }>(
              await adminFetch(`/api/admin/livestock-breeds?${qs.toString()}`),
            ),
          { retries: 1, baseDelayMs: 400 },
        );
        if (!cancelled && formAliveRef.current) {
          setBreeds(data.breeds);
        }
      } catch {
        /* keep existing list on failure */
      } finally {
        if (!cancelled && formAliveRef.current) {
          setBreedsLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [animalType]);

  useEffect(() => {
    if (props.mode !== "edit") return;
     
    void loadTemplate();
  }, [props.mode, loadTemplate, loadKey]);

  const onMediaSectionBusy = useCallback((busy: boolean) => {
    setMediaSectionBusy(busy);
  }, []);

  const onMediaSectionError = useCallback((message: string | null) => {
    setError(message);
  }, []);

  function addBreedRow() {
    setBreedRows((rows) => [
      ...rows,
      { clientKey: globalThis.crypto.randomUUID(), breedId: "", percentage: "" },
    ]);
  }

  function removeBreedRow(i: number) {
    setBreedRows((rows) => rows.filter((_, idx) => idx !== i));
  }

  function setBreedRow(i: number, patch: Partial<BreedPickRow>) {
    setBreedRows((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  function addMediaRow(kind?: SemenTemplateMediaKindValue) {
    setMediaRows((rows) => [
      ...rows,
      {
        clientKey: globalThis.crypto.randomUUID(),
        kind: kind ?? DEFAULT_SEMEN_TEMPLATE_MEDIA_KIND,
        uploadedFileId: "",
        externalUrl: "",
      },
    ]);
  }

  function removeMediaRow(i: number) {
    setMediaRows((rows) => rows.filter((_, idx) => idx !== i));
  }

  function setMediaRow(i: number, patch: Partial<SemenTemplateMediaFormRow>) {
    setMediaRows((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  function swapMediaAdjacent(index: number, direction: -1 | 1) {
    setMediaRows((rows) => {
      const j = index + direction;
      if (j < 0 || j >= rows.length) return rows;
      const next = [...rows];
      const a = next[index];
      const b = next[j];
      if (!a || !b) return rows;
      next[index] = b;
      next[j] = a;
      return next;
    });
  }

  function onMediaKindChange(i: number, next: SemenTemplateMediaKindValue) {
    const row = mediaRows[i];
    if (!row) return;
    const fileKinds: SemenTemplateMediaKindValue[] = ["COVER", "GALLERY", "VIDEO_UPLOAD"];
    const wasFile = fileKinds.includes(row.kind);
    const isFile = fileKinds.includes(next);
    if (wasFile !== isFile) {
      setMediaRow(i, { kind: next, uploadedFileId: "", externalUrl: "" });
    } else {
      setMediaRow(i, { kind: next });
    }
  }

  function buildPayload(): Record<string, unknown> {
    let tagsJson: unknown = undefined;
    if (tagsJsonText.trim()) {
      try {
        tagsJson = JSON.parse(tagsJsonText) as unknown;
      } catch {
        throw new TemplateValidationError(
          pick("tagsJson অবৈধ JSON", "tagsJson is not valid JSON."),
          "semen-section-metadata",
        );
      }
    } else {
      tagsJson = null;
    }

    const breedMix = breedRows
      .filter((r) => r.breedId.trim())
      .map((r) => ({
        breedId: r.breedId.trim(),
        percentage: Number(r.percentage),
      }));

    const media = mediaRows
      .map((m, i) => ({
        kind: m.kind,
        uploadedFileId: m.uploadedFileId.trim() || null,
        externalUrl: m.externalUrl.trim() || null,
        sortOrder: i,
      }))
      .filter((m) => m.uploadedFileId || m.externalUrl);

    const hasOffer = defaultOfferPrice.trim() !== "";
    const hasDisc = defaultDiscountPercent.trim() !== "";

    return {
      internalName: internalName.trim(),
      animalType,
      semenProviderId: semenProviderId.trim(),
      bullId: bullId.trim() || null,
      semenProductKind,
      otherSemenLabel:
        semenProductKind === "OTHER" ? otherSemenLabel.trim() || null : null,
      shortDescription: richToStored(shortDescription),
      detailedDescription: richToStored(detailedDescription),
      expectedBenefits: richToStored(expectedBenefits),
      recommendedAnimalCondition: richToStored(recommendedAnimalCondition),
      warningsContraindications: richToStored(warningsContraindications),
      defaultBasePrice: defaultBasePrice.trim(),
      defaultOfferPrice: hasOffer ? defaultOfferPrice.trim() : null,
      defaultDiscountPercent: hasDisc ? defaultDiscountPercent.trim() : null,
      tagsJson,
      isActive,
      approvalStatus,
      rejectedReason:
        approvalStatus === "REJECTED" ? rejectedReasonField.trim() || null : null,
      breedMix,
      media,
    };
  }

  const scrollToSection = useCallback((sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const intent = saveIntentRef.current;
    saveIntentRef.current = "stay";
    setSaving(true);
    setError(null);
    try {
      if (!internalName.trim()) {
        throw new TemplateValidationError(
          pick("অভ্যন্তরীণ নাম লিখুন", "Enter an internal name."),
          "semen-section-core",
        );
      }
      if (!semenProviderId.trim()) {
        throw new TemplateValidationError(
          pick("সিমেন প্রদানকারী নির্বাচন করুন", "Select a semen provider."),
          "semen-section-core",
        );
      }
      if (semenProductKind === "OTHER" && !otherSemenLabel.trim()) {
        throw new TemplateValidationError(
          pick("অন্যান্য লেবেল লিখুন", "Enter the other label."),
          "semen-section-core",
        );
      }
      const hasOffer = defaultOfferPrice.trim() !== "";
      const hasDisc = defaultDiscountPercent.trim() !== "";
      if (hasOffer && hasDisc) {
        throw new TemplateValidationError(
          pick(
            "অফার মূল্য ও ছাড় % একসাথে দেওয়া যাবে না",
            "Offer price and discount % cannot both be set.",
          ),
          "semen-section-pricing",
        );
      }
      if (!defaultBasePrice.trim()) {
        throw new TemplateValidationError(
          pick("মূল মূল্য লিখুন", "Enter the base price."),
          "semen-section-pricing",
        );
      }
      if (approvalStatus === "REJECTED" && !rejectedReasonField.trim()) {
        throw new TemplateValidationError(
          pick("প্রত্যাখ্যানের কারণ লিখুন", "Enter the rejection reason."),
          "semen-section-publish",
        );
      }
      const payload = buildPayload();
      if (Math.abs(breedSum - 100) > 0.02) {
        throw new TemplateValidationError(
          pick(
            `জাতের শতাংশের যোগফল ১০০ হতে হবে (বর্তমান: ${n(breedSum)})`,
            `Breed percentages must add up to 100 (currently ${n(breedSum)}).`,
          ),
          "semen-section-breed",
        );
      }
      const { template: saved } = await readAdminJson<{ template: AdminSemenTemplateDetail }>(
        await adminFetch(
          props.mode === "create"
            ? "/api/admin/semen-service-templates"
            : `/api/admin/semen-service-templates/${templateId}`,
          {
            method: props.mode === "create" ? "POST" : "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        ),
      );
      toast.success(pick("টেমপ্লেট সংরক্ষিত হয়েছে", "Template saved."));
      // The inputs are disabled while saving, so this snapshot is exactly what was sent.
      initialSnapshotRef.current = formSnapshot;
      setIsDirty(false);
      if (intent === "list") {
        router.push("/admin/semen-service-templates");
        router.refresh();
      } else if (props.mode === "create") {
        router.replace(`/admin/semen-service-templates/${saved.id}/edit`);
      } else {
        setAuditMeta((meta) => (meta ? { ...meta, updatedAt: saved.updatedAt } : meta));
      }
    } catch (err) {
      const msg =
        err instanceof TemplateValidationError
          ? err.message
          : adminErrorText(err, lang, pick("সংরক্ষণ করা যায়নি।", "Could not save."));
      if (err instanceof TemplateValidationError) scrollToSection(err.sectionId);
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  /** Status changes are written at once; the buttons are locked while the form has unsaved edits, which a reload drops. */
  async function changeStatus(next: SemenTemplateApprovalStatusValue, rejectedReason?: string) {
    if (props.mode !== "edit") return;
    const decision = next === "APPROVED" || next === "REJECTED";
    const base = `/api/admin/semen-service-templates/${templateId}`;
    setApprovalBusy(true);
    setError(null);
    try {
      await readAdminJson<{ template: unknown }>(
        await adminFetch(decision ? `${base}/approve` : base, {
          method: decision ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            decision
              ? { action: next === "APPROVED" ? "APPROVE" : "REJECT", rejectedReason: rejectedReason ?? null }
              : { approvalStatus: next },
          ),
        }),
      );
      setRejectOpen(false);
      setRejectDraft("");
      setLoadKey((k) => k + 1);
      toast.success(pick("অনুমোদনের অবস্থা বদলেছে", "Approval status updated."));
    } catch (err) {
      const msg = adminErrorText(err, lang, pick("অবস্থা বদলানো যায়নি।", "Could not change the status."));
      setError(msg);
      toast.error(msg);
    } finally {
      setApprovalBusy(false);
    }
  }

  const statusLocked = approvalBusy || saving || isDirty;
  const breedSumOk = Math.abs(breedSum - 100) <= 0.02;

  const blockingIssues = useMemo(() => {
    const issues: { label: string }[] = [];
    if (!internalName.trim()) issues.push({ label: pick("অভ্যন্তরীণ নাম", "Internal name") });
    if (!semenProviderId.trim()) issues.push({ label: pick("প্রদানকারী নির্বাচন", "Provider selection") });
    if (semenProductKind === "OTHER" && !otherSemenLabel.trim()) {
      issues.push({ label: pick("অন্যান্য লেবেল", "Other label") });
    }
    const hasOffer = defaultOfferPrice.trim() !== "";
    const hasDisc = defaultDiscountPercent.trim() !== "";
    if (hasOffer && hasDisc) issues.push({ label: pick("অফার/ছাড় সংঘাত", "Offer / discount conflict") });
    if (!defaultBasePrice.trim()) issues.push({ label: pick("মূল মূল্য", "Base price") });
    if (!breedSumOk) {
      issues.push({
        label: pick(`জাতের যোগফল ${n(breedSum)}%`, `Breed total ${n(breedSum)}%`),
      });
    }
    if (approvalStatus === "REJECTED" && !rejectedReasonField.trim()) {
      issues.push({ label: pick("প্রত্যাখ্যানের কারণ", "Rejection reason") });
    }
    return issues;
  }, [
    internalName,
    semenProviderId,
    semenProductKind,
    otherSemenLabel,
    defaultOfferPrice,
    defaultDiscountPercent,
    defaultBasePrice,
    breedSumOk,
    breedSum,
    approvalStatus,
    rejectedReasonField,
    pick,
    n,
  ]);

  const breedOk = breedSumOk && breedRows.some((r) => r.breedId.trim());
  const state = (done: boolean): "done" | "todo" => (done ? "done" : "todo");
  const navItems: AdminSectionNavItem[] = [
    {
      id: "semen-section-core",
      label: pick("মূল তথ্য", "Core details"),
      icon: ClipboardList,
      state: state(
        Boolean(internalName.trim() && semenProviderId.trim() && (semenProductKind !== "OTHER" || otherSemenLabel.trim())),
      ),
    },
    {
      id: "semen-section-pricing",
      label: pick("মূল্য", "Pricing"),
      icon: Banknote,
      state: state(Boolean(defaultBasePrice.trim()) && !(defaultOfferPrice.trim() && defaultDiscountPercent.trim())),
    },
    { id: "semen-section-breed", label: pick("জাতের মিশ্রণ", "Breed mix"), icon: Dna, state: state(breedOk) },
    {
      id: "semen-section-description",
      label: pick("বিবরণ", "Description"),
      icon: FileText,
      state: state(htmlPlainLen(detailedDescription) > 0),
    },
    {
      id: "semen-section-media",
      label: pick("ছবি ও ভিডিও", "Images and video"),
      icon: ImageIcon,
      state: state(mediaRows.some((m) => m.kind === "COVER" && m.uploadedFileId.trim())),
    },
    { id: "semen-section-metadata", label: pick("ট্যাগ", "Tags"), icon: Tags },
    {
      id: "semen-section-publish",
      label: pick("অনুমোদন", "Approval"),
      icon: BadgeCheck,
      state: state(approvalStatus === "APPROVED"),
    },
  ];

  const saveDisabledReason = useMemo(() => {
    if (saving) return pick("সংরক্ষণ চলছে…", "Saving…");
    if (mediaSectionBusy) return pick("মিডিয়া প্রসেসিং শেষ হলে সংরক্ষণ সক্রিয় হবে।", "Save unlocks once media processing finishes.");
    if (approvalBusy) return pick("অনুমোদন প্রক্রিয়া চলমান।", "An approval decision is in flight.");
    return null;
  }, [saving, mediaSectionBusy, approvalBusy, pick]);

  const header = (
    <AdminPageHeader
      title={
        props.mode === "create"
          ? pick("নতুন সিমেন সেবা টেমপ্লেট", "New semen service template")
          : pick("সিমেন সেবা টেমপ্লেট সম্পাদনা", "Edit semen service template")
      }
      description={pick(
        "মূল তথ্য, মূল্য, জাত, ছবি ও অনুমোদন এক জায়গায়।",
        "Details, pricing, breed mix, media and approval in one place.",
      )}
      actions={
        <>
          {props.mode === "edit" ? (
            <AdminActionButton
              href={`/admin/semen-service-templates/${templateId}`}
              variant="secondary"
            >
              {pick("বিস্তারিত", "Details")}
            </AdminActionButton>
          ) : null}
          <AdminActionButton href="/admin/semen-service-templates" variant="ghost">
            {pick("← তালিকা", "← List")}
          </AdminActionButton>
        </>
      }
    />
  );

  if (loading) {
    return (
      <div className="space-y-5">
        {header}
        <AdminLoadingState message={pick("টেমপ্লেট লোড হচ্ছে…", "Loading the template…")} />
      </div>
    );
  }

  if (props.mode === "edit" && error && !internalName) {
    return (
      <div className="space-y-5">
        {header}
        <AdminErrorState message={error} onRetry={() => setLoadKey((k) => k + 1)} />
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      className="space-y-5 pb-10"
    >
      {header}

      <div className="sticky top-[var(--bs-topbar-height)] z-20 flex flex-wrap items-center justify-between gap-3 rounded-[var(--pd-admin-radius)] bg-[var(--pd-admin-surface)] px-4 py-3 shadow-[var(--pd-admin-card-shadow-lg)]">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <AdminBadge variant={approvalVariant(approvalStatus)}>
            {optionLabel(
              SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS.find((s) => s.value === approvalStatus) ??
                SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS[0],
              lang,
            )}
          </AdminBadge>
          <span className="text-sm text-[var(--pd-admin-muted)]" role="status">
            {saveDisabledReason ??
              (blockingIssues.length > 0
                ? pick(
                    `বাকি আছে: ${blockingIssues.map((issue) => issue.label).join(", ")}`,
                    `Still needed: ${blockingIssues.map((issue) => issue.label).join(", ")}`,
                  )
                : isDirty
                  ? pick("অসংরক্ষিত পরিবর্তন আছে", "Unsaved changes")
                  : props.mode === "edit"
                    ? pick("সব সংরক্ষিত", "Everything is saved")
                    : null)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AdminActionButton
            type="submit"
            disabled={saveDisabled}
            aria-busy={saving}
            onClick={() => {
              saveIntentRef.current = "stay";
            }}
          >
            {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
            {pick("সংরক্ষণ", "Save")}
          </AdminActionButton>
          <AdminActionButton
            type="submit"
            variant="secondary"
            disabled={saveDisabled}
            onClick={() => {
              saveIntentRef.current = "list";
            }}
          >
            <ListChecks className="size-4" aria-hidden />
            {pick("সংরক্ষণ করে তালিকায়", "Save and go to list")}
          </AdminActionButton>
        </div>
      </div>

      <AdminToastNotice message={error} kind="error" />

      <div className="grid gap-5 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <AdminSectionNav items={navItems} className="lg:top-[calc(var(--bs-topbar-height)+5rem)]" />
        <div className="min-w-0 space-y-5">
        <SemenAdminFormCard
          id="semen-section-core"
          title={pick("মূল তথ্য", "Core details")}
          description={pick(
            "নাম, প্রদানকারী, ষাঁড় ও পণ্যের ধরন।",
            "Name, provider, bull and product kind.",
          )}
        >
          <div className="space-y-4">
            <label className={khLabelClass()}>
              {pick("অভ্যন্তরীণ নাম", "Internal name")} <span className="text-rose-600">*</span>
              <input
                required
                value={internalName}
                onChange={(ev) => setInternalName(ev.target.value)}
                className={khInputClass()}
                disabled={Boolean(saving)}
              />
            </label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className={khLabelClass()}>
                {pick("প্রাণীর ধরন", "Animal type")} <span className="text-rose-600">*</span>
                <select
                  value={animalType}
                  onChange={(ev) => setAnimalType(ev.target.value as AnimalTypeValue)}
                  className={khInputClass()}
                  disabled={Boolean(saving)}
                >
                  {ANIMAL_TYPE_OPTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {optionLabel(a, lang)}
                    </option>
                  ))}
                </select>
              </label>
              <ProviderSelect
                id="semen-template-provider"
                label={
                  <>
                    {pick("সিমেন প্রদানকারী", "Semen provider")} <span className="text-rose-600">*</span>
                  </>
                }
                value={semenProviderId}
                onChange={(id) => {
                  setSemenProviderId(id);
                  setBullId("");
                }}
                providers={providers}
                loading={providersListBusy}
                loadError={providersError}
                disabled={providerSelectDisabled}
                required
                onRetry={loadProviders}
              />
              <label className={khLabelClass()}>
                {pick("ষাঁড় (ঐচ্ছিক)", "Bull (optional)")}
                <select
                  value={bullId}
                  onChange={(ev) => setBullId(ev.target.value)}
                  className={khInputClass()}
                  disabled={Boolean(saving) || bullsLoading || !semenProviderId.trim()}
                >
                  <option value="">
                    {bullsLoading
                      ? pick("লোড হচ্ছে…", "Loading…")
                      : pick("কোনও ষাঁড়ে সংযুক্ত নয়", "Not linked to a bull")}
                  </option>
                  {bullOptions.map((bull) => (
                    <option key={bull.id} value={bull.id}>
                      {bull.code} · {pick(bull.nameBn ?? bull.name ?? bull.id, bull.name ?? bull.id)}
                    </option>
                  ))}
                </select>
                <span className={adminHintClass}>
                  {pick(
                    "যুক্ত করলে ষাঁড়ের স্টক ও ব্যবহারের হিসাবে এই টেমপ্লেট দেখা যাবে। শুধু বাছাই করা প্রদানকারীর ষাঁড় দেখানো হয়।",
                    "Links this template to the bull's stock and usage. Only bulls of the chosen provider are listed.",
                  )}
                </span>
              </label>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className={khLabelClass()}>
                {pick("সিমেন পণ্যের ধরন", "Semen product kind")}
                <select
                  value={semenProductKind}
                  onChange={(ev) => setSemenProductKind(ev.target.value as SemenProductKindValue)}
                  className={khInputClass()}
                  disabled={Boolean(saving)}
                >
                  {SEMEN_PRODUCT_KIND_OPTIONS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {optionLabel(k, lang)}
                    </option>
                  ))}
                </select>
              </label>
              {semenProductKind === "OTHER" ? (
                <label className={khLabelClass()}>
                  {pick("অন্যান্য লেবেল", "Other label")} <span className="text-rose-600">*</span>
                  <input
                    required
                    value={otherSemenLabel}
                    onChange={(ev) => setOtherSemenLabel(ev.target.value)}
                    className={khInputClass()}
                    disabled={Boolean(saving)}
                  />
                </label>
              ) : (
                <div className="hidden sm:block" aria-hidden />
              )}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="inline-flex w-fit cursor-pointer items-center gap-2.5 text-sm font-medium">
                <input
                  type="checkbox"
                  className="size-4 shrink-0 accent-[#ff6c2f]"
                  checked={isActive}
                  onChange={(ev) => setIsActive(ev.target.checked)}
                  disabled={Boolean(saving)}
                />
                {pick("টেমপ্লেট সক্রিয়", "Template active")}
              </label>
            </div>
          </div>
        </SemenAdminFormCard>

        <SemenAdminFormCard
          id="semen-section-pricing"
          title={pick("ডিফল্ট মূল্য", "Default pricing")}
          description={pick(
            "অফার মূল্য অথবা ছাড়, যেকোনো একটি দিন। দাম ০ রাখলে টেকনিশিয়ান দাম ঠিক করবেন।",
            "Set an offer price or a discount, not both. With a price of 0 the technician sets it.",
          )}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className={khLabelClass()}>
              {pick("মূল মূল্য (৳)", "Base price (৳)")} <span className="text-rose-600">*</span>
              <input
                required
                value={defaultBasePrice}
                onChange={(ev) => setDefaultBasePrice(ev.target.value)}
                className={khInputClass()}
                disabled={Boolean(saving)}
              />
            </label>
            <label className={khLabelClass()}>
              {pick("অফার মূল্য (৳)", "Offer price (৳)")}
              <input
                value={defaultOfferPrice}
                onChange={(ev) => setDefaultOfferPrice(ev.target.value)}
                className={khInputClass()}
                disabled={Boolean(saving)}
                placeholder="—"
              />
            </label>
            <label className={khLabelClass()}>
              {pick("ছাড় %", "Discount %")}
              <input
                value={defaultDiscountPercent}
                onChange={(ev) => setDefaultDiscountPercent(ev.target.value)}
                className={khInputClass()}
                disabled={Boolean(saving)}
                placeholder="—"
              />
            </label>
          </div>
        </SemenAdminFormCard>

        <SemenAdminFormCard
          id="semen-section-breed"
          title={pick("জাতের মিশ্রণ", "Breed composition")}
          description={pick(
            "প্রতি সারিতে একটি জাত ও তার শতাংশ। যোগফল ১০০ হতে হবে।",
            "One breed and its share per row. The total must be 100.",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-[var(--pd-admin-muted)]">
                {pick("যোগফল", "Total")}
              </span>
              <AdminBadge variant={breedSumOk ? "success" : "danger"}>
                {n(Number(breedSum.toFixed(2)))}% / {n(100)}
              </AdminBadge>
            </div>
            <AdminActionButton
              type="button"
              variant="secondary"
              onClick={addBreedRow}
              disabled={Boolean(saving)}
            >
              <Plus className="size-4" aria-hidden />
              {pick("জাত যোগ করুন", "Add a breed")}
            </AdminActionButton>
          </div>
          <div className="space-y-2">
            {breedRows.map((row, i) => (
              <div
                key={row.clientKey}
                className="grid grid-cols-[minmax(0,1fr)_6rem_2rem] items-end gap-3"
              >
                <label className={khLabelClass()}>
                  {pick("জাত", "Breed")}
                  {breedsListBusy ? (
                    <FormAsyncControlSkeleton
                      label={pick("জাতের তালিকা লোড হচ্ছে", "Loading the breed list")}
                      className={khInputClass()}
                    />
                  ) : (
                    <select
                      value={row.breedId}
                      onChange={(ev) => setBreedRow(i, { breedId: ev.target.value })}
                      className={khInputClass()}
                      disabled={breedSelectDisabled}
                    >
                      <option value="">{pick("নির্বাচন", "Select")}</option>
                      {breeds.map((b) => (
                        <option key={b.id} value={b.id}>
                          {pick(b.nameBn, b.nameEn)}
                        </option>
                      ))}
                    </select>
                  )}
                </label>
                <label className={khLabelClass()}>
                  %
                  {breedsListBusy ? (
                    <FormAsyncControlSkeleton
                      label={pick("শতাংশ", "Percentage")}
                      className={khInputClass()}
                    />
                  ) : (
                    <input
                      value={row.percentage}
                      onChange={(ev) => setBreedRow(i, { percentage: ev.target.value })}
                      className={khInputClass()}
                      disabled={breedSelectDisabled}
                    />
                  )}
                </label>
                <AdminIconButton
                  icon={Trash2}
                  tone="danger"
                  className="mb-1"
                  label={pick("জাতের সারি মুছুন", "Remove this breed row")}
                  disabled={Boolean(saving) || breedRows.length <= 1}
                  onClick={() => removeBreedRow(i)}
                />
              </div>
            ))}
          </div>
          <div className="space-y-3 border-t border-[var(--pd-admin-border)] pt-4">
            {breedRows
              .filter((row) => row.breedId.trim() && Number(row.percentage) > 0)
              .map((row) => {
                const breed = breeds.find((b) => b.id === row.breedId);
                const pct = Number(row.percentage) || 0;
                return (
                  <div key={`${row.clientKey}-viz`} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium text-zinc-800 dark:text-zinc-100">
                        {breed ? pick(breed.nameBn, breed.nameEn) : pick("নির্বাচিত জাত", "Selected breed")}
                      </span>
                      <span className="tabular-nums text-zinc-600 dark:text-zinc-300">
                        {n(Number(pct.toFixed(2)))}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-[#ff6c2f]"
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </SemenAdminFormCard>

                <SemenAdminFormCard
          id="semen-section-description"
          title={pick("বিবরণ", "Description")}
          description={pick(
            "ক্রেতা ও টেকনিশিয়ান যা পড়বেন।",
            "What buyers and technicians read.",
          )}
        >
          <div className="space-y-5">
            <div>
              <LazyRichTextEditor
                label={pick("বিস্তারিত বিবরণ", "Detailed description")}
                labelHint={pick(
                  "পণ্যের মূল বিবরণ",
                  "The main product text",
                )}
                value={detailedDescription}
                onChange={setDetailedDescription}
                disabled={Boolean(saving)}
                placeholder={pick("পণ্যের সম্পূর্ণ বিবরণ লিখুন…", "Write the full product description…")}
                sizeVariant="default"
              />
            </div>
            <div className="space-y-5">
              <LazyRichTextEditor
                label={pick("সংক্ষিপ্ত বিবরণ", "Short description")}
                labelHint={pick("তালিকায় দেখানো হবে", "Shown in the listing")}
                value={shortDescription}
                onChange={setShortDescription}
                disabled={Boolean(saving)}
                placeholder={pick("সংক্ষেপে লিখুন…", "Write it briefly…")}
                sizeVariant="compact"
              />
              <LazyRichTextEditor
                label={pick("উপকারিতা", "Expected benefits")}
                labelHint={pick("ক্রেতাদের জন্য মূল সুবিধা", "The core benefit for buyers")}
                value={expectedBenefits}
                onChange={setExpectedBenefits}
                disabled={Boolean(saving)}
                placeholder={pick("উপকারিতা…", "Benefits…")}
                sizeVariant="compact"
              />
            </div>
            <div className="space-y-5">
              <LazyRichTextEditor
                label={pick("সুপারিশকৃত প্রাণী অবস্থা", "Recommended animal condition")}
                labelHint={pick("কোন অবস্থায় ব্যবহার করবেন", "When to use it")}
                value={recommendedAnimalCondition}
                onChange={setRecommendedAnimalCondition}
                disabled={Boolean(saving)}
                placeholder={pick("কোন অবস্থায় সুপারিশ…", "When it is recommended…")}
                sizeVariant="compact"
              />
              <LazyRichTextEditor
                label={pick("সতর্কতা / প্রতিবন্ধক", "Warnings / contraindications")}
                labelHint={pick("চিকিৎসা ঝুঁকি ও নিষেধাজ্ঞা", "Clinical risks and restrictions")}
                value={warningsContraindications}
                onChange={setWarningsContraindications}
                disabled={Boolean(saving)}
                placeholder={pick("সতর্কতা…", "Warnings…")}
                sizeVariant="compact"
              />
            </div>
          </div>
        </SemenAdminFormCard>

        <SemenAdminFormCard
          id="semen-section-media"
          title={pick("ছবি ও ভিডিও", "Images and video")}
          description={pick(
            "কভার ১৬∶৯ ও গ্যালারি ১∶১ মাপে ক্রপ হবে। কভার প্রথমে রাখুন।",
            "Covers are cropped to 16∶9 and gallery images to 1∶1. Keep the cover first.",
          )}
        >
          <LazyGalleryUploader
            mediaRows={mediaRows}
            setMediaRow={setMediaRow}
            removeMediaRow={removeMediaRow}
            addMediaRow={addMediaRow}
            onMediaKindChange={onMediaKindChange}
            saving={saving}
            disabled={approvalBusy}
            onBusy={onMediaSectionBusy}
            onError={onMediaSectionError}
            swapMediaAdjacent={swapMediaAdjacent}
            density="compact"
          />
        </SemenAdminFormCard>

        <SemenAdminFormCard
          id="semen-section-metadata"
          title={pick("ট্যাগ", "Tags")}
          description={pick(
            "ফিল্টার ও রিপোর্টে ব্যবহারের জন্য।",
            "Used by filters and reports.",
          )}
        >
          <MetadataBuilder valueJson={tagsJsonText} onChange={setTagsJsonText} disabled={Boolean(saving)} />
        </SemenAdminFormCard>

        <SemenAdminFormCard
          id="semen-section-publish"
          title={pick("অনুমোদন", "Approval")}
          description={pick(
            "অনুমোদিত ও সক্রিয় টেমপ্লেটই টেকনিশিয়ানরা দেখতে পান।",
            "Technicians only see templates that are approved and active.",
          )}
        >
          {props.mode === "create" ? (
            <label className={cn(khLabelClass(), "sm:max-w-xs")}>
              {pick("অনুমোদনের অবস্থা", "Approval status")}
              <select
                value={approvalStatus}
                onChange={(ev) => setApprovalStatus(ev.target.value as SemenTemplateApprovalStatusValue)}
                className={khInputClass()}
                disabled={saving}
              >
                {SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS.filter((s) => s.value !== "REJECTED").map((s) => (
                  <option key={s.value} value={s.value}>
                    {optionLabel(s, lang)}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <>
              {approvalStatus === "REJECTED" && rejectedReasonField ? (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                  {pick("প্রত্যাখ্যানের কারণ: ", "Rejection reason: ")}
                  {rejectedReasonField}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {approvalStatus !== "APPROVED" ? (
                  <AdminActionButton
                    variant="success"
                    disabled={statusLocked}
                    onClick={() => void changeStatus("APPROVED")}
                  >
                    {pick("অনুমোদন করুন", "Approve")}
                  </AdminActionButton>
                ) : null}
                {approvalStatus !== "REJECTED" ? (
                  <AdminActionButton variant="danger" disabled={statusLocked} onClick={() => setRejectOpen(true)}>
                    {pick("প্রত্যাখ্যান করুন", "Reject")}
                  </AdminActionButton>
                ) : null}
                {approvalStatus !== "PENDING_REVIEW" ? (
                  <AdminActionButton
                    variant="secondary"
                    disabled={statusLocked}
                    onClick={() => void changeStatus("PENDING_REVIEW")}
                  >
                    {pick("পর্যালোচনায় পাঠান", "Send for review")}
                  </AdminActionButton>
                ) : null}
                {approvalStatus !== "DRAFT" ? (
                  <AdminActionButton variant="secondary" disabled={statusLocked} onClick={() => void changeStatus("DRAFT")}>
                    {pick("খসড়ায় ফেরান", "Return to draft")}
                  </AdminActionButton>
                ) : null}
              </div>
              {isDirty ? (
                <p className={adminHintClass}>
                  {pick("অবস্থা বদলানোর আগে পরিবর্তনগুলো সংরক্ষণ করুন।", "Save your changes before changing the status.")}
                </p>
              ) : null}
            </>
          )}
          {auditMeta ? (
            <p className="text-xs text-[var(--pd-admin-muted)]">
              {pick("তৈরি", "Created")}: {fmt(auditMeta.createdAt, lang)} · {pick("হালনাগাদ", "Updated")}:{" "}
              {fmt(auditMeta.updatedAt, lang)}
            </p>
          ) : null}
        </SemenAdminFormCard>
        </div>
      </div>

      {rejectOpen ? (
        <AdminModal
          title={pick("টেমপ্লেট প্রত্যাখ্যান", "Reject template")}
          description={internalName}
          closeLabel={pick("বন্ধ করুন", "Close")}
          onClose={() => {
            if (!approvalBusy) setRejectOpen(false);
          }}
          footer={
            <>
              <AdminActionButton variant="secondary" disabled={approvalBusy} onClick={() => setRejectOpen(false)}>
                {pick("বাতিল", "Cancel")}
              </AdminActionButton>
              <AdminActionButton
                variant="danger"
                disabled={approvalBusy || !rejectDraft.trim()}
                onClick={() => void changeStatus("REJECTED", rejectDraft.trim())}
              >
                {pick("প্রত্যাখ্যান করুন", "Reject")}
              </AdminActionButton>
            </>
          }
        >
          <label className={khLabelClass()}>
            {pick("প্রত্যাখ্যানের কারণ", "Rejection reason")}
            <textarea
              value={rejectDraft}
              onChange={(ev) => setRejectDraft(ev.target.value)}
              className={khInputClass()}
              rows={3}
              maxLength={4000}
              autoFocus
              disabled={approvalBusy}
            />
          </label>
        </AdminModal>
      ) : null}
    </form>
  );
}

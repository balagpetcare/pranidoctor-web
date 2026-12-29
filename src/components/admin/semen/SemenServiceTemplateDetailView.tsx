"use client";

import { BadgeCheck, ClipboardList, Dna, FileText, Image as ImageIcon, List, Pencil, Wrench } from "lucide-react";
import type { ReactNode } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminSectionNav, adminSectionScrollClass, type AdminSectionNavItem } from "@/components/admin-ui/AdminSectionNav";
import {
  ANIMAL_TYPE_OPTIONS,
  SEMEN_PRODUCT_KIND_OPTIONS,
  SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS,
  optionLabel,
} from "@/components/admin/semen/semen-ui-options";
import { fmt } from "@/components/admin/portal/api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminLang } from "@/lib/admin-i18n/messages";
import type { SerializedSemenTemplate } from "@/lib/admin-semen/templates-service";
import { sanitizeAdminRichHtml } from "@/lib/sanitize-admin-html";

type Fact = readonly [label: string, value: ReactNode];

/** Label/value rows. Read-only facts are text, not disabled-looking inputs. */
function Facts({ items }: Readonly<{ items: readonly Fact[] }>) {
  return (
    <dl className="grid gap-x-8 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="flex items-baseline justify-between gap-4 border-b border-dashed border-[var(--pd-admin-border)] py-2.5 text-sm"
        >
          <dt className="shrink-0 text-[var(--pd-admin-muted)]">{label}</dt>
          <dd className="min-w-0 break-words text-end font-medium text-[var(--pd-admin-app-fg)]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const plainText = (html: string | null | undefined): string =>
  (html ?? "").replace(/<[^>]+>/g, "").replace(/\u00a0/g, " ").trim();

function RichBlock({ label, html }: Readonly<{ label: string; html: string | null | undefined }>) {
  if (!html || !plainText(html)) return null;
  return (
    <div>
      <h5 className="mb-1 text-sm font-semibold text-[var(--pd-admin-app-fg)]">{label}</h5>
      <div
        className="text-sm leading-relaxed text-[var(--pd-admin-app-fg)] [&_a]:text-[#ff6c2f] [&_a]:underline [&_h2]:my-2 [&_h2]:text-base [&_h2]:font-semibold [&_h3]:my-2 [&_h3]:font-semibold [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: sanitizeAdminRichHtml(html) }}
      />
    </div>
  );
}

function Section({ id, title, action, children }: Readonly<{ id: string; title: string; action?: ReactNode; children: ReactNode }>) {
  return (
    <div id={id} className={adminSectionScrollClass}>
      <AdminCard title={title} action={action}>
        {children}
      </AdminCard>
    </div>
  );
}

function Empty({ children }: Readonly<{ children: ReactNode }>) {
  return <p className="text-sm text-[var(--pd-admin-muted)]">{children}</p>;
}

function approvalVariant(status: string): AdminBadgeVariant {
  if (status === "APPROVED") return "success";
  if (status === "REJECTED") return "danger";
  return "warning";
}

function labelled(options: readonly { value: string; label: string; labelBn: string }[], value: string, lang: AdminLang) {
  const found = options.find((o) => o.value === value);
  return found ? optionLabel(found, lang) : value;
}

export function SemenServiceTemplateDetailView({ template: t }: { template: SerializedSemenTemplate }) {
  const { lang, pick, n } = useAdminI18n();

  const coverMedia = t.media.find((m) => m.kind === "COVER" && m.uploadedFileId);
  const galleryMedia = t.media.filter((m) => m.kind === "GALLERY");
  const videoRows = t.media.filter((m) => m.kind === "VIDEO_UPLOAD" || m.kind === "VIDEO_URL");
  const totalBreedPercent = t.breedMix.reduce((acc, row) => acc + Number(row.percentage || 0), 0);
  const priceUnset = Number(t.defaultBasePrice || 0) === 0;

  const readiness = [
    { label: pick("কভার ছবি", "Cover image"), ok: Boolean(coverMedia) },
    {
      label: pick("গ্যালারি ছবি (কমপক্ষে ১টি)", "Gallery image (at least one)"),
      ok: galleryMedia.some((m) => m.uploadedFileId),
    },
    { label: pick("ভিডিও (ঐচ্ছিক)", "Video (optional)"), ok: videoRows.length > 0, optional: true },
    {
      label: pick("বিস্তারিত বিবরণ", "Detailed description"),
      ok: Boolean(plainText(t.detailedDescription)),
    },
    {
      label: pick("সতর্কতা / ক্লিনিক্যাল নোট", "Warnings / clinical notes"),
      ok: Boolean(plainText(t.warningsContraindications)),
    },
    { label: pick("অনুমোদিত", "Approved"), ok: t.approvalStatus === "APPROVED" },
  ];
  const required = readiness.filter((r) => !r.optional);
  const readyCount = required.filter((r) => r.ok).length;
  const provider = pick(t.semenProvider.nameBn?.trim() || t.semenProvider.name, t.semenProvider.name);
  const editHref = `/admin/semen-service-templates/${t.id}/edit`;
  const hasText = [t.shortDescription, t.detailedDescription, t.expectedBenefits, t.recommendedAnimalCondition, t.warningsContraindications].some(
    (html) => plainText(html),
  );
  const state = (ok: boolean): "done" | "todo" => (ok ? "done" : "todo");

  const nav: AdminSectionNavItem[] = [
    { id: "template-overview", label: pick("মূল তথ্য", "Overview"), icon: ClipboardList },
    {
      id: "template-readiness",
      label: pick("প্রস্তুতি", "Readiness"),
      icon: BadgeCheck,
      state: state(readyCount === required.length),
    },
    { id: "template-breeds", label: pick("জাতের মিশ্রণ", "Breed mix"), icon: Dna },
    {
      id: "template-description",
      label: pick("বিবরণ", "Description"),
      icon: FileText,
      state: state(Boolean(plainText(t.detailedDescription))),
    },
    { id: "template-media", label: pick("ছবি ও ভিডিও", "Images and video"), icon: ImageIcon, state: state(Boolean(coverMedia)) },
    { id: "template-technical", label: pick("কারিগরি তথ্য", "Technical details"), icon: Wrench },
  ];

  const facts: Fact[] = [
    [pick("প্রদানকারী", "Provider"), provider],
    [pick("প্রাণী", "Animal"), labelled(ANIMAL_TYPE_OPTIONS, t.animalType, lang)],
    [
      pick("পণ্যের ধরন", "Product kind"),
      t.otherSemenLabel?.trim() || labelled(SEMEN_PRODUCT_KIND_OPTIONS, t.semenProductKind, lang),
    ],
    [
      pick("মূল মূল্য", "Base price"),
      priceUnset ? pick("টেকনিশিয়ান ঠিক করবেন", "Set by the technician") : `৳ ${n(Number(t.defaultBasePrice))}`,
    ],
    ...(t.defaultOfferPrice == null
      ? []
      : [[pick("অফার মূল্য", "Offer price"), `৳ ${n(Number(t.defaultOfferPrice))}`] as const]),
    ...(t.defaultDiscountPercent == null
      ? []
      : [[pick("ছাড়", "Discount"), `${n(Number(t.defaultDiscountPercent))}%`] as const]),
    [pick("হালনাগাদ", "Updated"), fmt(t.updatedAt, lang)],
    [pick("অনুমোদনের সময়", "Approved at"), fmt(t.approvedAt, lang)],
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t.internalName}
        description={
          <span className="mt-1 flex flex-wrap gap-2">
            <AdminBadge variant={approvalVariant(t.approvalStatus)}>
              {labelled(SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS, t.approvalStatus, lang)}
            </AdminBadge>
            <AdminBadge variant={t.isActive ? "success" : "neutral"}>
              {t.isActive ? pick("সক্রিয়", "Active") : pick("নিষ্ক্রিয়", "Inactive")}
            </AdminBadge>
          </span>
        }
        actions={
          <>
            <AdminActionButton href="/admin/semen-service-templates" variant="secondary">
              <List className="size-4" aria-hidden />
              {pick("তালিকা", "List")}
            </AdminActionButton>
            <AdminActionButton href={editHref}>
              <Pencil className="size-4" aria-hidden />
              {pick("সম্পাদনা", "Edit")}
            </AdminActionButton>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <AdminSectionNav items={nav} />
        <div className="min-w-0 space-y-5">
          <Section id="template-overview" title={pick("মূল তথ্য", "Overview")}>
            <Facts items={facts} />
            {t.rejectedReason ? (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                {pick("প্রত্যাখ্যানের কারণ: ", "Rejection reason: ")}
                {t.rejectedReason}
              </p>
            ) : null}
          </Section>

          <Section
            id="template-readiness"
            title={pick("প্রকাশের প্রস্তুতি", "Publish readiness")}
            action={
              <AdminBadge variant={readyCount === required.length ? "success" : "warning"}>
                {n(readyCount)} / {n(required.length)}
              </AdminBadge>
            }
          >
            <ul className="grid gap-x-8 sm:grid-cols-2">
              {readiness.map((r) => (
                <li
                  key={r.label}
                  className="flex items-center justify-between gap-4 border-b border-dashed border-[var(--pd-admin-border)] py-2.5 text-sm"
                >
                  <span className="text-[var(--pd-admin-app-fg)]">{r.label}</span>
                  <AdminBadge variant={r.ok ? "success" : r.optional ? "neutral" : "warning"}>
                    {r.ok ? pick("সম্পন্ন", "Done") : r.optional ? pick("ঐচ্ছিক", "Optional") : pick("বাকি", "Missing")}
                  </AdminBadge>
                </li>
              ))}
            </ul>
          </Section>

          <Section
            id="template-breeds"
            title={pick("জাতের মিশ্রণ", "Breed mix")}
            action={
              <AdminBadge variant={Math.abs(totalBreedPercent - 100) <= 0.02 ? "success" : "danger"}>
                {n(Number(totalBreedPercent.toFixed(2)))}%
              </AdminBadge>
            }
          >
            <div className="space-y-3">
              {t.breedMix.map((m) => {
                const pct = Number(m.percentage) || 0;
                return (
                  <div key={m.id} className="space-y-1.5 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium text-[var(--pd-admin-app-fg)]">
                        {pick(m.breed.nameBn ?? m.breed.nameEn, m.breed.nameEn)}
                      </span>
                      <span className="tabular-nums text-[var(--pd-admin-muted)]">{n(Number(pct.toFixed(2)))}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--pd-admin-app-bg)]">
                      <div
                        className="h-full rounded-full bg-[#ff6c2f]"
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section id="template-description" title={pick("বিবরণ", "Description")}>
            {hasText ? (
              <div className="space-y-4">
                <RichBlock label={pick("সংক্ষিপ্ত বিবরণ", "Short description")} html={t.shortDescription} />
                <RichBlock label={pick("বিস্তারিত", "Detailed description")} html={t.detailedDescription} />
                <RichBlock label={pick("উপকারিতা", "Expected benefits")} html={t.expectedBenefits} />
                <RichBlock
                  label={pick("সুপারিশকৃত প্রাণীর অবস্থা", "Recommended animal condition")}
                  html={t.recommendedAnimalCondition}
                />
                <RichBlock
                  label={pick("সতর্কতা / প্রতিবন্ধক", "Warnings / contraindications")}
                  html={t.warningsContraindications}
                />
              </div>
            ) : (
              <Empty>{pick("এখনো কোনো বিবরণ লেখা হয়নি।", "No description yet.")}</Empty>
            )}
          </Section>

          <Section id="template-media" title={pick("ছবি ও ভিডিও", "Images and video")}>
            {coverMedia || galleryMedia.length > 0 || videoRows.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {[...(coverMedia ? [coverMedia] : []), ...galleryMedia]
                  .filter((m) => m.uploadedFileId)
                  .map((m) => (
                    // eslint-disable-next-line @next/next/no-img-element -- admin secure preview
                    <img
                      key={m.id}
                      src={`/api/admin/uploads/${m.uploadedFileId}`}
                      alt={m.kind === "COVER" ? pick("কভার ছবি", "Cover image") : pick("গ্যালারি ছবি", "Gallery image")}
                      className="aspect-video w-full rounded-lg border border-[var(--pd-admin-border)] object-cover"
                    />
                  ))}
                {videoRows.map((m) =>
                  m.uploadedFileId ? (
                    <video
                      key={m.id}
                      src={`/api/admin/uploads/${m.uploadedFileId}`}
                      controls
                      className="aspect-video w-full rounded-lg bg-black"
                    />
                  ) : m.externalUrl ? (
                    <a
                      key={m.id}
                      href={m.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="self-start text-sm text-[#ff6c2f] underline"
                    >
                      {pick("ভিডিওটি খুলুন", "Open the video")}
                    </a>
                  ) : null,
                )}
              </div>
            ) : (
              <Empty>{pick("এখনো কোনো ছবি বা ভিডিও নেই।", "No images or video yet.")}</Empty>
            )}
          </Section>

          <div id="template-technical" className={adminSectionScrollClass}>
            <details className="pd-card">
              <summary className="cursor-pointer px-6 py-4 text-base font-semibold text-[var(--pd-admin-app-fg)]">
                {pick("কারিগরি তথ্য", "Technical details")}
              </summary>
              <div className="space-y-4 border-t border-[var(--pd-admin-border)] px-6 py-4">
                <Facts
                  items={[
                    [pick("টেমপ্লেট আইডি", "Template ID"), <code key="id" className="break-all text-xs">{t.id}</code>],
                    [pick("প্রদানকারীর slug", "Provider slug"), <code key="slug" className="text-xs">{t.semenProvider.slug}</code>],
                    [pick("তৈরি", "Created"), fmt(t.createdAt, lang)],
                    [pick("অনুমোদনকারী", "Approved by"), t.approvedBy?.email ?? "—"],
                  ]}
                />
                {t.tagsJson == null ? null : (
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-[var(--pd-admin-app-bg)] p-3 text-xs">
                    {JSON.stringify(t.tagsJson, null, 2)}
                  </pre>
                )}
              </div>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}

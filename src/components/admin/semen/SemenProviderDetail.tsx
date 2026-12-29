"use client";

import {
  Boxes,
  ClipboardList,
  Dna,
  FileText,
  History,
  List,
  Package,
  Pencil,
  Plus,
  TriangleAlert,
  Truck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminSectionNav, adminSectionScrollClass } from "@/components/admin-ui/AdminSectionNav";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { fmt } from "@/components/admin/portal/api";
import {
  batchStatusLabel,
  batchStatusVariant,
  orgStatusLabel,
  orgStatusVariant,
  semenBullStatusLabel,
  semenBullStatusVariant,
  semenBullStockStateLabel,
  semenBullStockStateVariant,
  semenLinkStatusLabel,
  semenLinkStatusVariant,
} from "@/components/admin/portal/portal-labels";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { ProviderLogo } from "./ProviderLogo";
import { providersApi, type ProviderDetail } from "./providers-api";
import {
  SEMEN_PROVIDER_VERIFICATION_STATUS_OPTIONS,
  SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS,
  optionLabel,
} from "./semen-ui-options";

const MOVEMENT: Record<string, readonly [bn: string, en: string]> = {
  PRODUCED: ["উৎপাদন", "Produced"],
  ISSUED_TO_TECHNICIAN: ["টেকনিশিয়ানকে দেওয়া", "Issued to technician"],
  RECEIVED_BACK: ["ফেরত এসেছে", "Received back"],
  CORRECTION: ["সংশোধন", "Correction"],
  WRITEOFF_EXPIRED: ["মেয়াদ শেষে বাদ", "Written off, expired"],
  WRITEOFF_DAMAGED: ["নষ্ট হয়ে বাদ", "Written off, damaged"],
};

const linkClass = "font-medium text-[var(--pd-admin-app-fg)] hover:text-[#ff6c2f]";

/** One provider, everything it holds: the page behind a row of the provider list. Reads only; edits live elsewhere. */
export function SemenProviderDetail({ providerId }: Readonly<{ providerId: string }>) {
  const { lang, pick, n } = useAdminI18n();
  const [data, setData] = useState<ProviderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await providersApi.detail(providerId));
    } catch (e) {
      setError(adminErrorText(e, lang, pick("প্রদানকারীর তথ্য লোড করা যায়নি।", "Could not load the provider.")));
    }
  }, [providerId, lang, pick]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!data) {
    return (
      <div className="space-y-5">
        <AdminPageHeader title={pick("সিমেন প্রদানকারী", "Semen provider")} />
        {error ? (
          <AdminErrorState message={error} onRetry={() => void load()} />
        ) : (
          <AdminLoadingState message={pick("প্রদানকারীর তথ্য লোড হচ্ছে…", "Loading the provider…")} />
        )}
      </div>
    );
  }

  const { provider: p, bulls, batches, technicians, templates, movements } = data;
  const name = pick(p.nameBn?.trim() || p.name, p.name);
  const about = pick(p.descriptionBn?.trim() || p.description?.trim() || "", p.description?.trim() || "");
  const verification = SEMEN_PROVIDER_VERIFICATION_STATUS_OPTIONS.find((o) => o.value === p.verificationStatus);
  const date = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString(lang === "en" ? "en-GB" : "bn-BD", { dateStyle: "medium" }) : "—";
  const approval = (value: string) => {
    const option = SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS.find((o) => o.value === value);
    return option ? optionLabel(option, lang) : value;
  };
  const unassigned = batches.filter((batch) => batch.bullCode === null);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={
          <span className="flex items-center gap-3">
            <ProviderLogo name={name} fileId={p.logoFileId} />
            {name}
          </span>
        }
        description={
          <span className="mt-1 flex flex-wrap gap-2">
            <AdminBadge variant={p.isActive ? "success" : "neutral"}>
              {p.isActive ? pick("সক্রিয়", "Active") : pick("নিষ্ক্রিয়", "Inactive")}
            </AdminBadge>
            <AdminBadge variant={p.verificationStatus === "UNVERIFIED" ? "neutral" : "success"}>
              {verification ? optionLabel(verification, lang) : p.verificationStatus}
            </AdminBadge>
            <AdminBadge variant={semenBullStockStateVariant(p.state)}>{semenBullStockStateLabel(p.state, lang)}</AdminBadge>
          </span>
        }
        actions={
          <>
            <AdminActionButton href="/admin/semen-providers" variant="secondary">
              <List className="size-4" aria-hidden />
              {pick("তালিকা", "List")}
            </AdminActionButton>
            {p.organization ? (
              <AdminActionButton href={`/admin/semen-portal/${p.organization.id}`} variant="secondary">
                <Users className="size-4" aria-hidden />
                {pick("পোর্টাল নিয়ন্ত্রণ", "Portal control")}
              </AdminActionButton>
            ) : null}
            <AdminActionButton href={`/admin/semen-providers/${p.id}/edit`}>
              <Pencil className="size-4" aria-hidden />
              {pick("সম্পাদনা", "Edit")}
            </AdminActionButton>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <AdminSectionNav
          items={[
            { id: "provider-overview", label: pick("সারসংক্ষেপ", "Overview"), icon: ClipboardList },
            { id: "provider-bulls", label: pick(`ষাঁড় (${n(bulls.length)})`, `Bulls (${n(bulls.length)})`), icon: Dna },
            { id: "provider-batches", label: pick(`ব্যাচ ও স্টক (${n(batches.length)})`, `Batches and stock (${n(batches.length)})`), icon: Boxes },
            { id: "provider-technicians", label: pick(`টেকনিশিয়ান (${n(technicians.length)})`, `Technicians (${n(technicians.length)})`), icon: Users },
            { id: "provider-templates", label: pick(`টেমপ্লেট (${n(templates.length)})`, `Templates (${n(templates.length)})`), icon: FileText },
            { id: "provider-movements", label: pick("স্টকের ইতিহাস", "Stock history"), icon: History },
          ]}
        />

        <div className="min-w-0 space-y-5">
          <div id="provider-overview" className={`${adminSectionScrollClass} space-y-5`}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <AdminStatCard
                title={pick("কেন্দ্রীয় স্টক (স্ট্র)", "Central stock (straws)")}
                value={n(p.central)}
                description={pick(`${n(p.batches.approved)}টি অনুমোদিত ব্যাচ`, `${n(p.batches.approved)} approved batches`)}
                icon={Package}
                tone="green"
              />
              <AdminStatCard
                title={pick("মাঠে (স্ট্র)", "In field (straws)")}
                value={n(p.inField)}
                description={pick(`${n(p.activeTechnicians)} জন সক্রিয় টেকনিশিয়ান`, `${n(p.activeTechnicians)} active technicians`)}
                icon={Truck}
                tone="blue"
              />
              <AdminStatCard
                title={pick("৩০ দিনে ব্যবহার (স্ট্র)", "Used in 30 days (straws)")}
                value={n(p.used30d)}
                description={pick(`${n(p.services30d)}টি সেবায়`, `In ${n(p.services30d)} services`)}
                icon={History}
                tone="purple"
              />
              <AdminStatCard
                title={pick("মেয়াদের ঝুঁকিতে (স্ট্র)", "At expiry risk (straws)")}
                value={n(p.expiring)}
                description={pick("শেষ বা ৩০ দিনের মধ্যে শেষ হবে", "Expired, or within 30 days")}
                icon={TriangleAlert}
                tone="yellow"
              />
            </div>
            <AdminCard title={pick("কোম্পানি", "Company")}>
              <div className="space-y-2 text-sm text-[var(--pd-admin-app-fg)]">
                {about ? <p className="leading-relaxed">{about}</p> : null}
                {p.organization ? (
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-[var(--pd-admin-muted)]">{pick("পোর্টাল অ্যাকাউন্ট:", "Portal account:")}</span>
                    <Link href={`/admin/organizations/${p.organization.id}`} className={linkClass}>
                      {pick(p.organization.nameBn, p.organization.nameEn)}
                    </Link>
                    <AdminBadge variant={orgStatusVariant(p.organization.status)}>
                      {orgStatusLabel(p.organization.status, lang)}
                    </AdminBadge>
                  </p>
                ) : (
                  <p className="text-[var(--pd-admin-muted)]">
                    {pick(
                      "এই প্রদানকারীর পোর্টাল অ্যাকাউন্ট নেই, তাই কেন্দ্রীয় ও মাঠের স্টক হিসাবে আসে না।",
                      "This provider has no portal account, so it has no central or field stock to report.",
                    )}
                  </p>
                )}
                {p.batches.pending > 0 ? (
                  <p>
                    <Link href="/admin/semen-batches" className="text-[#ff6c2f] hover:underline">
                      {pick(`${n(p.batches.pending)}টি ব্যাচ যাচাইয়ের অপেক্ষায়`, `${n(p.batches.pending)} batches waiting for verification`)}
                    </Link>
                  </p>
                ) : null}
                {p.openAlerts > 0 && p.organization ? (
                  <p>
                    <Link href={`/admin/semen-portal/${p.organization.id}`} className="text-[#ff6c2f] hover:underline">
                      {pick(`${n(p.openAlerts)}টি খোলা সতর্কতা`, `${n(p.openAlerts)} open alerts`)}
                    </Link>
                  </p>
                ) : null}
              </div>
            </AdminCard>
          </div>

          <Section
            id="provider-bulls"
            title={pick("ষাঁড়", "Bulls")}
            action={
              <AdminActionButton href="/admin/semen-bulls/new" variant="secondary">
                <Plus className="size-4" aria-hidden />
                {pick("নতুন ষাঁড়", "New bull")}
              </AdminActionButton>
            }
            empty={bulls.length === 0 ? pick("এই কোম্পানির কোনো ষাঁড় নেই।", "This company has no bulls.") : null}
            note={
              unassigned.length > 0
                ? pick(
                    `${n(unassigned.length)}টি ব্যাচ কোনো ষাঁড়ের সাথে যুক্ত নয়, তাই ওপরের সারিতে ধরা হয়নি।`,
                    `${n(unassigned.length)} batches are not linked to a bull and are not counted in these rows.`,
                  )
                : null
            }
          >
            <AdminTable
              className="rounded-none shadow-none"
              caption={pick("ষাঁড়ের তালিকা", "Bulls")}
              headers={[
                pick("ষাঁড়", "Bull"),
                pick("জাত", "Breed"),
                pick("ব্যাচ", "Batches"),
                pick("কেন্দ্রীয়", "Central"),
                pick("মাঠে", "In field"),
                pick("৩০ দিনে ব্যবহার", "Used in 30 days"),
                pick("অবস্থা", "Status"),
              ]}
              rows={bulls.map((bull) => [
                <span key="bull">
                  <Link href={`/admin/semen-bulls/${bull.bullId}/edit`} className={linkClass}>
                    {bull.code}
                  </Link>
                  <span className="block text-xs text-[var(--pd-admin-muted)]">
                    {pick(bull.nameBn || bull.name || "", bull.name || bull.nameBn || "")}
                  </span>
                </span>,
                pick(bull.breedBn ?? "—", bull.breedEn ?? "—"),
                n(bull.batchCount),
                n(bull.central),
                n(bull.inField),
                n(bull.used30d),
                <span key="status" className="flex flex-wrap gap-1">
                  <AdminBadge variant={semenBullStatusVariant(bull.status)}>{semenBullStatusLabel(bull.status, lang)}</AdminBadge>
                  <AdminBadge variant={semenBullStockStateVariant(bull.state)}>
                    {semenBullStockStateLabel(bull.state, lang)}
                  </AdminBadge>
                </span>,
              ])}
            />
          </Section>

          <Section
            id="provider-batches"
            title={pick("ব্যাচ ও স্টক", "Batches and stock")}
            empty={batches.length === 0 ? pick("এখনো কোনো ব্যাচ নেই।", "No batches yet.") : null}
          >
            <AdminTable
              className="rounded-none shadow-none"
              caption={pick("ব্যাচের তালিকা", "Batches")}
              headers={[
                pick("ব্যাচ", "Batch"),
                pick("ষাঁড়", "Bull"),
                pick("উৎপাদন", "Produced"),
                pick("মেয়াদ", "Expires"),
                pick("কেন্দ্রীয়", "Central"),
                pick("মাঠে", "In field"),
                pick("৩০ দিনে ব্যবহার", "Used in 30 days"),
                pick("অবস্থা", "Status"),
              ]}
              rows={batches.map((batch) => [
                <span key="no" className="font-medium">{batch.batchNo}</span>,
                batch.bullCode ?? "—",
                <span key="made" className="whitespace-nowrap">{date(batch.producedOn)}</span>,
                <span key="exp" className="whitespace-nowrap">{date(batch.expiresOn)}</span>,
                n(batch.central),
                n(batch.inField),
                n(batch.used30d),
                <span key="status" className="flex flex-wrap gap-1">
                  <AdminBadge variant={batchStatusVariant(batch.status)}>{batchStatusLabel(batch.status, lang)}</AdminBadge>
                  {batch.expiring > 0 ? <AdminBadge variant="warning">{pick("মেয়াদের ঝুঁকি", "Expiry risk")}</AdminBadge> : null}
                </span>,
              ])}
            />
          </Section>

          <Section
            id="provider-technicians"
            title={pick("টেকনিশিয়ান", "Technicians")}
            empty={technicians.length === 0 ? pick("কোনো টেকনিশিয়ান যুক্ত নেই।", "No technicians are linked.") : null}
          >
            <AdminTable
              className="rounded-none shadow-none"
              caption={pick("যুক্ত টেকনিশিয়ান", "Linked technicians")}
              headers={[
                pick("নাম", "Name"),
                pick("কোম্পানির কোড", "Company code"),
                pick("হাতে স্ট্র", "Straws on hand"),
                pick("সংযোগ", "Link"),
              ]}
              rows={technicians.map((technician) => [
                <span key="name" className="font-medium">{technician.name ?? "—"}</span>,
                technician.internalCode ?? "—",
                n(technician.onHand),
                <AdminBadge key="status" variant={semenLinkStatusVariant(technician.status)}>
                  {semenLinkStatusLabel(technician.status, lang)}
                </AdminBadge>,
              ])}
            />
          </Section>

          <Section
            id="provider-templates"
            title={pick("সেবা টেমপ্লেট", "Service templates")}
            empty={templates.length === 0 ? pick("কোনো টেমপ্লেট নেই।", "No templates.") : null}
          >
            <AdminTable
              className="rounded-none shadow-none"
              caption={pick("সেবা টেমপ্লেট", "Service templates")}
              headers={[pick("নাম", "Name"), pick("ষাঁড়", "Bull"), pick("মূল্য", "Price"), pick("অবস্থা", "Status")]}
              rows={templates.map((template) => [
                <Link key="name" href={`/admin/semen-service-templates/${template.templateId}`} className={linkClass}>
                  {template.internalName}
                </Link>,
                template.bullCode ?? "—",
                template.basePrice > 0 ? `৳ ${n(template.basePrice)}` : pick("টেকনিশিয়ান ঠিক করবেন", "Set by the technician"),
                <span key="status" className="flex flex-wrap gap-1">
                  <AdminBadge
                    variant={
                      template.approvalStatus === "APPROVED" ? "success" : template.approvalStatus === "REJECTED" ? "danger" : "warning"
                    }
                  >
                    {approval(template.approvalStatus)}
                  </AdminBadge>
                  {template.isActive ? null : <AdminBadge>{pick("নিষ্ক্রিয়", "Inactive")}</AdminBadge>}
                </span>,
              ])}
            />
          </Section>

          <Section
            id="provider-movements"
            title={pick("স্টকের ইতিহাস", "Stock history")}
            subtitle={pick("কেন্দ্রীয় স্টকের সর্বশেষ ১৫টি পরিবর্তন।", "The last 15 changes to central stock.")}
            empty={movements.length === 0 ? pick("এখনো কোনো পরিবর্তন হয়নি।", "No changes yet.") : null}
          >
            <AdminTable
              className="rounded-none shadow-none"
              caption={pick("স্টকের ইতিহাস", "Stock history")}
              headers={[
                pick("সময়", "When"),
                pick("ধরন", "Type"),
                pick("ব্যাচ", "Batch"),
                pick("পরিবর্তন", "Change"),
                pick("পরে ছিল", "Balance after"),
                pick("কারণ", "Reason"),
              ]}
              rows={movements.map((movement) => {
                const type = MOVEMENT[movement.type];
                return [
                  <span key="when" className="whitespace-nowrap">{fmt(movement.createdAt, lang)}</span>,
                  type ? pick(type[0], type[1]) : movement.type,
                  movement.batchNo,
                  <span
                    key="delta"
                    className={movement.quantityDelta < 0 ? "font-semibold text-red-600 dark:text-red-400" : "font-semibold text-green-700 dark:text-green-400"}
                  >
                    {movement.quantityDelta > 0 ? "+" : ""}
                    {n(movement.quantityDelta)}
                  </span>,
                  n(movement.balanceAfter),
                  <span key="reason" className="block max-w-[20rem]">{movement.reason}</span>,
                ];
              })}
            />
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({
  id,
  title,
  subtitle,
  action,
  empty,
  note,
  children,
}: Readonly<{
  id: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  /** Shown instead of the table when there is nothing to list. */
  empty: string | null;
  note?: string | null;
  children: ReactNode;
}>) {
  return (
    <div id={id} className={adminSectionScrollClass}>
      <AdminCard title={title} subtitle={subtitle} action={action} flush>
        {empty ? <p className="px-6 py-5 text-sm text-[var(--pd-admin-muted)]">{empty}</p> : children}
        {note ? (
          <p className="border-t border-[var(--pd-admin-border)] px-6 py-3 text-xs text-[var(--pd-admin-muted)]">{note}</p>
        ) : null}
      </AdminCard>
    </div>
  );
}

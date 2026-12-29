"use client";

import { BadgeCheck, Banknote, MapPin, Siren } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { ProviderPresenceControl } from "@/components/admin/partners/ProviderPresenceControl";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminToast } from "@/lib/admin/toast";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminTechnicianDetail } from "@/types/admin-ai-technicians";

import { runTechnicianAction, technicianActionMeta, technicianActionsFor, type TechnicianAction } from "./technician-actions";
import {
  providerStatusBadgeVariant,
  technicianStatusLabel,
  userStatusBadgeVariant,
  verificationBadgeVariant,
} from "./technician-labels";
import { Fact, FactList, TechnicianAvatar, technicianDate, technicianFee, useAdminList } from "./technician-ui";

const AREA_TYPE: Record<string, readonly [bn: string, en: string]> = {
  DIVISION: ["বিভাগ", "Division"],
  DISTRICT: ["জেলা", "District"],
  UPAZILA: ["উপজেলা", "Upazila"],
  UNION: ["ইউনিয়ন", "Union"],
  VILLAGE: ["গ্রাম", "Village"],
};

export function TechnicianDetailPanel({ technicianId }: Readonly<{ technicianId: string }>) {
  const router = useRouter();
  const { lang, pick, n } = useAdminI18n();
  const [busy, setBusy] = useState(false);
  const { data, error, loading, reload } = useAdminList<{ technician: AdminTechnicianDetail }>(
    `/api/admin/ai-technicians/${technicianId}`,
  );

  if (error) {
    return (
      <AdminErrorState
        message={adminErrorText(error, lang, pick("প্রোফাইল লোড করা যায়নি।", "Could not load the profile."))}
        onRetry={() => void reload()}
      />
    );
  }
  if (!data) return <AdminLoadingState message={pick("প্রোফাইল লোড হচ্ছে…", "Loading the profile…")} />;

  const technician = data.technician;

  async function act(action: TechnicianAction) {
    setBusy(true);
    try {
      if (!(await runTechnicianAction(technicianId, action, pick))) return;
      adminToast.success(pick("অবস্থা আপডেট হয়েছে।", "Status updated."));
      await reload();
      router.refresh();
    } catch (e) {
      adminToast.error(adminErrorText(e, lang, pick("কাজটি সম্পন্ন হয়নি।", "The action failed.")));
    } finally {
      setBusy(false);
    }
  }

  const areaType = (type: string) => {
    const known = AREA_TYPE[type];
    return known ? pick(known[0], known[1]) : type;
  };

  return (
    <div className="space-y-5" lang={lang}>
      <AdminCard>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
          <TechnicianAvatar name={technician.displayName} size="lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="text-xl font-semibold text-[var(--pd-admin-app-fg)]">
              {technician.displayName?.trim() || pick("নাম দেওয়া হয়নি", "No name given")}
            </h2>
            <p className="break-words text-sm text-[var(--pd-admin-muted)]">
              {technician.user.phone ?? pick("ফোন নেই", "No phone")} · {technician.user.email}
            </p>
            <div className="flex flex-wrap gap-2">
              <AdminBadge variant={verificationBadgeVariant(technician.verificationSummary)}>
                {technicianStatusLabel(technician.verificationSummary, lang)}
              </AdminBadge>
              <AdminBadge variant={providerStatusBadgeVariant(technician.providerStatus)}>
                {pick("সেবাদাতা: ", "Provider: ")}
                {technicianStatusLabel(technician.providerStatus, lang)}
              </AdminBadge>
              <AdminBadge variant={userStatusBadgeVariant(technician.user.status)}>
                {pick("অ্যাকাউন্ট: ", "Account: ")}
                {technicianStatusLabel(technician.user.status, lang)}
              </AdminBadge>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end">
            {technicianActionsFor(technician).map((action) => {
              const { label, icon: Icon, danger } = technicianActionMeta(action, pick);
              return (
                <AdminActionButton
                  key={action}
                  variant={danger ? "danger" : action === "verify" ? "secondary" : "success"}
                  disabled={busy || loading}
                  onClick={() => void act(action)}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </AdminActionButton>
              );
            })}
          </div>
        </div>
      </AdminCard>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard title={pick("সেবা ফি", "Service fee")} value={technicianFee(technician.serviceFeeBdt, n)} icon={Banknote} tone="green" />
        <AdminStatCard
          title={pick("কাজের এলাকা", "Working areas")}
          value={n(technician.workingAreas.length + technician.villageServiceAreas.length)}
          icon={MapPin}
          tone="blue"
        />
        <AdminStatCard title={pick("সেবা বিভাগ", "Service categories")} value={n(technician.serviceCategories.length)} icon={BadgeCheck} tone="purple" />
        <AdminStatCard
          title={pick("জরুরি সেবা", "Emergency service")}
          value={technician.acceptsEmergency ? pick("হ্যাঁ", "Yes") : pick("না", "No")}
          icon={Siren}
          tone="orange"
        />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-5">
          <AdminCard title={pick("পেশাগত তথ্য", "Professional details")}>
            <FactList>
              <Fact label={pick("সার্টিফিকেট বা নিবন্ধন", "Certificate or registration")}>{technician.certification}</Fact>
              <Fact label={pick("যাচাইয়ের সময়", "Verified")}>{technicianDate(technician.verifiedAt, lang)}</Fact>
              <Fact label={pick("প্রোফাইল তৈরি", "Profile created")}>{technicianDate(technician.createdAt, lang)}</Fact>
              <Fact label={pick("সর্বশেষ আপডেট", "Last updated")}>{technicianDate(technician.updatedAt, lang)}</Fact>
              <Fact label={pick("পরিচিতি", "About")} wide>{technician.bio}</Fact>
            </FactList>
            {technician.metadataJson != null ? (
              <details className="mt-5 border-t border-[var(--pd-admin-border)] pt-4 text-sm">
                <summary className="cursor-pointer font-medium text-[var(--pd-admin-muted)]">
                  {pick("কারিগরি তথ্য", "Technical data")}
                </summary>
                <pre className="mt-3 max-h-48 overflow-auto rounded-lg bg-[var(--pd-admin-app-bg)] p-3 text-xs text-[var(--pd-admin-app-fg)]">
                  {JSON.stringify(technician.metadataJson, null, 2)}
                </pre>
              </details>
            ) : null}
          </AdminCard>

          <AdminCard title={pick("কাজের এলাকা", "Working areas")}>
            {technician.workingAreas.length + technician.villageServiceAreas.length === 0 ? (
              <p className="text-sm text-[var(--pd-admin-muted)]">{pick("কোনো এলাকা দেওয়া হয়নি।", "No areas are set.")}</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {technician.workingAreas.map(({ id, area }) => (
                  <AreaItem key={id} name={pick(area.nameBn ?? area.name, area.name)} note={areaType(area.type)} />
                ))}
                {technician.villageServiceAreas.map(({ id, village }) => {
                  const { upazila } = village.union;
                  return (
                    <AreaItem
                      key={id}
                      name={village.name}
                      note={`${village.union.name}, ${upazila.name}, ${upazila.district.name}, ${upazila.district.division.name}`}
                    />
                  );
                })}
              </ul>
            )}
          </AdminCard>

          <AdminCard title={pick("সেবা বিভাগ", "Service categories")}>
            {technician.serviceCategories.length === 0 ? (
              <p className="text-sm text-[var(--pd-admin-muted)]">{pick("কোনো বিভাগ দেওয়া হয়নি।", "No categories are set.")}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {technician.serviceCategories.map(({ id, serviceCategory }) => (
                  <AdminBadge key={id}>{serviceCategory.name}</AdminBadge>
                ))}
              </div>
            )}
          </AdminCard>
        </div>

        <ProviderPresenceControl kind="AI_TECHNICIAN" id={technicianId} />
      </div>
    </div>
  );
}

function AreaItem({ name, note }: Readonly<{ name: string; note: string }>) {
  return (
    <li className="flex items-start gap-3 rounded-lg border border-[var(--pd-admin-border)] px-3 py-2.5 text-sm">
      <MapPin className="mt-0.5 size-4 shrink-0 text-[#ff6c2f]" aria-hidden />
      <span className="min-w-0">
        <span className="block font-medium text-[var(--pd-admin-app-fg)]">{name}</span>
        <span className="block text-xs text-[var(--pd-admin-muted)]">{note}</span>
      </span>
    </li>
  );
}

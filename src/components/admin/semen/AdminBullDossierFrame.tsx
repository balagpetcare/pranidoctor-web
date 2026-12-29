"use client";

/**
 * The admin shell around the shared bull-dossier editor.
 *
 * The document itself is `BullDossierEditor` — the portal's component, unchanged — so an admin corrects exactly the
 * fields a company sees, in the same order, with the same validation. What this frame adds is the part that is
 * genuinely admin-only: the provider a new bull belongs to (moved later from the dossier itself), the standing notice
 * that an admin write bypasses the company change-request queue, and the Larkon page chrome around the panel.
 *
 * The editor keeps its portal styling; `#pd-portal-root[data-portal-embed]` drops the portal canvas so the panel
 * sits inside the admin content area instead of painting a full-height background behind it.
 */
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { BullDossierEditor } from "@/components/portal/semen/BullDossierEditor";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { breedingBullsApi, type BullFormOptions } from "./breeding-bulls-api";

const fieldClass = adminInputClass();

export function AdminBullDossierFrame({ bullId }: Readonly<{ bullId?: string }>) {
  const { pick, n } = useAdminI18n();
  const editing = Boolean(bullId);
  const [options, setOptions] = useState<BullFormOptions | null>(null);
  const [providerId, setProviderId] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);

  // The provider and breed lists come from the register's own options endpoint: one picker, one source.
  useEffect(() => {
    let alive = true;
    void breedingBullsApi
      .options()
      .then((data) => {
        if (alive) setOptions(data);
      })
      .catch((e: unknown) => {
        if (alive) setLoadError(e instanceof Error ? e.message : pick("বিকল্পগুলো লোড হয়নি", "Could not load options."));
      });
    return () => {
      alive = false;
    };
  }, [pick]);

  const chosen = options?.providers.find((provider) => provider.id === providerId) ?? null;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={editing ? pick("ষাঁড় সম্পাদনা", "Edit bull") : pick("নতুন ষাঁড়", "New bull")}
        description={
          editing
            ? pick(
                "এই রেকর্ডটি প্ল্যাটফর্ম অ্যাডমিন হিসেবে সরাসরি লেখা হচ্ছে — কোম্পানির পরিবর্তন-অনুরোধের সারি ছোঁয়া হবে না।",
                "This record is written directly as a platform admin — the company change-request queue is bypassed.",
              )
            : pick(
                "প্রদানকারী বেছে নিয়ে ষাঁড় যোগ করুন। যোগ করলেই অনুমোদিত হিসেবে সংরক্ষিত হবে।",
                "Choose a provider and add the bull. It is saved as approved immediately.",
              )
        }
        actions={
          <AdminActionButton href="/admin/semen-bulls" variant="secondary">
            <ArrowLeft className="size-4" aria-hidden />
            {pick("তালিকায় ফিরুন", "Back to the register")}
          </AdminActionButton>
        }
      />

      <AdminErrorState message={loadError ?? ""} />

      {editing ? (
        <div className="flex flex-wrap items-center gap-2">
          <AdminBadge variant="info">{pick("সরাসরি সম্পাদনা", "Direct edit")}</AdminBadge>
          <span className="text-xs text-[var(--pd-admin-muted)]">
            {pick(
              "প্রদানকারী এখন সরাসরি বদলানো যায় — ডসিয়েরের “প্রদানকারী” অংশ থেকে, কারণসহ। আগের ব্যাচ ও টেমপ্লেট তাদের আসল প্রদানকারীর অধীনেই থাকবে।",
              "The provider can now be changed directly — from the dossier's Provider field, with a reason. Past batches and templates keep the provider they were actually recorded under.",
            )}
          </span>
        </div>
      ) : null}

      {editing ? null : (
        <AdminFormSection
          title={pick("প্রদানকারী", "Provider")}
          description={pick(
            "ষাঁড়টি যে কোম্পানির। পরে সম্পাদনা পেজ থেকে বদলানো যাবে।",
            "The company the bull belongs to. You can change it later from the edit page.",
          )}
        >
          {options === null ? (
            <AdminLoadingState message={pick("প্রদানকারীর তালিকা লোড হচ্ছে…", "Loading providers…")} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={adminLabelClass("mb-1.5")}>
                  {pick("প্রদানকারী", "Provider")}
                </span>
                <select
                  className={fieldClass}
                  value={providerId}
                  onChange={(event) => setProviderId(event.target.value)}
                >
                  <option value="">{pick("বেছে নিন", "Choose one")}</option>
                  {options.providers.map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {pick(provider.nameBn?.trim() || provider.name, provider.name)}
                      {provider.isActive ? "" : pick(" (নিষ্ক্রিয়)", " (inactive)")}
                    </option>
                  ))}
                </select>
              </label>
              <p className="self-end text-xs text-[var(--pd-admin-muted)]">
                {chosen
                  ? pick(
                      `${n(options.providers.length)}টি প্রদানকারীর মধ্যে বাছাই করা হয়েছে।`,
                      `Chosen from ${n(options.providers.length)} providers.`,
                    )
                  : pick(
                      "আগে প্রদানকারী বেছে নিন, তারপর ডসিয়ের পূরণ করুন।",
                      "Choose a provider first, then fill the dossier.",
                    )}
              </p>
            </div>
          )}
        </AdminFormSection>
      )}

      {editing || providerId ? (
        <div id="pd-portal-root" data-portal-embed="">
          <BullDossierEditor
            {...(bullId ? { bullId } : {})}
            context="admin"
            {...(providerId ? { semenProviderId: providerId } : {})}
          />
        </div>
      ) : (
        <p className="text-sm text-[var(--pd-admin-muted)]">
          {pick(
            "প্রদানকারী বেছে নিলে ডসিয়ের ফর্ম দেখা যাবে।",
            "The dossier form appears once a provider is chosen.",
          )}
        </p>
      )}

      <p className="text-xs text-[var(--pd-admin-muted)]">
        <Link href="/admin/semen-bulls" className="hover:underline">
          {pick("ষাঁড়ের তালিকা", "Bull register")}
        </Link>
      </p>
    </div>
  );
}

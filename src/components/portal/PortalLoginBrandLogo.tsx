"use client";

import Image from "next/image";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

/**
 * Centred brand mark for the portal's own auth screens (login, invite accept, password reset). Reuses the
 * same logo asset as the admin login screen (AdminLoginBrandLogo) so the two surfaces read as one product.
 */
export function PortalLoginBrandLogo() {
  const { t } = useAdminI18n();
  return (
    <div className="mb-6 flex flex-col items-center text-center">
      <div className="relative mb-3 h-16 w-16 overflow-hidden rounded-2xl bg-[#F5FAF7] p-2 shadow-sm ring-1 ring-[#0F8F5F]/10">
        <Image
          src="/admin/prani-doctor-logo.png"
          alt={t("brand.name")}
          width={56}
          height={56}
          className="h-full w-full object-contain"
          priority
        />
      </div>
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-slate-800">{t("brand.name")}</p>
      <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F8F5F]">
        {t("portal.login.product")}
      </p>
    </div>
  );
}

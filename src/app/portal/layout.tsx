import type { Metadata } from "next";
import { cookies } from "next/headers";
import "../admin/larkon-core";
import "./portal-larkon.css";

import { ADMIN_LANG_COOKIE, parsePortalLang } from "@/lib/admin-i18n/messages";

export const metadata: Metadata = { title: "Prani Doctor Portal", robots: { index: false, follow: false } };

/**
 * The portal is bilingual like the admin panel and shares its language cookie; English is what a first-time visitor
 * gets. The `lang` attribute follows the resolved language so Bengali text is announced and hyphenated as Bengali.
 */
export default async function PortalRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = parsePortalLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);
  return (
    <div id="pd-portal-root" lang={lang}>
      {children}
    </div>
  );
}

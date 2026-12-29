import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";

import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { AdminLoginShell } from "@/components/admin/login/AdminLoginShell";
import { AdminLanguageProvider } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";
import { ADMIN_LANG_COOKIE, parseAdminLang } from "@/lib/admin-i18n/messages";
import { APP_VERSION } from "@/lib/app-version";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("সাইন ইন", "Sign In");
}

export default async function AdminLoginPage() {
  const lang = parseAdminLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);

  return (
    <AdminLanguageProvider initialLang={lang}>
      <AdminLoginShell>
        <Suspense fallback={<p role="status">{lang === "en" ? "Loading…" : "লোড হচ্ছে…"}</p>}>
          <AdminLoginForm platformVersion={APP_VERSION} />
        </Suspense>
      </AdminLoginShell>
    </AdminLanguageProvider>
  );
}

import { cookies } from "next/headers";

import { AdminLayoutShell } from "@/components/admin-ui/AdminLayoutShell";
import { ADMIN_NAV_GROUPS } from "@/components/admin-ui/admin-nav";
import { ensureAdminDashboardAccess } from "@/lib/admin-auth/dashboard-guard";
import { ADMIN_LANG_COOKIE, parseAdminLang } from "@/lib/admin-i18n/messages";

import "../admin-shell.css";
import "../admin-larkon-theme.css";
import "../larkon-shell.css";
import "../larkon-overrides.css";
import "../larkon-components.css";

export default async function AdminDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await ensureAdminDashboardAccess();

  const lang = parseAdminLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);

  return <AdminLayoutShell navGroups={ADMIN_NAV_GROUPS} initialLang={lang}>{children}</AdminLayoutShell>;
}

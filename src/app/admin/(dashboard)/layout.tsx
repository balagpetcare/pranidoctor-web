import { cookies } from "next/headers";

import { AdminLayoutShell } from "@/components/admin-ui/AdminLayoutShell";
import { AdminServiceUnavailable } from "@/components/admin-ui/AdminServiceUnavailable";
import { ensureAdminDashboardAccess } from "@/lib/admin-auth/dashboard-guard";
import { ADMIN_LANG_COOKIE, parseAdminLang } from "@/lib/admin-i18n/messages";
import { BackendUnavailableError } from "@/lib/server-internal";

import "../larkon-core";

export default async function AdminDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  try {
    await ensureAdminDashboardAccess();
  } catch (error) {
    // redirect()/notFound() must keep propagating; a backend outage renders an
    // outage page instead of a 500 (and instead of clearing the admin cookie).
    if (error instanceof BackendUnavailableError) return <AdminServiceUnavailable />;
    throw error;
  }

  const lang = parseAdminLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);

  return <AdminLayoutShell initialLang={lang}>{children}</AdminLayoutShell>;
}

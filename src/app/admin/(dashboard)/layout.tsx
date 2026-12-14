import { AdminLayoutShell } from "@/components/admin-ui/AdminLayoutShell";
import { ensureAdminDashboardAccess } from "@/lib/admin-auth/dashboard-guard";

import "../admin-shell.css";
import "../admin-larkon-theme.css";
import "../larkon-shell.css";
import "../larkon-overrides.css";

export default async function AdminDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await ensureAdminDashboardAccess();

  return <AdminLayoutShell>{children}</AdminLayoutShell>;
}

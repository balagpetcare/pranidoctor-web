import localFont from "next/font/local";

import { DoctorDashboardShell } from "@/components/doctor/DoctorDashboardShell";
import { ensureDoctorDashboardAccess } from "@/lib/doctor-auth/dashboard-guard";

const notoBengali = localFont({
  src: "../../../fonts/noto-sans-bengali/noto-sans-bengali-bengali-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
});

export default async function DoctorDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await ensureDoctorDashboardAccess();

  return (
    <div className={notoBengali.className}>
      <DoctorDashboardShell>{children}</DoctorDashboardShell>
    </div>
  );
}

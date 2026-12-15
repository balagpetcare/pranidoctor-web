import type { Metadata } from "next";
import "../admin/admin-shell.css";
import "../admin/admin-larkon-theme.css";
import "../admin/larkon-overrides.css";
import "../admin/larkon-components.css";
import "./portal-larkon.css";

export const metadata: Metadata = { title: "Prani Doctor Portal", robots: { index: false, follow: false } };

export default function PortalRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div id="pd-portal-root" lang="en">{children}</div>;
}

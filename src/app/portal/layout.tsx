import type { Metadata } from "next";
import "../admin/larkon-core";
import "./portal-larkon.css";

export const metadata: Metadata = { title: "Prani Doctor Portal", robots: { index: false, follow: false } };

export default function PortalRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div id="pd-portal-root" lang="en">{children}</div>;
}

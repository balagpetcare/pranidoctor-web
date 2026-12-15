import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

// Larkon admin CSS is loaded here, at the root, so it is always emitted after
// globals.css on every route (/admin, /portal, /login, doctor). Loading it only
// from the admin dashboard layout let Next.js reorder or drop the stylesheet when
// navigating between route groups. Its rules are all scoped under #pd-admin-root.
// Keep this single import; see docs/ADMIN_UI_DESIGN_LOCK.md.
import "./admin/larkon-core";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Prani Doctor",
  description: "Veterinary service platform for Bangladesh",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

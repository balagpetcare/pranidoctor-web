import type { Metadata } from "next";
import "./globals.css";
import "./fonts/local-fonts.css";

// Larkon admin CSS is loaded here, at the root, so it is always emitted after
// globals.css on every route (/admin, /portal, /login, doctor). Loading it only
// from the admin dashboard layout let Next.js reorder or drop the stylesheet when
// navigating between route groups. Its rules are all scoped under #pd-admin-root.
// Keep this single import; see docs/ADMIN_UI_DESIGN_LOCK.md.
import "./admin/larkon-core";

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
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Prani Doctor Portal", robots: { index: false, follow: false } };

export default function PortalRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="min-h-screen bg-zinc-50">{children}</div>;
}

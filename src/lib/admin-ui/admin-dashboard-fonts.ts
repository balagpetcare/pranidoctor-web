import { Hanken_Grotesk, Hind_Siliguri } from "next/font/google";

/**
 * Hanken Grotesk (Larkon Latin UI) + Hind Siliguri (Bengali-first). Variables are consumed by
 * `src/app/admin/admin-typography.css` and `admin-shell.css` under `#pd-admin-root`.
 */
export const adminFontLatin = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-pd-admin-latin",
  display: "swap",
});

export const adminFontHindSiliguri = Hind_Siliguri({
  subsets: ["latin", "bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-pd-admin-hind",
  display: "swap",
});

export const adminDashboardFontVariablesClassName = `${adminFontLatin.variable} ${adminFontHindSiliguri.variable}`.trim();

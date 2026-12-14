import { Play } from "next/font/google";
import localFont from "next/font/local";

/**
 * Play (Larkon Latin UI, same as the shop admin) + Noto Sans Bengali (self-hosted variable font, SIL OFL —
 * see src/fonts/noto-sans-bengali/OFL-LICENSE.txt). Noto's Bengali shaping keeps conjuncts and
 * matras intact, and its taller line box avoids clipping. Variables are consumed by
 * `src/app/admin/admin-typography.css` and `larkon-overrides.css` under `#pd-admin-root`.
 */
export const adminFontLatin = Play({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-pd-admin-latin",
  display: "swap",
});

export const adminFontBengali = localFont({
  src: "../../fonts/noto-sans-bengali/noto-sans-bengali-bengali-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-pd-admin-bn",
  display: "swap",
});

export const adminDashboardFontVariablesClassName =
  `${adminFontLatin.variable} ${adminFontBengali.variable}`.trim();

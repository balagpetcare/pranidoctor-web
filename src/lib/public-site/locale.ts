import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";

export type PublicLocale = "bn" | "en";
export type PublicTheme = "light" | "dark";
export const getPublicPreferences = cache(async () => {
  const jar = await cookies();
  return {
    locale: (jar.get("pd-public-locale")?.value === "en" ? "en" : "bn") as PublicLocale,
    theme: (jar.get("pd-public-theme")?.value === "dark" ? "dark" : "light") as PublicTheme,
  };
});
export function tr(locale: PublicLocale, bn: string, en: string) {
  return locale === "bn" ? bn : en;
}

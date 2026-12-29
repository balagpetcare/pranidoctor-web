import { cookies } from "next/headers";
import type { Metadata } from "next";

import { ADMIN_LANG_COOKIE, parseAdminLang } from "./messages";

/**
 * Document title in the admin's active language.
 *
 * A page exported as `metadata` is rendered on the server before any provider mounts, so it cannot read the language
 * from context — but it reads the same cookie the provider is seeded from, which means the browser tab and the page
 * inside it never disagree.
 */
export async function adminPageMetadata(bn: string, en: string): Promise<Metadata> {
  const lang = parseAdminLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);
  return { title: lang === "en" ? en : bn };
}

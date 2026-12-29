import { cookies } from "next/headers";

import { ADMIN_LANG_COOKIE, parsePortalLang } from "@/lib/admin-i18n/messages";
import { PortalAssistForm } from "@/components/portal/PortalAssistForm";

/**
 * Landing point for the admin console's one-time takeover link (`/portal/assist?code=…`).
 *
 * Outside the `(app)` group on purpose: there is no portal session yet when the page loads — the code below is what
 * creates one.
 */
export default async function PortalAssistPage({
  searchParams,
}: Readonly<{ searchParams: Promise<{ code?: string | string[] }> }>) {
  const { code } = await searchParams;
  const initialLang = parsePortalLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);
  return <PortalAssistForm code={typeof code === "string" ? code : ""} initialLang={initialLang} />;
}

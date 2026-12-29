import { cookies } from "next/headers";

import { ADMIN_LANG_COOKIE, parsePortalLang } from "@/lib/admin-i18n/messages";
import { PortalShell } from "@/components/portal/PortalShell";

/**
 * Reads the language cookie here rather than in the client shell so the first paint is already in the right language
 * and the toggle survives a reload — the same mechanism the admin dashboard layout uses.
 */
export default async function PortalAppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const initialLang = parsePortalLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);
  return <PortalShell initialLang={initialLang}>{children}</PortalShell>;
}

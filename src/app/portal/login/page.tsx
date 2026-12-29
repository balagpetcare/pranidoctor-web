import { cookies } from "next/headers";

import { ADMIN_LANG_COOKIE, parsePortalLang } from "@/lib/admin-i18n/messages";
import { PortalLoginForm } from "@/components/portal/PortalLoginForm";

export default async function PortalLoginPage() {
  const initialLang = parsePortalLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);
  return <PortalLoginForm initialLang={initialLang} />;
}

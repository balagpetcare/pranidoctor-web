import { cookies } from "next/headers";

import { ADMIN_LANG_COOKIE, parsePortalLang } from "@/lib/admin-i18n/messages";
import { PortalResetRequestForm } from "@/components/portal/PortalResetRequestForm";

export default async function PortalResetPasswordPage() {
  const initialLang = parsePortalLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);
  return <PortalResetRequestForm initialLang={initialLang} />;
}

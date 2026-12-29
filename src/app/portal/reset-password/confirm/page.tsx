import { Suspense } from "react";
import { cookies } from "next/headers";

import { ADMIN_LANG_COOKIE, parsePortalLang } from "@/lib/admin-i18n/messages";
import { PortalResetConfirmForm } from "@/components/portal/PortalResetConfirmForm";

export default async function PortalResetPasswordConfirmPage() {
  const initialLang = parsePortalLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);
  return (
    <Suspense fallback={null}>
      <PortalResetConfirmForm initialLang={initialLang} />
    </Suspense>
  );
}

import { Suspense } from "react";
import { cookies } from "next/headers";

import { ADMIN_LANG_COOKIE, parsePortalLang } from "@/lib/admin-i18n/messages";
import { PortalAcceptInviteForm } from "@/components/portal/PortalAcceptInviteForm";

export default async function PortalAcceptInvitePage() {
  const initialLang = parsePortalLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);
  return (
    <Suspense fallback={null}>
      <PortalAcceptInviteForm initialLang={initialLang} />
    </Suspense>
  );
}

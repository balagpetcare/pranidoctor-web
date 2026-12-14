import { Suspense } from "react";

import { PortalAcceptInviteForm } from "@/components/portal/PortalAcceptInviteForm";

export default function PortalAcceptInvitePage() {
  return (
    <Suspense fallback={null}>
      <PortalAcceptInviteForm />
    </Suspense>
  );
}

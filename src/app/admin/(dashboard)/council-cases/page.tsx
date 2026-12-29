"use client";

import { useEffect, useState } from "react";

import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

/**
 * Council cases. The registry's dispute queue is served by the council portal itself; this admin screen is the
 * placeholder the sidebar entry resolves to, so it states plainly that there is nothing to show rather than
 * pretending to fetch a list it does not have.
 */
export default function CouncilCasesPage() {
  const { pick } = useAdminI18n();
  const [state, setState] = useState<"loading" | "ready">("loading");

  useEffect(() => setState("ready"), []);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={pick("কাউন্সিল কেস", "Council cases")}
        description={pick(
          "পশুচিকিৎসা কাউন্সিলের নিবন্ধন ও শাস্তিমূলক কেস — পোর্টাল থেকে কাউন্সিল নিজেই পরিচালনা করে।",
          "The veterinary council's registration and disciplinary cases — the council runs them from its own portal.",
        )}
      />
      {state === "loading" ? (
        <AdminLoadingState message={pick("লোড হচ্ছে…", "Loading…")} />
      ) : (
        <AdminEmptyState
          title={pick("কোনো কাউন্সিল কেস পাওয়া যায়নি", "No council cases found")}
          description={pick(
            "এই তালিকাটি কাউন্সিল পোর্টালে থাকে; এখানে দেখানোর মতো কোনো কেস নেই।",
            "This list lives in the council portal; there is nothing to show here.",
          )}
        />
      )}
    </div>
  );
}

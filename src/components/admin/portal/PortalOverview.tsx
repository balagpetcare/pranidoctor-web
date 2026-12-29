"use client";

import { useEffect, useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard, type AdminStatTone } from "@/components/admin-ui/AdminStatCard";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { adminGet } from "./api";

type Overview = {
  organizations: number;
  members: number;
  pendingInvites: number;
  activeSessions: number;
  recentAccess24h: number;
  recentAdminAudit24h: number;
  openTickets: number;
  openCases: number;
};

const CARDS: readonly { key: keyof Overview; bn: string; en: string; tone: AdminStatTone }[] = [
  { key: "organizations", bn: "প্রতিষ্ঠান", en: "Organisations", tone: "blue" },
  { key: "members", bn: "সক্রিয় সদস্য", en: "Active members", tone: "green" },
  { key: "pendingInvites", bn: "অপেক্ষমাণ আমন্ত্রণ", en: "Pending invitations", tone: "yellow" },
  { key: "activeSessions", bn: "সক্রিয় সেশন", en: "Active sessions", tone: "cyan" },
  { key: "recentAccess24h", bn: "২৪ ঘণ্টার অ্যাক্সেস", en: "Access in the last 24h", tone: "purple" },
  { key: "recentAdminAudit24h", bn: "২৪ ঘণ্টার অ্যাডমিন অডিট", en: "Admin actions in the last 24h", tone: "orange" },
  { key: "openTickets", bn: "খোলা টিকেট", en: "Open tickets", tone: "red" },
  { key: "openCases", bn: "খোলা কেস", en: "Open cases", tone: "red" },
];

export function PortalOverview() {
  const { pick, n } = useAdminI18n();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void adminGet<Overview>("portal-overview")
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : pick("লোড করা যায়নি", "Could not load.")));
  }, [pick]);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={pick("পোর্টাল ওভারভিউ", "Portal overview")}
        description={pick(
          "প্রতিষ্ঠান, সদস্য, সেশন, অ্যাক্সেস ও খোলা কাজের সামগ্রিক নজরদারি।",
          "One view of organisations, members, sessions, access and open work.",
        )}
      />
      {error ? <AdminErrorState message={error} onRetry={() => window.location.reload()} /> : null}
      {!data && !error ? (
        <p aria-live="polite" className="text-sm text-[var(--pd-admin-muted)]">
          {pick("লোড হচ্ছে…", "Loading…")}
        </p>
      ) : null}
      {data ? (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CARDS.map((card) => (
            <AdminStatCard key={card.key} title={pick(card.bn, card.en)} value={n(data[card.key])} tone={card.tone} />
          ))}
        </section>
      ) : null}
    </div>
  );
}

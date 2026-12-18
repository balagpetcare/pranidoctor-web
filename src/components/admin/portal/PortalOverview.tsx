"use client";
import { useEffect, useState } from "react";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { adminGet } from "./api";

type Overview = { organizations: number; members: number; pendingInvites: number; activeSessions: number; recentAccess24h: number; recentAdminAudit24h: number; openTickets: number; openCases: number };
const labels: Array<[keyof Overview, string]> = [['organizations','প্রতিষ্ঠান'],['members','সক্রিয় সদস্য'],['pendingInvites','অপেক্ষমাণ আমন্ত্রণ'],['activeSessions','সক্রিয় সেশন'],['recentAccess24h','২৪ ঘণ্টার অ্যাক্সেস'],['recentAdminAudit24h','২৪ ঘণ্টার অ্যাডমিন অডিট'],['openTickets','খোলা টিকেট'],['openCases','খোলা কেস']];
export function PortalOverview() {
  const [data, setData] = useState<Overview | null>(null); const [error, setError] = useState<string | null>(null);
  useEffect(() => { void adminGet<Overview>('portal-overview').then(setData).catch((e: unknown) => setError(e instanceof Error ? e.message : 'লোড করা যায়নি')); }, []);
  if (error) return <AdminErrorState message={error} onRetry={() => window.location.reload()} />;
  if (!data) return <p aria-live="polite">লোড হচ্ছে…</p>;
  return <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{labels.map(([key, label]) => <article key={key} className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-5"><p className="text-sm text-[var(--pd-admin-muted)]">{label}</p><p className="mt-2 text-3xl font-semibold">{data[key]}</p></article>)}</section>;
}

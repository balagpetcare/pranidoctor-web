"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminGet, fmt } from "@/components/admin/portal/api";

import { CASE_KIND } from "./support-shared";

type Counts = Record<string, number>;
type Case = { kind: string; id: string; title: string; status: string; createdAt: string };

const CARDS: { key: string; label: string; href: string; tone?: "danger" | "warning" }[] = [
  { key: "open", label: "খোলা টিকেট", href: "/admin/support/tickets" },
  { key: "overdue", label: "SLA পেরিয়ে গেছে", href: "/admin/support/tickets?overdue=1", tone: "danger" },
  { key: "highUrgent", label: "উচ্চ/জরুরি", href: "/admin/support/tickets?priority=URGENT", tone: "warning" },
  { key: "unassigned", label: "কাউকে দেওয়া হয়নি", href: "/admin/support/tickets?assignee=none" },
  { key: "mine", label: "আমার টিকেট", href: "/admin/support/tickets?assignee=me" },
  { key: "escalated", label: "অ্যাডমিনের কাছে পাঠানো", href: "/admin/support/tickets?escalated=1", tone: "warning" },
  { key: "waiting", label: "ব্যবহারকারীর উত্তরের অপেক্ষায়", href: "/admin/support/tickets?status=WAITING_CUSTOMER" },
  { key: "lockedTemporarily", label: "সাময়িক লক", href: "/admin/support/accounts" },
  { key: "suspended", label: "স্থগিত অ্যাকাউন্ট", href: "/admin/support/accounts" },
  { key: "openComplaints", label: "খোলা অভিযোগ", href: "/admin/support/cases" },
  { key: "openDisputes", label: "খোলা সেবা বিরোধ", href: "/admin/support/cases" },
  { key: "pendingViolations", label: "কন্ট্যাক্ট নিয়ম ভঙ্গ (অপেক্ষমাণ)", href: "/admin/support/cases" },
];

export function SupportDashboard() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [cases, setCases] = useState<Case[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [c, k] = await Promise.all([adminGet<Counts>("support/dashboard"), adminGet<Case[]>("support/cases")]);
      setCounts(c);
      setCases(k.slice(0, 12));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <AdminToastNotice message={error} kind="error" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {CARDS.map((c) => (
          <Link key={c.key} href={c.href} className="pd-card block p-4 hover:shadow-md">
            <p className="text-xs leading-snug text-[var(--pd-admin-muted,#64748b)]">{c.label}</p>
            <p className={`mt-1 text-2xl font-bold ${c.tone === "danger" && (counts?.[c.key] ?? 0) > 0 ? "text-red-600" : ""}`}>{counts ? (counts[c.key] ?? 0) : "…"}</p>
          </Link>
        ))}
      </div>
      <AdminFormSection title="সাম্প্রতিক খোলা কেস" description="টিকেট, অভিযোগ, বিরোধ ও কন্ট্যাক্ট নিয়ম ভঙ্গ — এক জায়গায় (সর্বশেষ ১২টি)।">
        {cases.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted,#64748b)]">কোনো খোলা কেস নেই।</p> : null}
        <ul className="divide-y divide-[var(--pd-admin-border)]">
          {cases.map((c) => (
            <li key={`${c.kind}-${c.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span className="min-w-0 break-words">
                {c.kind === "TICKET" ? (
                  <Link className="font-medium text-[#1c6fd1] hover:underline" href={`/admin/support/tickets/${c.id}`}>{c.title}</Link>
                ) : (
                  <span className="font-medium">{c.title}</span>
                )}
              </span>
              <span className="flex items-center gap-2">
                <AdminBadge variant="neutral">{CASE_KIND[c.kind] ?? c.kind}</AdminBadge>
                <span className="text-xs text-[var(--pd-admin-muted,#64748b)]">{fmt(c.createdAt)}</span>
              </span>
            </li>
          ))}
        </ul>
        <Link href="/admin/support/cases" className="text-sm font-medium text-[#1c6fd1] hover:underline">সব কেস দেখুন</Link>
      </AdminFormSection>
    </div>
  );
}

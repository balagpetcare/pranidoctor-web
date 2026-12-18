"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import Link from "next/link";
import { useEffect, useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminGet, fmt } from "@/components/admin/portal/api";

import { CASE_KIND } from "./support-shared";

type Case = { kind: string; id: string; title: string; status: string; createdAt: string };

export function CasesList() {
  const [all, setAll] = useState(false);
  const [rows, setRows] = useState<Case[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    adminGet<Case[]>(`support/cases${all ? "?all=1" : ""}`)
      .then((r) => live && setRows(r))
      .catch((e) => live && setError(e instanceof Error ? e.message : "লোড করা যায়নি"));
    return () => {
      live = false;
    };
  }, [all]);
  return (
    <AdminFormSection title="সব ধরনের কেস" description="টিকেট, অভিযোগ, সেবা বিরোধ, কন্ট্যাক্ট নিয়ম ভঙ্গ ও এআই টেকনিশিয়ান অভিযোগ — নতুন থেকে পুরনো।">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={all} onChange={(e) => { setRows(null); setAll(e.target.checked); }} /> সমাধান হওয়া কেসও দেখান</label>
      <AdminToastNotice message={error} kind="error" />
      <ul className="divide-y divide-[var(--pd-admin-border)]">
        {rows?.map((c) => (
          <li key={`${c.kind}-${c.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span className="min-w-0 break-words">{c.kind === "TICKET" ? <Link className="font-medium text-[#1c6fd1] hover:underline" href={`/admin/support/tickets/${c.id}`}>{c.title}</Link> : <span className="font-medium">{c.title}</span>}</span>
            <span className="flex items-center gap-2"><AdminBadge variant="neutral">{CASE_KIND[c.kind] ?? c.kind}</AdminBadge><AdminBadge variant="info">{c.status}</AdminBadge><span className="text-xs">{fmt(c.createdAt)}</span></span>
          </li>
        ))}
      </ul>
      {rows && rows.length === 0 ? <p className="text-sm">কোনো কেস নেই।</p> : null}
    </AdminFormSection>
  );
}

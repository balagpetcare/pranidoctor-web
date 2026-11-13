"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";
import { richHtmlToPlain } from "@/lib/rich-text-plain";

type Row = {
  id: string;
  kind: string;
  providerName: string;
  title: string;
  description: string | null;
  mode: string;
  priceBdt: number;
  durationMinutes: number | null;
  species: string[];
  approval: "PENDING" | "APPROVED" | "REJECTED";
  approvalNote: string | null;
  createdAt: string;
};

const SPECIES: Record<string, string> = { cattle_goat: "গরু-ছাগল", poultry_duck: "হাঁস-মুরগি", pet: "পোষা প্রাণী" };
const KINDS: Record<string, string> = { DOCTOR: "ডাক্তার", AI_TECHNICIAN: "এআই টেকনিশিয়ান", HEALTH_WORKER: "স্বাস্থ্যকর্মী" };
const TABS: [Row["approval"], string][] = [
  ["PENDING", "অপেক্ষমান"],
  ["APPROVED", "অনুমোদিত"],
  ["REJECTED", "প্রত্যাখ্যাত"],
];

export function ServiceApprovals() {
  const [tab, setTab] = useState<Row["approval"]>("PENDING");
  const [data, setData] = useState<{ rows: Row[]; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await readAdminJson(await adminFetch(`/api/admin/provider-offerings?approval=${tab}&limit=50`)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [tab]);
  useEffect(() => {
    void load();
  }, [load]);

  async function decide(id: string, action: "approve" | "reject") {
    const note = notes[id]?.trim();
    if (action === "reject" && !note) {
      setMsg("প্রত্যাখ্যানের কারণ লিখুন।");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/provider-offerings/${id}/decision`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, ...(note ? { note } : {}) }),
        }),
      );
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "কাজটি সম্পন্ন হয়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="কাস্টম সেবা অনুমোদন"
        description="সেবাদাতারা নিজে যে সেবা যোগ করেছেন। অনুমোদনের পরই গ্রাহকরা দেখতে পাবেন।"
      />
      <div className="flex gap-2">
        {TABS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium ring-1",
              tab === k ? "bg-emerald-600 text-white ring-emerald-700" : "bg-zinc-100 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {msg ? <p className="text-sm text-red-600">{msg}</p> : null}
      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {!data && !error ? <AdminLoadingState message="লোড হচ্ছে…" /> : null}
      {data ? (
        <AdminFormSection title="সেবা তালিকা" description={`মোট ${data.total}`}>
          {data.rows.length === 0 ? (
            <AdminEmptyState title="কোনো সেবা নেই" description="এই অবস্থায় কিছু মেলেনি।" />
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {data.rows.map((r) => (
                <li key={r.id} className="space-y-2 py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-medium">{r.title}</span>
                      <span className="ml-2 text-xs text-zinc-500">
                        {r.providerName} · {KINDS[r.kind] ?? r.kind}
                      </span>
                    </div>
                    <AdminBadge variant="neutral">{r.priceBdt} টাকা</AdminBadge>
                  </div>
                  {r.description ? <p className="whitespace-pre-line text-zinc-600 dark:text-zinc-300">{richHtmlToPlain(r.description)}</p> : null}
                  <p className="text-xs text-zinc-500">
                    প্রাণী: {r.species.map((s) => SPECIES[s] ?? s).join(", ")}
                    {r.durationMinutes ? ` · ${r.durationMinutes} মিনিট` : ""}
                  </p>
                  {r.approvalNote ? <p className="text-xs text-red-700 dark:text-red-300">কারণ: {r.approvalNote}</p> : null}
                  {tab !== "APPROVED" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        className="min-w-[200px] flex-1 rounded-md border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        placeholder="প্রত্যাখ্যানের কারণ"
                        value={notes[r.id] ?? ""}
                        onChange={(e) => setNotes((m) => ({ ...m, [r.id]: e.target.value }))}
                      />
                      <button type="button" disabled={busy} className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-medium text-white disabled:opacity-50" onClick={() => void decide(r.id, "approve")}>
                        অনুমোদন
                      </button>
                      {tab === "PENDING" ? (
                        <button type="button" disabled={busy} className="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white disabled:opacity-50" onClick={() => void decide(r.id, "reject")}>
                          প্রত্যাখ্যান
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </AdminFormSection>
      ) : null}
    </div>
  );
}

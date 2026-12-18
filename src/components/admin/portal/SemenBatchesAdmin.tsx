"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useState } from "react";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";

import { adminGet, adminPost, fmt } from "./api";

type Batch = {
  id: string;
  batchNo: string;
  semenProviderId: string;
  status: string;
  origin: string;
  expiresOn: string | null;
  createdAt: string;
  bull: { code: string; name: string | null } | null;
  _count: { aiServiceRecords: number };
};

const STATUS: Record<string, string> = { PENDING_VERIFICATION: "যাচাই বাকি", APPROVED: "অনুমোদিত", REJECTED: "বাতিল", WITHDRAWN: "প্রত্যাহার" };

export function SemenBatchesAdmin() {
  const [status, setStatus] = useState("PENDING_VERIFICATION");
  const [items, setItems] = useState<Batch[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems((await adminGet<{ items: Batch[] }>(`semen/batches?status=${status}`)).items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [status]);
  useEffect(() => {
    void load();
  }, [load]);

  async function decide(b: Batch, decision: "APPROVE" | "REJECT") {
    const reason = decision === "REJECT" ? await adminPrompt({ message: "বাতিলের কারণ", label: "কারণ", required: true, multiline: true }) : undefined;

    if (decision === "REJECT" && !reason) return;
    try {
      await adminPost(`semen/batches/${b.id}/decision`, { decision, ...(reason ? { reason } : {}) });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "সম্পন্ন হয়নি");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-sm">
        {Object.entries(STATUS).map(([v, l]) => (
          <button key={v} type="button" onClick={() => setStatus(v)} className={`rounded-md border px-3 py-1.5 ${status === v ? "border-[#ff6c2f] text-[#ff6c2f]" : "border-[var(--pd-admin-border)]"}`}>{l}</button>
        ))}
      </div>
      <p className="text-xs text-[var(--pd-admin-muted)]">‘যাচাই বাকি’ ব্যাচের সেবা কোম্পানির সরকারি পরিসংখ্যানে গণনা হয় না; অনুমোদনের পর পরের নিশি পুনর্গণনায় যুক্ত হয়।</p>
      <AdminToastNotice message={error} kind="error" />
      <table className="min-w-full text-left text-sm">
        <thead><tr className="text-[var(--pd-admin-muted)]"><th className="py-2 pr-3">ব্যাচ</th><th className="pr-3">ষাঁড়</th><th className="pr-3">উৎস</th><th className="pr-3">মেয়াদ</th><th className="pr-3">ব্যবহার</th><th className="pr-3">তৈরি</th><th /></tr></thead>
        <tbody>
          {items.map((b) => (
            <tr key={b.id} className="border-t border-[var(--pd-admin-border)]">
              <td className="py-2 pr-3">{b.batchNo}</td>
              <td className="pr-3">{b.bull?.code ?? "—"}</td>
              <td className="pr-3">{b.origin === "TECHNICIAN_REPORTED" ? "টেকনিশিয়ান" : b.origin === "COMPANY" ? "কোম্পানি" : "অ্যাডমিন"}</td>
              <td className="pr-3">{fmt(b.expiresOn)}</td>
              <td className="pr-3">{b._count.aiServiceRecords}</td>
              <td className="pr-3">{fmt(b.createdAt)}</td>
              <td className="space-x-3">
                {b.status !== "APPROVED" ? <button type="button" className="text-emerald-700 underline" onClick={() => void decide(b, "APPROVE")}>অনুমোদন</button> : null}
                {b.status !== "REJECTED" ? <button type="button" className="text-red-600 underline" onClick={() => void decide(b, "REJECT")}>বাতিল</button> : null}
              </td>
            </tr>
          ))}
          {items.length === 0 ? <tr><td colSpan={7} className="py-3 text-[var(--pd-admin-muted)]">কোনো ব্যাচ নেই।</td></tr> : null}
        </tbody>
      </table>
    </div>
  );
}

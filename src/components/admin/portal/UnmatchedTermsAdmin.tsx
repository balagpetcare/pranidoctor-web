"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useState } from "react";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";

import { adminGet, adminPost, fmt } from "./api";

type Term = { id: string; kind: string; normalizedText: string; sampleText: string; count: number; lastSeenAt: string; status: string };

export function UnmatchedTermsAdmin() {
  const [kind, setKind] = useState("MEDICINE");
  const [items, setItems] = useState<Term[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await adminGet<{ items: Term[] }>(`unmatched-terms?kind=${kind}&status=NEW`);
      setItems(r.items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [kind]);
  useEffect(() => {
    void load();
  }, [load]);

  async function resolve(t: Term, status: "MAPPED" | "REJECTED") {
    let mappedToId: string | undefined;
    if (status === "MAPPED") {
      const v = await adminPrompt({ message: t.kind === "MEDICINE" ? "ক্যাটালগ ওষুধের ID" : "রোগের কোড (যেমন FMD)", label: "ম্যাপিং আইডি", required: true });

      if (!v) return;
      mappedToId = v.trim();
    }
    try {
      await adminPost(`unmatched-terms/${t.id}`, { status, ...(mappedToId ? { mappedToId } : {}) });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "সম্পন্ন হয়নি");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 text-sm">
        {(["MEDICINE", "DISEASE"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setKind(k)} className={`rounded-md border px-3 py-1.5 ${kind === k ? "border-[#ff6c2f] text-[#ff6c2f]" : "border-[var(--pd-admin-border)]"}`}>{k === "MEDICINE" ? "ওষুধ" : "রোগ"}</button>
        ))}
      </div>
      <AdminToastNotice message={error} kind="error" />
      <table className="min-w-full text-left text-sm">
        <thead><tr className="text-[var(--pd-admin-muted)]"><th className="py-2 pr-3">লেখা</th><th className="pr-3">কতবার</th><th className="pr-3">সর্বশেষ</th><th /></tr></thead>
        <tbody>
          {items.map((t) => (
            <tr key={t.id} className="border-t border-[var(--pd-admin-border)]">
              <td className="py-2 pr-3">{t.sampleText}</td>
              <td className="pr-3">{t.count}</td>
              <td className="pr-3">{fmt(t.lastSeenAt)}</td>
              <td className="space-x-3"><button type="button" className="text-emerald-700 underline" onClick={() => void resolve(t, "MAPPED")}>ক্যাটালগে মেলান</button><button type="button" className="text-red-600 underline" onClick={() => void resolve(t, "REJECTED")}>বাতিল</button></td>
            </tr>
          ))}
          {items.length === 0 ? <tr><td colSpan={4} className="py-3 text-[var(--pd-admin-muted)]">অমিল কোনো শব্দ নেই।</td></tr> : null}
        </tbody>
      </table>
    </div>
  );
}

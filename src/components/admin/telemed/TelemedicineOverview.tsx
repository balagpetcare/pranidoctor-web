"use client";

import { useEffect, useState } from "react";

type Overview = Record<"consultations" | "calls" | "payments" | "earnings", Record<string, number>> & { generatedAt: string };
const sections = [
  ["consultations", "চিকিৎসা সেশন"], ["calls", "কল"],
  ["payments", "পেমেন্ট"], ["earnings", "চিকিৎসকের আয়"],
] as const;
const labels: Record<string, string> = {
  PENDING_PAYMENT: "পেমেন্ট অপেক্ষমাণ", PAYMENT_FAILED: "পেমেন্ট ব্যর্থ", AWAITING_DOCTOR: "ডাক্তারের অপেক্ষায়",
  IN_PROGRESS: "চলমান", COMPLETED: "সম্পন্ন", SCHEDULED: "নির্ধারিত", EXPIRED: "মেয়াদ শেষ",
  CAPTURED: "নিশ্চিত", INITIATED: "শুরু হয়েছে", REFUNDED: "ফেরত দেওয়া হয়েছে", FAILED: "ব্যর্থ",
  ACTIVE: "সক্রিয়", RINGING: "রিং হচ্ছে", ACCEPTED: "গৃহীত", ENDED: "শেষ", MISSED: "মিসড",
  PENDING: "অপেক্ষমাণ", ELIGIBLE: "প্রাপ্য", PAID: "পরিশোধিত", FROZEN: "স্থগিত",
};

export function TelemedicineOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    fetch("/api/telemed/admin/overview", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unavailable");
        return await response.json() as Overview;
      })
      .then(setData)
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);
  return (
    <section className="space-y-4">
      <button type="button" className="rounded-lg border px-4 py-2" onClick={() => setAttempt((n) => n + 1)}>হালনাগাদ করুন</button>
      {failed ? <p role="alert">তথ্য পাওয়া যায়নি। আবার চেষ্টা করুন।</p> : !data ? <p role="status">তথ্য লোড হচ্ছে…</p> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {sections.map(([key, title]) => (
            <article key={key} className="rounded-xl border p-5">
              <h2 className="mb-3 text-lg font-semibold">{title}</h2>
              {Object.entries(data[key]).length === 0 ? <p>কোনো তথ্য নেই।</p> : (
                <dl className="space-y-2">
                  {Object.entries(data[key]).map(([status, count]) => (
                    <div key={status} className="flex justify-between gap-4"><dt>{labels[status] ?? status}</dt><dd>{count.toLocaleString("bn-BD")}</dd></div>
                  ))}
                </dl>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

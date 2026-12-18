"use client";

import { useCallback, useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Item = {
  planId: string;
  animalId: string;
  animalName: string;
  tagNumber: string | null;
  ownerName: string;
  kind: string | null;
  packageKey: string | null;
  tier: string;
  startedAt: string;
  locked: boolean;
  daysLeft: number;
  released: boolean;
};

const btn =
  "inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50";

export function RationLockAdmin() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await readAdminJson<{ items: Item[] }>(await adminFetch("/api/admin/feed-engine/ration-lock"));
      setItems(r.items);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function release(it: Item) {
    const noteBn = (notes[it.animalId] ?? "").trim();
    if (noteBn.length < 5) {
      toast.error("কারণ লিখুন (অন্তত ৫ অক্ষর)");
      return;
    }
    setBusy(it.animalId);
    try {
      await readAdminJson(
        await adminFetch("/api/admin/feed-engine/ration-lock/release", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ animalId: it.animalId, noteBn }),
        }),
      );
      toast.success("বন্ধ খুলে দেওয়া হয়েছে — এখন কৃষক দানাদার বদলাতে পারবেন");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ব্যর্থ");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <AdminFormSection title="রেশন বন্ধ খোলা (ডাক্তার / খাদ্য বিশেষজ্ঞ)">
        <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-300">
          রেশন চালুর প্রথম ১৫ দিন দানাদার বদলানো যায় না। যে পশুর দানাদার বদলানো জরুরি, এখান থেকে কারণ লিখে বন্ধ খুলে দিন। কারণ ও আপনার নাম রেশনের সাথে সংরক্ষিত থাকে।
        </p>
        {items === null ? (
          <p className="text-sm">লোড হচ্ছে…</p>
        ) : items.length === 0 ? (
          <p className="text-sm">এখন কোনো রেশন বন্ধ অবস্থায় নেই।</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-zinc-500">
                  <th className="py-2 pr-3">পশু</th>
                  <th className="py-2 pr-3">মালিক</th>
                  <th className="py-2 pr-3">রেশন শুরু</th>
                  <th className="py-2 pr-3">অবস্থা</th>
                  <th className="py-2 pr-3">কারণ</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.planId} className="border-b align-top">
                    <td className="py-2 pr-3 font-medium">
                      {it.animalName || "—"}
                      {it.tagNumber ? <span className="ml-1 text-xs text-zinc-500">({it.tagNumber})</span> : null}
                    </td>
                    <td className="py-2 pr-3">{it.ownerName}</td>
                    <td className="py-2 pr-3">{new Date(it.startedAt).toLocaleDateString("bn-BD")}</td>
                    <td className="py-2 pr-3">{it.locked ? `বন্ধ — আর ${it.daysLeft} দিন` : it.released ? "খুলে দেওয়া হয়েছে" : "মেয়াদ শেষ"}</td>
                    <td className="py-2 pr-3">
                      {it.locked ? (
                        <input
                          className="w-64 rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
                          placeholder="কেন খুলছেন (যেমন: পশু অসুস্থ)"
                          value={notes[it.animalId] ?? ""}
                          onChange={(e) => setNotes((n) => ({ ...n, [it.animalId]: e.target.value }))}
                        />
                      ) : null}
                    </td>
                    <td className="py-2">
                      {it.locked ? (
                        <button type="button" className={btn} disabled={busy === it.animalId} onClick={() => void release(it)}>
                          বন্ধ খুলুন
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminFormSection>
    </div>
  );
}

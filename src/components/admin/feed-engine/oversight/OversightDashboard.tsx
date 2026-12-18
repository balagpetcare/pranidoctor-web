"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";

import { api, EventTable, OversightNav, PAGE, SeverityBadge, Stat, type EventRow, type HealthCheck } from "./oversight-shared";

type Summary = {
  totals: { activeRations: number; farmers: number; locked: number; released: number; open: number; emergencies30d: number; releases30d: number };
  capped: boolean;
  health: HealthCheck[];
  lockDays: number;
};

export function OversightDashboard() {
  const [s, setS] = useState<Summary | null>(null);
  const [events, setEvents] = useState<EventRow[] | null>(null);

  const load = useCallback(async () => {
    try {
      const [sum, ev] = await Promise.all([api<Summary>("/summary"), api<{ items: EventRow[] }>("/events?pageSize=10")]);
      setS(sum);
      setEvents(ev.items);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <OversightNav current="home" />
      <AdminFormSection
        title="রেশন তদারকি"
        description={`খামারিদের চালু রেশন দেখুন, খুঁজুন, ইতিহাস ও বদল যাচাই করুন, দানাদারের ${s?.lockDays ?? 15} দিনের বন্ধ খুলুন বা আবার বন্ধ করুন। প্রতিটি কাজের কারণ ও কার নাম লগে থাকে।`}
      >
        {s === null ? (
          <p className="text-sm">লোড হচ্ছে…</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="চালু রেশন" value={s.totals.activeRations} hint={`${s.totals.farmers}জন খামারি${s.capped ? " (প্রথম ২০০০টি)" : ""}`} />
              <Stat label="বন্ধ অবস্থায়" value={s.totals.locked} tone="amber" hint="দানাদার বদলানো যাচ্ছে না" />
              <Stat label="বিশেষজ্ঞ খুলেছেন" value={s.totals.released} tone="blue" hint="খোলা, মেয়াদ চলছে" />
              <Stat label="বদলানো যায়" value={s.totals.open} tone="green" />
              <Stat label="জরুরি বদল (৩০ দিন)" value={s.totals.emergencies30d} tone={s.totals.emergencies30d > 0 ? "red" : "gray"} hint="কৃষক নিজে কারণ লিখে বদলেছেন" />
              <Stat label="বন্ধ খোলা (৩০ দিন)" value={s.totals.releases30d} />
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              <Link className="text-blue-700 hover:underline" href={`${PAGE}/rations?state=LOCKED`}>বন্ধ রেশনগুলো দেখুন →</Link>
              <Link className="text-blue-700 hover:underline" href={`${PAGE}/rations?state=EMERGENCY`}>জরুরি বদলগুলো দেখুন →</Link>
              <Link className="text-blue-700 hover:underline" href={`${PAGE}/rations?state=RELEASED`}>খোলা রেশন দেখুন →</Link>
            </div>
          </>
        )}
      </AdminFormSection>

      <AdminFormSection title="সেটআপ স্বাস্থ্য-পরীক্ষা" description="ডেটা ও কাজের ধারায় কোথাও সমস্যা আছে কি না — সমস্যা থাকলে পশুর নামে চাপ দিয়ে ঠিক করুন।">
        {s === null ? null : (
          <ul className="space-y-3">
            {s.health.map((h) => (
              <li key={h.code} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge s={h.severity} />
                  <span className="font-semibold">{h.titleBn}</span>
                  {h.count > 0 ? <span className="text-sm text-zinc-500">({h.count}টি)</span> : null}
                </div>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{h.detailBn}</p>
                {h.items.length > 0 ? (
                  <ul className="mt-2 flex flex-wrap gap-2 text-sm">
                    {h.items.map((it, i) => (
                      <li key={`${it.animalId ?? it.customerId}-${i}`}>
                        <Link
                          className="rounded-md bg-zinc-100 px-2 py-1 text-blue-700 hover:underline dark:bg-zinc-800 dark:text-blue-300"
                          href={it.animalId ? `${PAGE}/animals/${it.animalId}` : `${PAGE}/farmers/${it.customerId}`}
                        >
                          {it.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </AdminFormSection>

      <AdminFormSection title="সাম্প্রতিক লগ" description="সর্বশেষ ১০টি কাজ। পুরো তালিকা ও এক্সপোর্ট অডিট লগ পাতায়।">
        {events === null ? <p className="text-sm">লোড হচ্ছে…</p> : <EventTable rows={events} />}
        <Link className="mt-2 inline-block text-sm text-blue-700 hover:underline" href={`${PAGE}/log`}>পুরো লগ দেখুন →</Link>
      </AdminFormSection>
    </div>
  );
}

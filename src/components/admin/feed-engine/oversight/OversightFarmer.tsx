"use client";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";

import Link from "next/link";
import { useEffect, useState } from "react";

import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";

import { AnimalLink, api, Badge, day, EventTable, OversightNav, PAGE, PURPOSE_BN, Stat, tk, TIER_BN, type EventRow } from "./oversight-shared";

type Detail = {
  farmer: { customerId: string; userId: string; name: string; phone: string | null; email: string; accountStatus: string; village: string | null; joinedAt: string };
  totals: { animals: number; rationVersions: number; withActiveRation: number; emergencies30d: number };
  animals: {
    animalId: string;
    name: string;
    tagNumber: string | null;
    kind: string;
    sex: string;
    stage: string | null;
    status: string;
    purpose: string | null;
    weightKg: number | null;
    versions: number;
    ration: { planId: string; tier: string; costBdtPerDay: number; startedAt: string; source: string; state: "LOCKED" | "RELEASED" | "OPEN"; daysLeft: number } | null;
  }[];
  events: EventRow[];
};

export function OversightFarmer({ customerId }: { customerId: string }) {
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api<Detail>(`/customers/${encodeURIComponent(customerId)}`)
      .then(setD)
      .catch((e) => setErr(e instanceof Error ? e.message : "লোড করা যায়নি"));
  }, [customerId]);

  if (err) return <AdminErrorState message={err} />;
  if (!d) return <p className="text-sm">লোড হচ্ছে…</p>;

  return (
    <div className="space-y-4">
      <OversightNav current="rations" />
      <div className="text-sm">
        <Link className="text-blue-700 hover:underline" href={`${PAGE}/rations`}>← সব রেশন</Link>
      </div>
      <AdminFormSection title={d.farmer.name || "খামারি"} description="খামারির পরিচয় ও যোগাযোগ">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm md:grid-cols-4">
          <div><dt className="text-zinc-500">ফোন</dt><dd>{d.farmer.phone ?? "—"}</dd></div>
          <div><dt className="text-zinc-500">ইমেইল</dt><dd className="break-all">{d.farmer.email}</dd></div>
          <div><dt className="text-zinc-500">গ্রাম</dt><dd>{d.farmer.village ?? "—"}</dd></div>
          <div><dt className="text-zinc-500">অ্যাকাউন্ট</dt><dd>{d.farmer.accountStatus}</dd></div>
          <div><dt className="text-zinc-500">যোগ দিয়েছেন</dt><dd>{day(d.farmer.joinedAt)}</dd></div>
          <div><dt className="text-zinc-500">খামারি আইডি</dt><dd className="break-all text-xs">{d.farmer.customerId}</dd></div>
          <div><dt className="text-zinc-500">ইউজার আইডি</dt><dd className="break-all text-xs">{d.farmer.userId}</dd></div>
        </dl>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="পশু" value={d.totals.animals} />
          <Stat label="চালু রেশন আছে" value={d.totals.withActiveRation} tone="green" />
          <Stat label="মোট রেশন সংস্করণ" value={d.totals.rationVersions} />
          <Stat label="জরুরি বদল (৩০ দিন)" value={d.totals.emergencies30d} tone={d.totals.emergencies30d >= 3 ? "red" : d.totals.emergencies30d > 0 ? "amber" : "gray"} />
        </div>
      </AdminFormSection>

      <AdminFormSection title="পশু ও তাদের রেশন" description="যেকোনো পশুতে চাপ দিয়ে ইতিহাস ও বন্ধ খোলার কাজ দেখুন।">
        {d.animals.length === 0 ? (
          <p className="text-sm text-zinc-500">কোনো পশু নেই।</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-zinc-500">
                  <th className="py-2 pr-3">পশু</th>
                  <th className="py-2 pr-3">উদ্দেশ্য / ওজন</th>
                  <th className="py-2 pr-3">চালু রেশন</th>
                  <th className="py-2 pr-3">অবস্থা</th>
                  <th className="py-2">সংস্করণ</th>
                </tr>
              </thead>
              <tbody>
                {d.animals.map((a) => (
                  <tr key={a.animalId} className="border-b align-top">
                    <td className="py-2 pr-3"><AnimalLink id={a.animalId} name={a.name} tag={a.tagNumber} /><div className="text-xs text-zinc-500">{a.stage ?? a.kind}</div></td>
                    <td className="py-2 pr-3">{a.purpose ? (PURPOSE_BN[a.purpose] ?? a.purpose) : "—"}{a.weightKg ? <div className="text-xs text-zinc-500">{a.weightKg} কেজি</div> : null}</td>
                    <td className="py-2 pr-3">
                      {a.ration ? (
                        <>
                          {TIER_BN[a.ration.tier] ?? a.ration.tier}
                          <div className="text-xs text-zinc-500">{tk(a.ration.costBdtPerDay)}/দিন · {day(a.ration.startedAt)} থেকে</div>
                        </>
                      ) : (
                        <span className="text-zinc-400">নেই</span>
                      )}
                    </td>
                    <td className="py-2 pr-3">
                      {a.ration ? (
                        a.ration.state === "LOCKED" ? <Badge tone="amber">বন্ধ — আর {a.ration.daysLeft} দিন</Badge> : a.ration.state === "RELEASED" ? <Badge tone="blue">খোলা</Badge> : <Badge tone="gray">বদলানো যায়</Badge>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-2">{a.versions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminFormSection>

      <AdminFormSection title="এই খামারির লগ" description="বন্ধ খোলা, নোট ও জরুরি বদল।">
        <EventTable rows={d.events} />
      </AdminFormSection>
    </div>
  );
}

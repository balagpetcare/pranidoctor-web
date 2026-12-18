"use client";

import { useCallback, useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";

import {
  AnimalLink,
  api,
  Badge,
  btnGhost,
  btnPrimary,
  day,
  FarmerLink,
  inputCls,
  OversightNav,
  Pager,
  PURPOSE_BN,
  StateBadge,
  tk,
  TIER_BN,
  type RationRow,
} from "./oversight-shared";

type Res = { total: number; capped: boolean; page: number; pageSize: number; items: RationRow[] };

export function OversightRations({ initialState }: { initialState?: string }) {
  const [q, setQ] = useState("");
  const [state, setState] = useState(initialState ?? "");
  const [purpose, setPurpose] = useState("");
  const [source, setSource] = useState("");
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<Res | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (p: number) => {
      setBusy(true);
      try {
        const sp = new URLSearchParams({ page: String(p), pageSize: "25" });
        if (q.trim()) sp.set("q", q.trim());
        if (state) sp.set("state", state);
        if (purpose) sp.set("purpose", purpose);
        if (source) sp.set("source", source);
        setRes(await api<Res>(`/rations?${sp.toString()}`));
        setPage(p);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "লোড করা যায়নি");
      } finally {
        setBusy(false);
      }
    },
    [q, state, purpose, source],
  );

  useEffect(() => {
    void load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, purpose, source]);

  return (
    <div className="space-y-4">
      <OversightNav current="rations" />
      <AdminFormSection title="সব রেশন — খুঁজুন ও যাচাই করুন" description="পশুর নাম, ট্যাগ, খামারির নাম, ফোন, ইমেইল বা আইডি দিয়ে খুঁজুন। যেকোনো সারিতে চাপ দিয়ে পশু বা খামারির পুরো বিবরণ ও ইতিহাস দেখুন।">
        <form
          className="mb-4 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void load(1);
          }}
        >
          <input className={`${inputCls} w-72`} placeholder="নাম / ট্যাগ / ফোন / ইমেইল / আইডি" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={inputCls} value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">সব অবস্থা</option>
            <option value="LOCKED">বন্ধ</option>
            <option value="RELEASED">বিশেষজ্ঞ খুলেছেন</option>
            <option value="OPEN">বদলানো যায়</option>
            <option value="EMERGENCY">জরুরি বদল হয়েছে</option>
          </select>
          <select className={inputCls} value={purpose} onChange={(e) => setPurpose(e.target.value)}>
            <option value="">সব উদ্দেশ্য</option>
            {Object.entries(PURPOSE_BN).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select className={inputCls} value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">কে বানিয়েছে: সবাই</option>
            <option value="FARMER">খামারি</option>
            <option value="SPECIALIST">বিশেষজ্ঞ</option>
          </select>
          <button type="submit" className={btnPrimary} disabled={busy}>
            খুঁজুন
          </button>
          <button
            type="button"
            className={btnGhost}
            onClick={() => {
              setQ("");
              setState("");
              setPurpose("");
              setSource("");
            }}
          >
            পরিষ্কার
          </button>
        </form>

        {res === null ? (
          <p className="text-sm">লোড হচ্ছে…</p>
        ) : res.items.length === 0 ? (
          <p className="text-sm">কোনো রেশন পাওয়া যায়নি।</p>
        ) : (
          <>
            {res.capped ? <p className="mb-2 text-xs text-amber-700">প্রথম ২০০০টি রেশনের মধ্যে খোঁজা হয়েছে — সার্চ আরও নির্দিষ্ট করুন।</p> : null}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-zinc-500">
                    <th className="py-2 pr-3">পশু</th>
                    <th className="py-2 pr-3">খামারি</th>
                    <th className="py-2 pr-3">উদ্দেশ্য / ওজন</th>
                    <th className="py-2 pr-3">রেশন</th>
                    <th className="py-2 pr-3">শুরু</th>
                    <th className="py-2 pr-3">অবস্থা</th>
                    <th className="py-2">সংস্করণ</th>
                  </tr>
                </thead>
                <tbody>
                  {res.items.map((r) => (
                    <tr key={r.planId} className="border-b align-top">
                      <td className="py-2 pr-3">
                        <AnimalLink id={r.animalId} name={r.animalName} tag={r.tagNumber} />
                        {r.planKind ? <div className="mt-0.5"><Badge tone="amber">{r.planKind === "QURBANI" ? "কোরবানি" : r.planKind}</Badge></div> : null}
                      </td>
                      <td className="py-2 pr-3">
                        <FarmerLink id={r.customerId} name={r.ownerName} />
                        <div className="text-xs text-zinc-500">{r.phone ?? r.email}</div>
                      </td>
                      <td className="py-2 pr-3">
                        {r.purpose ? (PURPOSE_BN[r.purpose] ?? r.purpose) : "—"}
                        {r.weightKg ? <div className="text-xs text-zinc-500">{r.weightKg} কেজি</div> : null}
                      </td>
                      <td className="py-2 pr-3">
                        {TIER_BN[r.tier] ?? r.tier}
                        <div className="text-xs text-zinc-500">
                          {tk(r.costBdtPerDay)}/দিন · {r.source === "SPECIALIST" ? "বিশেষজ্ঞ" : "খামারি"}
                        </div>
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap">{day(r.startedAt)}</td>
                      <td className="py-2 pr-3">
                        <StateBadge row={r} />
                        {r.release?.active ? <div className="mt-1 max-w-[16rem] text-xs text-zinc-500">{r.release.noteBn}</div> : null}
                      </td>
                      <td className="py-2">{r.versions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={res.page} pageSize={res.pageSize} total={res.total} onPage={(p) => void load(p)} />
          </>
        )}
      </AdminFormSection>
    </div>
  );
}

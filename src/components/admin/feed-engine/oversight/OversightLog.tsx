"use client";

import { useCallback, useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminFetch } from "@/lib/admin/admin-fetch";

import { ACTIONS, api, btnGhost, btnPrimary, EventTable, inputCls, OversightNav, Pager, type EventRow } from "./oversight-shared";

type Res = { total: number; page: number; pageSize: number; items: EventRow[] };

export function OversightLog() {
  const [action, setAction] = useState("");
  const [actorKind, setActorKind] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Res | null>(null);
  const [busy, setBusy] = useState(false);

  const query = useCallback(
    (page: number) => {
      const sp = new URLSearchParams({ page: String(page), pageSize: "50" });
      if (action) sp.set("action", action);
      if (actorKind) sp.set("actorKind", actorKind);
      if (from) sp.set("from", new Date(`${from}T00:00:00`).toISOString());
      if (to) sp.set("to", new Date(`${to}T23:59:59`).toISOString());
      if (q.trim()) sp.set("q", q.trim());
      return sp;
    },
    [action, actorKind, from, to, q],
  );

  const load = useCallback(
    async (page: number) => {
      setBusy(true);
      try {
        setRes(await api<Res>(`/events?${query(page).toString()}`));
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "লোড করা যায়নি");
      } finally {
        setBusy(false);
      }
    },
    [query],
  );

  useEffect(() => {
    void load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, actorKind]);

  async function exportCsv() {
    try {
      const sp = query(1);
      sp.delete("page");
      sp.delete("pageSize");
      const r = await adminFetch(`/api/admin/feed-engine/oversight/events/export?${sp.toString()}`);
      if (!r.ok) throw new Error("এক্সপোর্ট করা যায়নি");
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ration-oversight-log-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "এক্সপোর্ট ব্যর্থ");
    }
  }

  return (
    <div className="space-y-4">
      <OversightNav current="log" />
      <AdminFormSection title="অডিট লগ" description="বন্ধ খোলা/বন্ধ করা, নোট ও কৃষকের জরুরি বদল — কে, কখন, কেন। লগ মুছে ফেলা বা বদলানো যায় না।">
        <form
          className="mb-4 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void load(1);
          }}
        >
          <select className={inputCls} value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">সব কাজ</option>
            {Object.entries(ACTIONS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select className={inputCls} value={actorKind} onChange={(e) => setActorKind(e.target.value)}>
            <option value="">সবাই</option>
            <option value="SPECIALIST">বিশেষজ্ঞ</option>
            <option value="FARMER">খামারি</option>
            <option value="SYSTEM">সিস্টেম</option>
          </select>
          <label className="text-xs text-zinc-500">
            থেকে <input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="text-xs text-zinc-500">
            পর্যন্ত <input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <input className={`${inputCls} w-60`} placeholder="নোট / নাম / আইডি" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="submit" className={btnPrimary} disabled={busy}>
            খুঁজুন
          </button>
          <button type="button" className={btnGhost} onClick={() => void exportCsv()}>
            CSV এক্সপোর্ট
          </button>
        </form>
        {res === null ? (
          <p className="text-sm">লোড হচ্ছে…</p>
        ) : (
          <>
            <EventTable rows={res.items} />
            <Pager page={res.page} pageSize={res.pageSize} total={res.total} onPage={(p) => void load(p)} />
          </>
        )}
      </AdminFormSection>
    </div>
  );
}

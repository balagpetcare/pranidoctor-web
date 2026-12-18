"use client";

import { useCallback, useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Nutrient = "cp" | "tdn" | "me" | "ndf" | "ca" | "p";
type Row = {
  nutrient: Nutrient;
  min: number | null;
  ideal: number | null;
  max: number | null;
  sourceIds: string[];
  confidence: "SOURCED" | "ESTIMATE";
  noteBn: string;
};
type Purpose = { purpose: string; labelBn: string; basisBn: string; rows: Row[] };
type Source = { id: string; title: string; url: string | null; noteBn: string };
type Standards = {
  version: string;
  status: "DRAFT" | "CONFIRMED";
  confirmedAt: string | null;
  confirmedBy: string | null;
  confirmNoteBn: string | null;
  sources: Source[];
  purposes: Purpose[];
};

const NUTRIENT_BN: Record<Nutrient, string> = {
  cp: "প্রোটিন (CP) %",
  tdn: "শক্তি (TDN) %",
  me: "শক্তি (ME) MJ/কেজি",
  ndf: "আঁশ (NDF) %",
  ca: "ক্যালসিয়াম %",
  p: "ফসফরাস %",
};

const num =
  "w-20 rounded-md border border-zinc-300 bg-white px-1.5 py-1 text-right text-sm dark:border-zinc-600 dark:bg-zinc-950";
const btn =
  "inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-sm font-medium text-blue-800 shadow-sm transition hover:bg-blue-100 disabled:opacity-50 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-200";
const btnSolid =
  "inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50";

const parse = (v: string): number | null => {
  const t = v.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

export function NutrientStandardsAdmin() {
  const [data, setData] = useState<Standards | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await readAdminJson<{ standards: Standards }>(await adminFetch("/api/admin/feed-engine/nutrient-standards"));
      setData(r.standards);
      setDirty(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const edit = (pi: number, ri: number, patch: Partial<Row>) => {
    setData((d) => {
      if (!d) return d;
      const purposes = d.purposes.map((p, i) => (i !== pi ? p : { ...p, rows: p.rows.map((r, j) => (j !== ri ? r : { ...r, ...patch })) }));
      return { ...d, purposes };
    });
    setDirty(true);
  };

  const save = async (confirm: boolean) => {
    if (!data) return;
    setBusy(true);
    try {
      const r = await readAdminJson<{ standards: Standards }>(
        await adminFetch("/api/admin/feed-engine/nutrient-standards", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ standards: data, confirm, ...(confirm && note.trim() ? { confirmNoteBn: note.trim() } : {}) }),
        }),
      );
      setData(r.standards);
      setDirty(false);
      toast.success(confirm ? "কনফার্ম হয়েছে — অ্যাপে এখন থেকে এই মান দিয়ে তুলনা দেখাবে" : "খসড়া সংরক্ষিত — কনফার্ম না করা পর্যন্ত অ্যাপে তুলনা দেখাবে না");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "সংরক্ষণ ব্যর্থ");
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!window.confirm("গবেষণা করা ডিফল্ট মান ফিরিয়ে আনবেন? আপনার বদলানো মান মুছে যাবে।")) return;
    setBusy(true);
    try {
      const r = await readAdminJson<{ standards: Standards }>(await adminFetch("/api/admin/feed-engine/nutrient-standards", { method: "POST" }));
      setData(r.standards);
      setDirty(false);
      toast.success("ডিফল্ট মান ফিরেছে (খসড়া) — কনফার্ম করুন");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ব্যর্থ");
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <p className="text-sm text-zinc-500">লোড হচ্ছে…</p>;
  const srcTitle = (id: string) => data.sources.find((s) => s.id === id)?.title ?? id;

  return (
    <div className="space-y-6">
      <AdminFormSection
        title="খাদ্য ও পুষ্টি — আদর্শ মান"
        description="প্রতিটি উদ্দেশ্যের জন্য রেশনের শুষ্ক-খাবারে (DM) প্রতিটি পুষ্টির ন্যূনতম, আদর্শ ও সর্বোচ্চ মান। অ্যাপে রেশনের পুষ্টি এই মানের সঙ্গে তুলনা হয়।"
      >
        <div className="flex flex-wrap items-center gap-3">
          <AdminBadge variant={data.status === "CONFIRMED" ? "success" : "warning"}>
            {data.status === "CONFIRMED" ? "কনফার্মড" : "খসড়া — অ্যাপে দেখাবে না"}
          </AdminBadge>
          <span className="text-xs text-zinc-500">সংস্করণ {data.version}</span>
          {data.confirmedAt ? <span className="text-xs text-zinc-500">কনফার্ম: {data.confirmedAt.slice(0, 10)}</span> : null}
        </div>
        {data.confirmNoteBn ? <p className="text-sm text-amber-700 dark:text-amber-300">{data.confirmNoteBn}</p> : null}
        <p className="text-xs text-zinc-500">
          &quot;উৎস&quot; কলামে SOURCED = সারণি থেকে সরাসরি, ESTIMATE = কাছাকাছি সারণি থেকে গোল করা আনুমানিক মান। ছাপার বই (NRC, ICAR) মিলিয়ে নিলে মান ঠিক করে আবার কনফার্ম করুন।
        </p>
      </AdminFormSection>

      {data.purposes.map((p, pi) => (
        <AdminFormSection key={p.purpose} title={p.labelBn} description={p.basisBn}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-zinc-500">
                  <th className="py-1.5 pr-2">পুষ্টি</th>
                  <th className="px-1">ন্যূনতম</th>
                  <th className="px-1">আদর্শ</th>
                  <th className="px-1">সর্বোচ্চ</th>
                  <th className="px-2">উৎস</th>
                  <th className="px-2">নোট</th>
                </tr>
              </thead>
              <tbody>
                {p.rows.map((r, ri) => (
                  <tr key={r.nutrient} className="border-b align-top last:border-0">
                    <td className="py-2 pr-2 font-medium">{NUTRIENT_BN[r.nutrient]}</td>
                    {(["min", "ideal", "max"] as const).map((k) => (
                      <td key={k} className="px-1 py-2">
                        <input className={num} inputMode="decimal" value={r[k] ?? ""} onChange={(e) => edit(pi, ri, { [k]: parse(e.target.value) } as Partial<Row>)} />
                      </td>
                    ))}
                    <td className="px-2 py-2">
                      <AdminBadge variant={r.confidence === "SOURCED" ? "success" : "warning"}>{r.confidence === "SOURCED" ? "সারণি" : "আনুমানিক"}</AdminBadge>
                      <ul className="mt-1 space-y-0.5 text-xs text-zinc-500">
                        {r.sourceIds.map((id) => (
                          <li key={id} title={srcTitle(id)}>
                            {id}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-2 py-2 text-xs text-zinc-600 dark:text-zinc-400">{r.noteBn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminFormSection>
      ))}

      <AdminFormSection title="উৎস-রেফারেন্স" description="এই মানগুলো যে প্রকাশিত সারণি/নির্দেশিকা থেকে নেওয়া।">
        <ul className="space-y-3 text-sm">
          {data.sources.map((s) => (
            <li key={s.id}>
              <span className="mr-2 rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-mono dark:bg-zinc-800">{s.id}</span>
              {s.url ? (
                <a href={s.url} target="_blank" rel="noreferrer" className="text-blue-700 underline dark:text-blue-300">
                  {s.title}
                </a>
              ) : (
                <span>{s.title}</span>
              )}
              <p className="mt-0.5 text-xs text-zinc-500">{s.noteBn}</p>
            </li>
          ))}
        </ul>
      </AdminFormSection>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-xl border bg-white/95 p-3 shadow-lg backdrop-blur dark:bg-zinc-900/95">
        <input
          className="min-w-[14rem] flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
          placeholder="কনফার্মের নোট (যেমন: মূল বই মিলিয়ে দেখা হয়েছে)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button type="button" className={btn} disabled={busy} onClick={() => void reset()}>
          ডিফল্টে ফেরান
        </button>
        <button type="button" className={btn} disabled={busy || !dirty} onClick={() => void save(false)}>
          খসড়া সংরক্ষণ
        </button>
        <button type="button" className={btnSolid} disabled={busy} onClick={() => void save(true)}>
          সংরক্ষণ ও কনফার্ম
        </button>
      </div>
    </div>
  );
}

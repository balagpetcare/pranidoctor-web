"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";
const btn =
  "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:hover:bg-zinc-900";
const btnPrimary = "rounded-lg bg-emerald-700 px-3 py-1.5 text-sm text-white hover:bg-emerald-800 disabled:opacity-50";
const th = "px-3 py-2 text-left font-medium";
const td = "px-3 py-2";

const JSON_HEADERS = { "Content-Type": "application/json" };

function useLoad<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await readAdminJson<T>(await adminFetch(url)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [url]);
  useEffect(() => {
    void load();
  }, [load]);
  return { data, error, load };
}

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleString("bn-BD") : "—");

// ───────────────────────── Requirement sets ─────────────────────────

type SetStatus = "DRAFT" | "IN_REVIEW" | "ACTIVE" | "SUPERSEDED" | "WITHDRAWN";
type SetRow = {
  id: string;
  versionNo: number;
  status: SetStatus;
  coefficients: unknown;
  sourceNote: string | null;
  reviewedAt: string | null;
  activatedAt: string | null;
  createdAt: string;
};
type SetsResp = { items: SetRow[]; template: unknown };

const STATUS_BN: Record<SetStatus, string> = {
  DRAFT: "খসড়া",
  IN_REVIEW: "পর্যালোচনায়",
  ACTIVE: "চালু",
  SUPERSEDED: "প্রতিস্থাপিত",
  WITHDRAWN: "প্রত্যাহৃত",
};

const NEXT_MOVES: Record<SetStatus, { to: SetStatus; label: string; primary?: boolean }[]> = {
  DRAFT: [
    { to: "IN_REVIEW", label: "পর্যালোচনায় পাঠান" },
    { to: "WITHDRAWN", label: "প্রত্যাহার" },
  ],
  IN_REVIEW: [
    { to: "ACTIVE", label: "চালু করুন", primary: true },
    { to: "DRAFT", label: "খসড়ায় ফেরত" },
    { to: "WITHDRAWN", label: "প্রত্যাহার" },
  ],
  ACTIVE: [{ to: "SUPERSEDED", label: "বন্ধ করুন" }],
  SUPERSEDED: [],
  WITHDRAWN: [],
};

export function RequirementSetsAdmin() {
  const { data, error, load } = useLoad<SetsResp>("/api/admin/feed-engine/requirement-sets");
  const [json, setJson] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function call(url: string, method: string, body: unknown, ok: string) {
    setBusy(true);
    setMsg(null);
    try {
      await readAdminJson(await adminFetch(url, { method, headers: JSON_HEADERS, body: JSON.stringify(body) }));
      setMsg(ok);
      setEditId(null);
      setJson(null);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "ব্যর্থ হয়েছে");
    } finally {
      setBusy(false);
    }
  }

  function parse(): Record<string, unknown> | null {
    try {
      const v: unknown = JSON.parse(json ?? "");
      if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
    } catch {
      /* fallthrough */
    }
    setMsg("JSON সঠিক নয়");
    return null;
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;
  const active = data.items.find((s) => s.status === "ACTIVE");

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="চাহিদা সহগ-সেট"
        description="রেশন হিসাবের সব সহগ (রক্ষণাবেক্ষণ, দুধ, বৃদ্ধি, গর্ভাবস্থা, DMI সীমা) এখানে সংস্করণ করে রাখা হয়। শুধু একটি সেট চালু থাকে; চালু সেট না থাকলে কৃষক কোনো সংখ্যা দেখেন না। খসড়া → পর্যালোচনা → চালু।"
      />
      <p className="text-sm">
        বর্তমানে চালু:{" "}
        {active ? (
          <b>
            সংস্করণ {active.versionNo} ({fmtDate(active.activatedAt)})
          </b>
        ) : (
          <b className="text-red-700">কোনো সেট চালু নেই — কৃষকের রেশন হিসাব বন্ধ</b>
        )}
      </p>
      {msg ? <p className="text-sm text-emerald-800">{msg}</p> : null}

      <AdminFormSection
        title={editId ? "খসড়া সম্পাদনা" : "নতুন সহগ-সেট"}
        description="পশুখাদ্য বিশেষজ্ঞ/ICAR উৎস যাচাই করে সংখ্যা বসান। সংরক্ষণের সময় সার্ভার সীমা ও ধারাবাহিকতা যাচাই করে।"
      >
        {json === null ? (
          <button className={btn} onClick={() => setJson(JSON.stringify(data.template, null, 2))}>
            টেমপ্লেট (DRAFT) থেকে শুরু করুন
          </button>
        ) : (
          <div className="grid gap-3">
            <textarea className={`${input} h-72 font-mono text-xs`} value={json} onChange={(e) => setJson(e.target.value)} />
            <input className={input} placeholder="উৎস/নোট (যেমন ICAR 2013 সারণি ৩)" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="flex gap-2">
              <button
                className={btnPrimary}
                disabled={busy}
                onClick={() => {
                  const c = parse();
                  if (!c) return;
                  if (editId) void call(`/api/admin/feed-engine/requirement-sets/${editId}`, "PATCH", { action: "update", coefficients: c, sourceNote: note || undefined }, "খসড়া হালনাগাদ হয়েছে");
                  else void call("/api/admin/feed-engine/requirement-sets", "POST", { coefficients: c, sourceNote: note || undefined }, "নতুন খসড়া তৈরি হয়েছে");
                }}
              >
                {editId ? "হালনাগাদ" : "খসড়া তৈরি"}
              </button>
              <button className={btn} onClick={() => { setJson(null); setEditId(null); }}>
                বাতিল
              </button>
            </div>
          </div>
        )}
      </AdminFormSection>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 dark:bg-zinc-900">
            <tr>
              <th className={th}>সংস্করণ</th>
              <th className={th}>অবস্থা</th>
              <th className={th}>উৎস/নোট</th>
              <th className={th}>তৈরি</th>
              <th className={th}>কাজ</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((s) => (
              <tr key={s.id} className="border-t border-zinc-200 dark:border-zinc-700">
                <td className={td}>{s.versionNo}</td>
                <td className={td}>{STATUS_BN[s.status]}</td>
                <td className={td}>{s.sourceNote ?? "—"}</td>
                <td className={td}>{fmtDate(s.createdAt)}</td>
                <td className={`${td} flex flex-wrap gap-2`}>
                  {s.status === "DRAFT" ? (
                    <button
                      className={btn}
                      onClick={() => { setEditId(s.id); setNote(s.sourceNote ?? ""); setJson(JSON.stringify(s.coefficients, null, 2)); }}
                    >
                      সম্পাদনা
                    </button>
                  ) : (
                    <button className={btn} onClick={() => { setEditId(null); setNote(s.sourceNote ?? ""); setJson(JSON.stringify(s.coefficients, null, 2)); }}>
                      কপি করে নতুন
                    </button>
                  )}
                  {NEXT_MOVES[s.status].map((m) => (
                    <button
                      key={m.to}
                      className={m.primary ? btnPrimary : btn}
                      disabled={busy}
                      onClick={() => {
                        if (m.to === "ACTIVE" && !confirm("এটি চালু করলে বর্তমান চালু সেট বন্ধ হবে এবং সব কৃষকের হিসাব এই সহগে চলবে। নিশ্চিত?")) return;
                        void call(`/api/admin/feed-engine/requirement-sets/${s.id}`, "PATCH", { action: "move", to: m.to }, "অবস্থা পরিবর্তন হয়েছে");
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </td>
              </tr>
            ))}
            {data.items.length === 0 ? (
              <tr>
                <td className={td} colSpan={5}>
                  কোনো সেট নেই।
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ───────────────────────── Main prices ─────────────────────────

type PriceRow = { ingredientCode: string; regionKey: string; priceBdtPerKg: number; confirmedAt: string };

export function MainPricesAdmin() {
  const { data, error, load } = useLoad<{ items: PriceRow[] }>("/api/admin/feed-engine/prices");
  const [code, setCode] = useState("");
  const [region, setRegion] = useState("");
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await readAdminJson(
        await adminFetch("/api/admin/feed-engine/prices", {
          method: "PUT",
          headers: JSON_HEADERS,
          body: JSON.stringify({ ingredientCode: code.trim(), regionKey: region.trim() || undefined, price: Number(price) }),
        }),
      );
      setMsg("মূল দাম সংরক্ষিত হয়েছে (লগে রেকর্ড হয়েছে)");
      setPrice("");
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "সংরক্ষণ হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="মূল দাম তালিকা"
        description="শুধু এই তালিকার দামই রেশন হিসাবে ব্যবহার হয়। অঞ্চল ফাঁকা = সারা দেশ। কৃষক নিজের দাম দিলে শুধু তার নিজের হিসাবে প্রযোজ্য; সবার জন্য বদলাতে হলে অনুমোদিত প্রস্তাব লাগবে।"
      />
      <AdminFormSection title="দাম নির্ধারণ">
        <form onSubmit={save} className="grid max-w-xl gap-3 sm:grid-cols-4">
          <input className={input} placeholder="উপাদান কোড" value={code} onChange={(e) => setCode(e.target.value)} required />
          <input className={input} placeholder="অঞ্চল (ঐচ্ছিক)" value={region} onChange={(e) => setRegion(e.target.value)} />
          <input className={input} type="number" step="0.01" min="0" placeholder="৳/কেজি" value={price} onChange={(e) => setPrice(e.target.value)} required />
          <button className={btnPrimary} disabled={busy}>
            সংরক্ষণ
          </button>
        </form>
        {msg ? <p className="mt-2 text-sm text-emerald-800">{msg}</p> : null}
      </AdminFormSection>
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 dark:bg-zinc-900">
            <tr>
              <th className={th}>উপাদান</th>
              <th className={th}>অঞ্চল</th>
              <th className={th}>৳/কেজি</th>
              <th className={th}>নিশ্চিত হয়েছে</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((r) => (
              <tr key={`${r.ingredientCode}|${r.regionKey}`} className="border-t border-zinc-200 dark:border-zinc-700">
                <td className={td}>{r.ingredientCode}</td>
                <td className={td}>{r.regionKey || "সারা দেশ"}</td>
                <td className={td}>{r.priceBdtPerKg}</td>
                <td className={td}>{fmtDate(r.confirmedAt)}</td>
              </tr>
            ))}
            {data.items.length === 0 ? (
              <tr>
                <td className={td} colSpan={4}>
                  কোনো দাম নেই — দাম না থাকলে কৃষককে নিজের দাম দিতে হবে।
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ───────────────────────── Price requests ─────────────────────────

type ReqRow = {
  id: string;
  ingredientCode: string;
  regionKey: string;
  proposerKind: string;
  proposedPriceBdtPerKg: number;
  note: string | null;
  status: string;
  createdAt: string;
};

export function PriceRequestsAdmin() {
  const [status, setStatus] = useState<"PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const { data, error, load } = useLoad<{ items: ReqRow[] }>(`/api/admin/feed-engine/price-requests?status=${status}`);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function decide(id: string, approve: boolean) {
    const reviewNote = approve ? undefined : (prompt("প্রত্যাখ্যানের কারণ (ঐচ্ছিক)") ?? undefined);
    setBusy(id);
    setMsg(null);
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/feed-engine/price-requests/${id}`, {
          method: "PATCH",
          headers: JSON_HEADERS,
          body: JSON.stringify({ approve, note: reviewNote }),
        }),
      );
      setMsg(approve ? "অনুমোদিত — মূল তালিকা হালনাগাদ ও লগ হয়েছে" : "প্রত্যাখ্যান করা হয়েছে");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "ব্যর্থ হয়েছে");
    } finally {
      setBusy(null);
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="দাম প্রস্তাব অনুমোদন" description="কৃষক/বিক্রেতার পাঠানো দাম প্রতিবার অ্যাডমিন যাচাই করে অনুমোদন দেয়; অনুমোদনে মূল তালিকা বদলায় ও লগ লেখা হয়।" />
      <div className="flex gap-2">
        {(["PENDING", "APPROVED", "REJECTED"] as const).map((s) => (
          <button key={s} className={s === status ? btnPrimary : btn} onClick={() => setStatus(s)}>
            {s === "PENDING" ? "অপেক্ষমাণ" : s === "APPROVED" ? "অনুমোদিত" : "প্রত্যাখ্যাত"}
          </button>
        ))}
      </div>
      {msg ? <p className="text-sm text-emerald-800">{msg}</p> : null}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 dark:bg-zinc-900">
            <tr>
              <th className={th}>উপাদান</th>
              <th className={th}>অঞ্চল</th>
              <th className={th}>প্রস্তাবক</th>
              <th className={th}>প্রস্তাবিত ৳/কেজি</th>
              <th className={th}>নোট</th>
              <th className={th}>সময়</th>
              <th className={th}>কাজ</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((r) => (
              <tr key={r.id} className="border-t border-zinc-200 dark:border-zinc-700">
                <td className={td}>{r.ingredientCode}</td>
                <td className={td}>{r.regionKey || "সারা দেশ"}</td>
                <td className={td}>{r.proposerKind === "FARMER" ? "কৃষক" : "বিক্রেতা"}</td>
                <td className={td}>{r.proposedPriceBdtPerKg}</td>
                <td className={td}>{r.note ?? "—"}</td>
                <td className={td}>{fmtDate(r.createdAt)}</td>
                <td className={`${td} flex gap-2`}>
                  {r.status === "PENDING" ? (
                    <>
                      <button className={btnPrimary} disabled={busy === r.id} onClick={() => void decide(r.id, true)}>
                        অনুমোদন
                      </button>
                      <button className={btn} disabled={busy === r.id} onClick={() => void decide(r.id, false)}>
                        প্রত্যাখ্যান
                      </button>
                    </>
                  ) : null}
                </td>
              </tr>
            ))}
            {data.items.length === 0 ? (
              <tr>
                <td className={td} colSpan={7}>
                  কিছু নেই।
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ───────────────────────── Price audit ─────────────────────────

type AuditRow = {
  id: string;
  ingredientCode: string;
  regionKey: string;
  old: number | null;
  new: number;
  source: string;
  changedByUserId: string | null;
  createdAt: string;
};

export function PriceAuditAdmin() {
  const { data, error, load } = useLoad<{ items: AuditRow[] }>("/api/admin/feed-engine/price-audit");
  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;
  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="দাম পরিবর্তনের লগ" description="মূল তালিকার প্রতিটি পরিবর্তনের পুরোনো/নতুন দাম, উৎস ও কে বদলেছেন (সর্বশেষ ১০০টি)।" />
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 dark:bg-zinc-900">
            <tr>
              <th className={th}>সময়</th>
              <th className={th}>উপাদান</th>
              <th className={th}>অঞ্চল</th>
              <th className={th}>পুরোনো</th>
              <th className={th}>নতুন</th>
              <th className={th}>উৎস</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((r) => (
              <tr key={r.id} className="border-t border-zinc-200 dark:border-zinc-700">
                <td className={td}>{fmtDate(r.createdAt)}</td>
                <td className={td}>{r.ingredientCode}</td>
                <td className={td}>{r.regionKey || "সারা দেশ"}</td>
                <td className={td}>{r.old ?? "—"}</td>
                <td className={td}>{r.new}</td>
                <td className={td}>{r.source === "ADMIN_DIRECT" ? "অ্যাডমিন সরাসরি" : "অনুমোদিত প্রস্তাব"}</td>
              </tr>
            ))}
            {data.items.length === 0 ? (
              <tr>
                <td className={td} colSpan={6}>
                  এখনও কোনো পরিবর্তন নেই।
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

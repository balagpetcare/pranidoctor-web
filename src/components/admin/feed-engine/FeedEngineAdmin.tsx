"use client";

import { History } from "lucide-react";
import { adminToast as toast } from "@/lib/admin/toast";
import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination, PAGE_SIZES } from "@/components/admin-ui/AdminPagination";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";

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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);

  async function decide(id: string, approve: boolean) {
    const reviewNote = approve ? undefined : (await adminPrompt("প্রত্যাখ্যানের কারণ (ঐচ্ছিক)") ?? undefined);
    setBusy(id);
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/feed-engine/price-requests/${id}`, {
          method: "PATCH",
          headers: JSON_HEADERS,
          body: JSON.stringify({ approve, note: reviewNote }),
        }),
      );
      toast.success(approve ? "অনুমোদিত — মূল তালিকা হালনাগাদ ও লগ হয়েছে" : "প্রত্যাখ্যান করা হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ব্যর্থ হয়েছে");
    } finally {
      setBusy(null);
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;
  const cur = Math.min(page, Math.max(1, Math.ceil(data.items.length / pageSize)));
  const rows = data.items.slice((cur - 1) * pageSize, cur * pageSize);
  const tab = (on: boolean) =>
    `rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-[#ff6c2f] bg-[#fff1ea] text-[#ff6c2f]" : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)] hover:border-[#ff6c2f]"}`;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="দাম প্রস্তাব অনুমোদন" description="কৃষক/বিক্রেতার পাঠানো দাম প্রতিবার অ্যাডমিন যাচাই করে অনুমোদন দেয়; অনুমোদনে মূল তালিকা বদলায় ও লগ লেখা হয়।" />
      <div className="flex flex-wrap gap-2">
        {(["PENDING", "APPROVED", "REJECTED"] as const).map((s) => (
          <button key={s} type="button" className={tab(s === status)} onClick={() => { setStatus(s); setPage(1); }}>
            {s === "PENDING" ? "অপেক্ষমাণ" : s === "APPROVED" ? "অনুমোদিত" : "প্রত্যাখ্যাত"}
          </button>
        ))}
      </div>
      {data.items.length === 0 ? (
        <AdminEmptyState title="কিছু নেই" icon={History} />
      ) : (
        <>
          <AdminTable
            headers={["উপাদান", "অঞ্চল", "প্রস্তাবক", "প্রস্তাবিত ৳/কেজি", "নোট", "সময়", "অ্যাকশন"]}
            rows={rows.map((r) => [
              r.ingredientCode,
              r.regionKey || "সারা দেশ",
              <AdminBadge key="p" variant="info">{r.proposerKind === "FARMER" ? "কৃষক" : "বিক্রেতা"}</AdminBadge>,
              <span key="v" className="font-medium">{r.proposedPriceBdtPerKg}</span>,
              r.note ?? "—",
              fmtDate(r.createdAt),
              r.status === "PENDING" ? (
                <div key="a" className="flex gap-2">
                  <AdminActionButton className="!px-2 !py-1 text-xs" disabled={busy === r.id} onClick={() => void decide(r.id, true)}>অনুমোদন</AdminActionButton>
                  <AdminActionButton variant="secondary" className="!px-2 !py-1 text-xs" disabled={busy === r.id} onClick={() => void decide(r.id, false)}>প্রত্যাখ্যান</AdminActionButton>
                </div>
              ) : (
                ""
              ),
            ])}
          />
          <AdminPagination page={cur} pageSize={pageSize} total={data.items.length} onPage={setPage} onPageSize={(sz) => { setPageSize(sz); setPage(1); }} />
        </>
      )}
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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;
  const cur = Math.min(page, Math.max(1, Math.ceil(data.items.length / pageSize)));
  const rows = data.items.slice((cur - 1) * pageSize, cur * pageSize);
  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="দাম পরিবর্তনের লগ" description="মূল তালিকার প্রতিটি পরিবর্তনের পুরোনো/নতুন দাম, উৎস ও কে বদলেছেন (সর্বশেষ ১০০টি)।" />
      {data.items.length === 0 ? (
        <AdminEmptyState title="এখনও কোনো পরিবর্তন নেই" icon={History} />
      ) : (
        <>
          <AdminTable
            headers={["সময়", "উপাদান", "অঞ্চল", "পুরোনো", "নতুন", "উৎস"]}
            rows={rows.map((r) => [
              fmtDate(r.createdAt),
              r.ingredientCode,
              r.regionKey || "সারা দেশ",
              r.old ?? "—",
              <span key="n" className="font-medium">{r.new}</span>,
              <AdminBadge key="s" variant={r.source === "ADMIN_DIRECT" ? "info" : "success"}>{r.source === "ADMIN_DIRECT" ? "অ্যাডমিন সরাসরি" : "অনুমোদিত প্রস্তাব"}</AdminBadge>,
            ])}
          />
          <AdminPagination page={cur} pageSize={pageSize} total={data.items.length} onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} />
        </>
      )}
    </div>
  );
}

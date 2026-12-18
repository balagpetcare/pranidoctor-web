"use client";

import { Copy, Eye, FileSliders, Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { adminToast as toast } from "@/lib/admin/toast";
import { useCallback, useEffect, useState } from "react";

import { bnNumber } from "@/components/admin/areas/area-api";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination, PAGE_SIZES } from "@/components/admin-ui/AdminPagination";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { MOVE_CONFIRM, NEXT_MOVES, SETS_HREF, STATUS_BN, STATUS_VARIANT, type SetRow, type SetsResp, type SetStatus } from "./coefficient-fields";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-[#ff6c2f] bg-[#fff1ea] text-[#ff6c2f]" : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)] hover:border-[#ff6c2f]"}`;
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("bn-BD") : "—");

export function RequirementSetsAdmin() {
  const router = useRouter();
  const [data, setData] = useState<SetsResp | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"" | SetStatus>("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await readAdminJson<SetsResp>(await adminFetch("/api/admin/feed-engine/requirement-sets")));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function move(s: SetRow, to: SetStatus) {
    const ask = MOVE_CONFIRM[to];
    if (ask && !(await adminConfirm(ask))) return;
    setBusy(true);
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/feed-engine/requirement-sets/${s.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "move", to }) }),
      );
      toast.success(`সংস্করণ ${s.versionNo}: অবস্থা “${STATUS_BN[to]}” হয়েছে`);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ব্যর্থ হয়েছে");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const active = data.items.find((s) => s.status === "ACTIVE");
  const list = data.items.filter((s) => !status || s.status === status);
  const lastPage = Math.max(1, Math.ceil(list.length / pageSize));
  const cur = Math.min(page, lastPage);
  const rows = list.slice((cur - 1) * pageSize, cur * pageSize);
  const count = (st: SetStatus) => data.items.filter((s) => s.status === st).length;
  const label = (s: SetRow) => (typeof s.coefficients.version === "string" ? s.coefficients.version : "—");

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="চাহিদা সহগ-সেট"
        description="রেশন হিসাবের সব সহগ (রক্ষণাবেক্ষণ, দুধ, বৃদ্ধি, গর্ভাবস্থা, খাওয়ার সীমা, অ্যাসিডোসিস সুরক্ষা, বাছুরের সূচি) সংস্করণ করে রাখা হয়। শুধু একটি সেট চালু থাকে; চালু সেট না থাকলে কৃষক কোনো সংখ্যা দেখেন না। খসড়া → পর্যালোচনা → চালু।"
        actions={
          <AdminActionButton onClick={() => router.push(`${SETS_HREF}/new`)}>
            <Plus className="mr-1 inline size-4" aria-hidden />
            নতুন সহগ-সেট
          </AdminActionButton>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard title="চালু সংস্করণ" titleEn="Active" value={active ? bnNumber(active.versionNo) : "নেই"} description={active ? `চালু হয়েছে ${fmt(active.activatedAt)}` : "কৃষকের রেশন হিসাব বন্ধ"} icon={FileSliders} tone={active ? "green" : "red"} />
        <AdminStatCard title="খসড়া" titleEn="Draft" value={bnNumber(count("DRAFT"))} description="সম্পাদনা করা যায়" icon={FileSliders} tone="orange" />
        <AdminStatCard title="পর্যালোচনায়" titleEn="In review" value={bnNumber(count("IN_REVIEW"))} description="চালু করার অপেক্ষায়" icon={FileSliders} tone="yellow" />
        <AdminStatCard title="মোট সংস্করণ" titleEn="Versions" value={bnNumber(data.items.length)} description="পুরোনোগুলো ইতিহাস হিসেবে থাকে" icon={FileSliders} tone="purple" />
      </div>

      <AdminFormSection title="সংস্করণের তালিকা" description="দেখতে বা সম্পাদনা করতে আইকনে ক্লিক করুন। চালু বা পুরোনো সেট বদলানো যায় না — “কপি করে নতুন” দিয়ে নতুন খসড়া বানান।">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={chip(status === "")} onClick={() => { setStatus(""); setPage(1); }}>সব ({bnNumber(data.items.length)})</button>
            {(Object.keys(STATUS_BN) as SetStatus[]).filter((st) => count(st) > 0).map((st) => (
              <button key={st} type="button" className={chip(status === st)} onClick={() => { setStatus(status === st ? "" : st); setPage(1); }}>
                {STATUS_BN[st]} ({bnNumber(count(st))})
              </button>
            ))}
          </div>
          {list.length === 0 ? (
            <AdminEmptyState title="কোনো সেট নেই" description="“নতুন সহগ-সেট” দিয়ে টেমপ্লেট থেকে শুরু করুন।" icon={FileSliders} />
          ) : (
            <AdminTable
              headers={["সংস্করণ", "নাম", "অবস্থা", "উৎস/নোট", "তৈরি", "চালু হয়েছে", "অ্যাকশন"]}
              rows={rows.map((s) => [
                <button key="v" type="button" className="font-semibold hover:text-[#ff6c2f]" onClick={() => router.push(`${SETS_HREF}/${s.id}`)}>
                  {bnNumber(s.versionNo)}
                </button>,
                <span key="n" className="text-xs">{label(s)}</span>,
                <AdminBadge key="s" variant={STATUS_VARIANT[s.status]}>{STATUS_BN[s.status]}</AdminBadge>,
                <span key="o" className="line-clamp-2 max-w-xs text-xs">{s.sourceNote ?? "—"}</span>,
                fmt(s.createdAt),
                fmt(s.activatedAt),
                <div key="a" className="space-y-1">
                  <AdminRowActions>
                    <AdminIconButton icon={s.status === "DRAFT" ? Pencil : Eye} label={s.status === "DRAFT" ? "সম্পাদনা" : "বিস্তারিত"} tone="primary" onClick={() => router.push(`${SETS_HREF}/${s.id}`)} />
                    <AdminIconButton icon={Copy} label="কপি করে নতুন" tone="info" onClick={() => router.push(`${SETS_HREF}/new?from=${s.id}`)} />
                  </AdminRowActions>
                  <div className="flex flex-wrap gap-1">
                    {NEXT_MOVES[s.status].map((m) => (
                      <AdminActionButton key={m.to} variant={m.primary ? "primary" : "secondary"} className="!px-2 !py-1 text-xs" disabled={busy} onClick={() => void move(s, m.to)}>
                        {m.label}
                      </AdminActionButton>
                    ))}
                  </div>
                </div>,
              ])}
            />
          )}
          {list.length > 0 ? <AdminPagination page={cur} pageSize={pageSize} total={list.length} onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} /> : null}
        </div>
      </AdminFormSection>
    </div>
  );
}

"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminDrawer } from "@/components/admin-ui/AdminDrawer";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { listPath, useCommunity, type AuditPage, type AuditRow } from "./client";
import { Choice, inputClass, LoadState, Overlay, useFormat } from "./ui";

const ACTIONS: Record<string, [string, string]> = {
  POST_MODERATE: ["পোস্টে সিদ্ধান্ত", "Post decision"], REPORT_RESOLVE: ["অভিযোগ নিষ্পত্তি", "Report resolved"], REPORTED_MESSAGE_VIEW: ["অভিযোগ করা বার্তা খোলা", "Reported message opened"],
  COURSE_REVIEW: ["কোর্স পর্যালোচনা", "Course review"], COURSE_REFUND: ["কোর্সের টাকা ফেরত", "Course refund"], HOME_SECTIONS_SAVE: ["হোম সেকশন বদল", "Home sections changed"],
  PURGE_REQUEST: ["মোছার আবেদন", "Deletion requested"], PURGE_APPROVE: ["মোছা অনুমোদন", "Deletion approved"], PURGE_REJECT: ["মোছা প্রত্যাখ্যান", "Deletion rejected"],
  SETTINGS_SAVE: ["সেটিং বদল", "Settings changed"], REVENUE_SPLIT: ["আয়ের ভাগ বদল", "Revenue split changed"],
  MEMBER_RESTRICT: ["সদস্যের ওপর বিধিনিষেধ", "Member restricted"], MEMBER_RESTRICTION_LIFT: ["বিধিনিষেধ খোলা", "Restriction lifted"],
};

export default function AuditLog() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [open, setOpen] = useState<AuditRow | null>(null);
  const state = useCommunity<AuditPage>(listPath("audit", page, { action, from, to }));
  const { pick, when } = useFormat();
  const name = (a: string) => (ACTIONS[a] ? pick(ACTIONS[a][0], ACTIONS[a][1]) : a);
  return (
    <>
      <AdminPageHeader title={pick("কমিউনিটি অডিট লগ", "Community audit log")} description={pick("কমিউনিটিতে প্রতিটি অ্যাডমিন সিদ্ধান্ত কে, কখন ও কেন নিয়েছেন তা এখানে আছে। এটি মোছা বা বদলানো যায় না।", "Every staff decision in the community: who, when and why. It cannot be edited or deleted.")} />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Choice label={pick("কাজের ধরন", "Kind of action")} value={action} onChange={(v) => { setAction(v); setPage(1); }} options={[["", pick("সব", "All")], ...(state.data?.actions ?? []).map((a) => [a, name(a)] as const)]} />
        <label className="flex flex-col gap-1 text-xs font-medium text-[var(--pd-admin-muted)]">{pick("থেকে", "From")}<input className={inputClass} type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} /></label>
        <label className="flex flex-col gap-1 text-xs font-medium text-[var(--pd-admin-muted)]">{pick("পর্যন্ত", "To")}<input className={inputClass} type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} /></label>
      </div>
      <LoadState state={state} isEmpty={(d) => !d.total} empty={pick("এই ফিল্টারে কোনো সিদ্ধান্ত নেই।", "No decisions match this filter.")}>
        {(d) => (
          <>
            <AdminTable
              caption={pick("অডিট লগ", "Audit log")} headers={[pick("কখন", "When"), pick("কে", "Who"), pick("কী", "What"), pick("কারণ", "Reason"), ""]}
              rows={d.rows.map((r) => [
                when(r.at), <div key="w"><p>{r.actorName}</p><p className="text-xs text-[var(--pd-admin-muted)]">{r.actorRole}</p></div>,
                <div key="a"><p className="font-medium">{name(r.action)}</p><p className="text-xs text-[var(--pd-admin-muted)]">{r.targetType}{r.targetId ? ` · ${r.targetId.slice(0, 10)}` : ""}</p></div>,
                <span key="r" className="line-clamp-2 max-w-xs">{r.reason ?? "—"}</span>,
                r.before !== null || r.after !== null ? <AdminActionButton key="d" type="button" variant="secondary" onClick={() => setOpen(r)}>{pick("বিস্তারিত", "Details")}</AdminActionButton> : null,
              ])}
            />
            <AdminPagination page={page} pageSize={d.pageSize} total={d.total} loading={state.loading} onPage={setPage} onPageSize={() => undefined} pageSizes={[d.pageSize]} />
          </>
        )}
      </LoadState>
      {open ? (
        <Overlay><AdminDrawer title={name(open.action)} description={`${open.actorName} · ${when(open.at)}`} onClose={() => setOpen(null)}>
          <div className="space-y-4 text-sm">
            {open.reason ? <p>{open.reason}</p> : null}
            {([[pick("আগে", "Before"), open.before], [pick("পরে", "After"), open.after]] as const).map(([k, v]) => v === null || v === undefined ? null : (
              <div key={k}><h3 className="mb-1 font-semibold">{k}</h3><pre dir="ltr" className="overflow-x-auto rounded-lg bg-[var(--pd-admin-app-bg)] p-3 text-xs">{JSON.stringify(v, null, 2)}</pre></div>
            ))}
          </div>
        </AdminDrawer></Overlay>
      ) : null}
    </>
  );
}

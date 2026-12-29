"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminDrawer } from "@/components/admin-ui/AdminDrawer";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminToast } from "@/lib/admin/toast";

import { communityApi, listPath, useCommunity, type Page, type Purge, type Report } from "./client";
import { DecisionDialog, LoadState, Overlay, Status, useFormat, type Decision } from "./ui";

type Opened = { reasonCode: string; messages: { id: string; senderName: string; bodyText: string; createdAt: string; reported: boolean }[] };

export default function MessagesAdmin({ view }: Readonly<{ view: "reports" | "retention" }>) {
  const { pick } = useFormat();
  return (
    <>
      <AdminPageHeader
        title={view === "reports" ? pick("অভিযোগ করা বার্তা", "Reported messages") : pick("মোছার অনুমোদন", "Deletion approvals")}
        description={view === "reports"
          ? pick("সাধারণ বার্তা কেউ পড়তে পারে না। শুধু অভিযোগ করা বার্তা খোলা যায়, আর প্রতিবার তা লেখা থাকে।", "Nobody can read ordinary messages. Only a reported one can be opened, and every look is recorded.")
          : pick("২ বছরের আগে কোনো বার্তা মোছা যায় না, আর আপনার অনুমোদন ছাড়া কখনোই না।", "Nothing is deleted before 2 years, and never without your approval.")}
      />
      {view === "reports" ? <Reported /> : <Retention />}
    </>
  );
}

function Reported() {
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const reports = useCommunity<Page<Report>>(listPath("message-reports", page, {}));
  const { pick, when } = useFormat();

  const read = (r: Report) => setDecision({
    title: pick("বার্তাটি খুলবেন?", "Open this message?"), message: pick("অভিযোগ করা বার্তা ও আশপাশের কয়েকটি বার্তা দেখা যাবে। কে কখন খুললেন তা লেখা থাকবে।", "You will see the reported message and a few around it. Who opened it, and when, is recorded."),
    confirm: pick("খুলুন", "Open"), run: async () => setOpened(await communityApi<Opened>(`message-reports/${r.id}/message`)),
  });
  const resolve = (r: Report, status: "ACTIONED" | "DISMISSED") => setDecision({
    title: status === "ACTIONED" ? pick("ব্যবস্থা নেওয়া হয়েছে?", "Mark as actioned?") : pick("অভিযোগ বাতিল করবেন?", "Dismiss this report?"),
    message: pick("আপনার লেখা কারণ অডিট লগে থাকবে।", "Your reason is kept in the audit log."), confirm: pick("নিশ্চিত করুন", "Confirm"), reason: "required",
    run: ({ reason }) => communityApi(`reports/${r.id}/resolve`, "POST", { status, reason }), done: pick("সংরক্ষণ হয়েছে।", "Saved."),
  });
  return (
    <>
      <LoadState state={reports} isEmpty={(d) => !d.total} empty={pick("কোনো বার্তা নিয়ে অভিযোগ নেই।", "No reported messages.")}>
        {(d) => (
          <>
            <AdminTable
              caption={pick("অভিযোগ করা বার্তা", "Reported messages")} headers={[pick("কারণ", "Reason"), pick("কে, কখন", "By, when"), pick("অবস্থা", "Status"), ""]}
              rows={d.rows.map((r) => [
                r.reasonCode, <div key="w"><p>{r.reporterName}</p><p className="text-xs text-[var(--pd-admin-muted)]">{when(r.createdAt)}</p></div>, <Status key="s" value={r.status} />,
                <div key="a" className="flex flex-wrap gap-2"><AdminActionButton type="button" variant="secondary" onClick={() => read(r)}>{pick("বার্তা খুলুন", "Open message")}</AdminActionButton>{r.status === "OPEN" ? <><AdminActionButton type="button" onClick={() => resolve(r, "ACTIONED")}>{pick("ব্যবস্থা নেওয়া হয়েছে", "Actioned")}</AdminActionButton><AdminActionButton type="button" variant="secondary" onClick={() => resolve(r, "DISMISSED")}>{pick("বাতিল", "Dismiss")}</AdminActionButton></> : null}</div>,
              ])}
            />
            <AdminPagination page={page} pageSize={d.pageSize} total={d.total} loading={reports.loading} onPage={setPage} onPageSize={() => undefined} pageSizes={[d.pageSize]} />
          </>
        )}
      </LoadState>
      {opened ? (
        <Overlay><AdminDrawer title={pick("অভিযোগ করা বার্তা", "Reported message")} description={opened.reasonCode} onClose={() => setOpened(null)}>
          {opened.messages.map((m) => (
            <div key={m.id} className={`rounded-lg p-3 text-sm ${m.reported ? "bg-red-100 dark:bg-red-950/50" : "bg-[var(--pd-admin-app-bg)]"}`}><p className="mb-1 text-xs text-[var(--pd-admin-muted)]">{m.senderName} · {when(m.createdAt)}</p><p className="whitespace-pre-wrap break-words">{m.bodyText}</p></div>
          ))}
        </AdminDrawer></Overlay>
      ) : null}
      {decision ? <DecisionDialog decision={decision} onClose={() => setDecision(null)} onDone={() => void reports.reload()} /> : null}
    </>
  );
}

function Retention() {
  const [page, setPage] = useState(1);
  const [decision, setDecision] = useState<Decision | null>(null);
  const purges = useCommunity<Page<Purge>>(listPath("purge-requests", page, {}));
  const { pick, n, when } = useFormat();
  const decide = (p: Purge, approve: boolean) => setDecision({
    title: approve ? pick("বার্তাগুলো চিরতরে মুছবেন?", "Delete these messages for good?") : pick("মোছার আবেদন ফিরিয়ে দেবেন?", "Reject this deletion request?"),
    message: approve ? <>{pick("প্রায়", "About")} <strong>{n(p.messageCount)}</strong> {pick("টি বার্তা মুছবে। সবগুলোর বয়স ২ বছরের বেশি। খোলা অভিযোগের বার্তা থেকে যাবে। এটি আর ফেরানো যাবে না।", "messages, all older than 2 years, will be deleted. Messages under an open report stay. This cannot be undone.")}</> : pick("কিছুই মোছা হবে না।", "Nothing will be deleted."),
    confirm: approve ? pick("চিরতরে মুছুন", "Delete for good") : pick("ফিরিয়ে দিন", "Reject"), danger: approve, reason: approve ? "required" : "optional",
    run: ({ reason }) => communityApi(`purge-requests/${p.id}/${approve ? "approve" : "reject"}`, "POST", { reason }), done: pick("সিদ্ধান্ত সংরক্ষণ হয়েছে।", "Decision saved."),
  });
  const checkNow = async () => {
    try {
      const { created } = await communityApi<{ created: boolean }>("purge-requests", "POST", {});
      if (created) await purges.reload();
      else adminToast.info(pick("২ বছর পার হওয়া কোনো বার্তা নেই।", "No message is older than 2 years."));
    } catch (cause) {
      adminToast.error(cause instanceof Error ? cause.message : String(cause));
    }
  };
  return (
    <>
      <div className="mb-3 flex justify-end"><AdminActionButton type="button" variant="secondary" onClick={() => void checkNow()}>{pick("এখন খুঁজে দেখুন", "Check now")}</AdminActionButton></div>
      <LoadState state={purges} isEmpty={(d) => !d.total} empty={pick("মোছার কোনো আবেদন নেই।", "No deletion requests.")}>
        {(d) => (
          <>
            <AdminTable
              caption={pick("মোছার আবেদন", "Deletion requests")} headers={[pick("আবেদন", "Requested"), pick("বার্তা", "Messages"), pick("অবস্থা", "Status"), ""]}
              rows={d.rows.map((p) => [
                when(p.createdAt), n(p.messageCount), <Status key="s" value={p.status} />,
                p.status === "REQUESTED" ? <div key="a" className="flex gap-2"><AdminActionButton type="button" variant="danger" onClick={() => decide(p, true)}>{pick("অনুমোদন", "Approve")}</AdminActionButton><AdminActionButton type="button" variant="secondary" onClick={() => decide(p, false)}>{pick("ফিরিয়ে দিন", "Reject")}</AdminActionButton></div> : null,
              ])}
            />
            <AdminPagination page={page} pageSize={d.pageSize} total={d.total} loading={purges.loading} onPage={setPage} onPageSize={() => undefined} pageSizes={[d.pageSize]} />
          </>
        )}
      </LoadState>
      {decision ? <DecisionDialog decision={decision} onClose={() => setDecision(null)} onDone={() => void purges.reload()} /> : null}
    </>
  );
}

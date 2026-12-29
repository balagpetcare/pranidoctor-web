"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminDrawer } from "@/components/admin-ui/AdminDrawer";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { communityApi, listPath, useCommunity, type Course, type Order, type Page } from "./client";
import { VideoPreview } from "./posts-moderation";
import { Choice, DecisionDialog, LoadState, Overlay, Status, useFormat, type Decision } from "./ui";

export default function CoursesAdmin({ view }: Readonly<{ view: "queue" | "courses" | "orders" }>) {
  const { pick } = useFormat();
  const heading = {
    queue: [pick("পর্যালোচনা দরকার", "Courses to review"), pick("কোর্স বিক্রির আগে ভিডিও দেখে অনুমোদন দিন। নিজের কোর্স নিজে অনুমোদন করা যায় না।", "Watch and approve before a course goes on sale. Nobody can approve their own.")],
    courses: [pick("সব কোর্স", "All courses"), pick("প্রকাশিত, পর্যালোচনায় ও বন্ধ করা সব কোর্স, বিক্রি ও আয়সহ।", "Published, in-review and archived courses, with sales and income.")],
    orders: [pick("অর্ডার ও ফেরত", "Orders and refunds"), pick("প্রতিটি কেনা, ডাক্তার ও প্ল্যাটফর্মের ভাগ এবং ফেরতের হিসাব।", "Every purchase, the doctor and platform shares, and refunds.")],
  }[view];
  return (
    <>
      <AdminPageHeader title={heading[0]} description={heading[1]} />
      {view === "orders" ? <Orders /> : <Courses key={view} queue={view === "queue"} />}
    </>
  );
}

function Courses({ queue }: Readonly<{ queue: boolean }>) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState<Course | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const state = useCommunity<Page<Course>>(listPath("courses", page, { queue, status: queue ? "" : status }));
  const { pick, n, money, when, label } = useFormat();
  const review = (c: Course, kind: "APPROVE" | "REJECT" | "UNPUBLISH") => {
    const text = {
      APPROVE: [pick("কোর্সটি অনুমোদন করবেন?", "Approve this course?"), pick("অনুমোদনের সঙ্গে সঙ্গে সবাই কিনতে পারবে।", "It goes on sale immediately."), pick("অনুমোদন দিন", "Approve")],
      REJECT: [pick("সংশোধনের জন্য ফেরত পাঠাবেন?", "Send back for changes?"), pick("কী ঠিক করতে হবে লিখুন, ডাক্তার এটি দেখবেন।", "Say what to fix; the doctor will read it."), pick("ফেরত পাঠান", "Send back")],
      UNPUBLISH: [pick("কোর্সটি বন্ধ করবেন?", "Take this course off sale?"), pick("নতুন কেউ কিনতে পারবে না। যাঁরা কিনেছেন তাঁরা দেখতে পারবেন।", "No new buyers. People who paid keep access."), pick("বন্ধ করুন", "Take off sale")],
    }[kind] as [string, string, string];
    setDecision({
      title: text[0], message: <><strong>{c.title}</strong><br />{text[1]}</>, confirm: text[2], danger: kind !== "APPROVE", reason: kind === "APPROVE" ? "optional" : "required",
      run: ({ reason }) => communityApi(`courses/${c.id}/review`, "POST", { decision: kind, reason }), done: pick("সিদ্ধান্ত সংরক্ষণ হয়েছে।", "Decision saved."),
    });
    setOpen(null);
  };
  const waiting = (c: Course) => c.status === "REVIEW" || (c.status === "PUBLISHED" && c.pendingLessons > 0);
  return (
    <div className="space-y-4">
      {queue ? null : <Choice label={pick("অবস্থা", "Status")} value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[["", pick("সব (খসড়া ছাড়া)", "All except drafts")], ...["REVIEW", "PUBLISHED", "ARCHIVED"].map((s) => [s, label(s)] as const)]} />}
      <LoadState state={state} isEmpty={(d) => !d.total} empty={queue ? pick("পর্যালোচনার অপেক্ষায় কোনো কোর্স নেই।", "Nothing is waiting for review.") : pick("কোনো কোর্স নেই।", "No courses.")}>
        {(d) => (
          <>
            <AdminTable
              caption={pick("কোর্স", "Courses")} headers={[pick("কোর্স", "Course"), pick("দাম", "Price"), pick("পাঠ", "Lessons"), pick("বিক্রি ও আয়", "Sales and income"), pick("অবস্থা", "Status"), ""]}
              rows={d.rows.map((c) => [
                <div key="t" className="max-w-xs"><p className="font-medium">{c.title}</p><p className="text-xs text-[var(--pd-admin-muted)]">{c.doctorName} · {when(c.updatedAt)}</p></div>,
                c.priceBdt ? money(c.priceBdt) : pick("ফ্রি", "Free"),
                <div key="l">{n(c.lessons.length)}{c.pendingLessons && c.status === "PUBLISHED" ? <p className="text-xs text-amber-700 dark:text-amber-300">{n(c.pendingLessons)} {pick("টি নতুন", "new")}</p> : null}</div>,
                <div key="m" className="text-xs"><p>{n(c.sales)} {pick("বিক্রি", "sales")}</p><p className="text-[var(--pd-admin-muted)]">{pick("ডাক্তার", "Doctor")} {money(c.doctorShareBdt)} · {pick("প্ল্যাটফর্ম", "Platform")} {money(c.platformShareBdt)}</p></div>,
                <Status key="s" value={c.status} />,
                <AdminActionButton key="a" type="button" variant={waiting(c) ? "primary" : "secondary"} onClick={() => setOpen(c)}>{waiting(c) ? pick("পর্যালোচনা", "Review") : pick("দেখুন", "View")}</AdminActionButton>,
              ])}
            />
            <AdminPagination page={page} pageSize={d.pageSize} total={d.total} loading={state.loading} onPage={setPage} onPageSize={() => undefined} pageSizes={[d.pageSize]} />
          </>
        )}
      </LoadState>
      {open ? (
        <Overlay><AdminDrawer
          title={open.title} description={`${open.doctorName} · ${open.priceBdt ? money(open.priceBdt) : pick("ফ্রি", "Free")}`} size="lg" onClose={() => setOpen(null)}
          footer={
            waiting(open) ? <><AdminActionButton type="button" variant="danger" onClick={() => review(open, "REJECT")}>{pick("ফেরত পাঠান", "Send back")}</AdminActionButton><AdminActionButton type="button" onClick={() => review(open, "APPROVE")}>{pick("অনুমোদন দিন", "Approve")}</AdminActionButton></>
              : open.status === "PUBLISHED" ? <AdminActionButton type="button" variant="danger" onClick={() => review(open, "UNPUBLISH")}>{pick("বিক্রি বন্ধ করুন", "Take off sale")}</AdminActionButton> : null
          }
        >
          <p className="whitespace-pre-wrap text-sm">{open.description}</p>
          {open.reviewNote ? <p className="rounded-lg bg-[var(--pd-admin-app-bg)] p-3 text-sm">{pick("আগের মন্তব্য", "Earlier note")}: {open.reviewNote}</p> : null}
          <ol className="space-y-3">
            {open.lessons.map((l, i) => (
              <li key={l.id} className="space-y-2 rounded-lg border border-[var(--pd-admin-border)] p-3">
                <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{n(i + 1)}. {l.title}</span><AdminBadge variant={l.isFree ? "success" : "neutral"}>{l.isFree ? pick("ফ্রি", "Free") : pick("পেইড", "Paid")}</AdminBadge><Status value={l.reviewStatus} /></div>
                {l.video ? <VideoPreview assetId={l.video.mediaAssetId} status={l.video.status} /> : <p className="text-sm text-red-700 dark:text-red-300">{pick("ভিডিও নেই", "No video")}</p>}
              </li>
            ))}
          </ol>
        </AdminDrawer></Overlay>
      ) : null}
      {decision ? <DecisionDialog decision={decision} onClose={() => setDecision(null)} onDone={() => void state.reload()} /> : null}
    </div>
  );
}

function Orders() {
  const [page, setPage] = useState(1);
  const [view, setView] = useState("attention");
  const [decision, setDecision] = useState<Decision | null>(null);
  const state = useCommunity<Page<Order>>(listPath("orders", page, view === "attention" ? { attention: true } : { status: view }));
  const { pick, money, when, label } = useFormat();
  const refund = (o: Order) => setDecision({
    title: pick("টাকা ফেরত দেবেন?", "Refund this order?"),
    message: <>{o.buyerName} · <strong>{money(o.amountBdt)}</strong><br />{o.refundReason === "DUPLICATE_PAYMENT" ? pick("এটি দ্বিতীয়বারের পেমেন্ট। ক্রেতার কোর্স খোলা থাকবে।", "This is a second payment. The buyer keeps the course.") : pick("ক্রেতা আর কোর্সটি দেখতে পারবেন না।", "The buyer loses access to the course.")}</>,
    confirm: pick("ফেরত দিন", "Refund"), danger: true, reason: "required", reference: true,
    run: ({ reason, reference }) => communityApi(`orders/${o.id}/refund`, "POST", { reason, manualRef: reference }), done: pick("ফেরত সংরক্ষণ হয়েছে।", "Refund recorded."),
  });
  const refundable = (o: Order) => o.status === "PAID" || (o.status === "FAILED" && o.refundReason === "AMOUNT_MISMATCH");
  return (
    <div className="space-y-4">
      <Choice label={pick("কোন অর্ডার", "Which orders")} value={view} onChange={(v) => { setView(v); setPage(1); }} options={[["attention", pick("ফেরত দেওয়া দরকার হতে পারে", "May need a refund")], ["", pick("সব", "All")], ...["PAID", "PENDING", "FAILED", "REFUNDED"].map((s) => [s, label(s)] as const)]} />
      <LoadState state={state} isEmpty={(d) => !d.total} empty={view === "attention" ? pick("দুইবার পরিশোধ বা পরিমাণের অমিল নেই।", "No double payments or amount mismatches.") : pick("কোনো অর্ডার নেই।", "No orders.")}>
        {(d) => (
          <>
            <AdminTable
              caption={pick("অর্ডার", "Orders")} headers={[pick("ক্রেতা ও কোর্স", "Buyer and course"), pick("পরিশোধ", "Paid"), pick("ভাগ", "Split"), pick("গেটওয়ে নম্বর", "Gateway reference"), pick("অবস্থা", "Status"), ""]}
              rows={d.rows.map((o) => [
                <div key="b" className="max-w-xs"><p className="font-medium">{o.buyerName}</p><p className="text-xs text-[var(--pd-admin-muted)]">{o.courseTitle} · {when(o.paidAt ?? o.createdAt)}</p></div>,
                money(o.amountBdt),
                <span key="s" className="whitespace-nowrap text-xs">{pick("ডাক্তার", "Doctor")} {money(o.doctorShareBdt)} · {pick("প্ল্যাটফর্ম", "Platform")} {money(o.platformShareBdt)}</span>,
                <code key="g" className="break-all text-xs">{o.gatewayRef ?? "—"}</code>,
                <div key="x" className="space-y-1"><Status value={o.status} />{o.refundReason ? <p className="max-w-48 text-xs text-[var(--pd-admin-muted)]">{label(o.refundReason)}</p> : null}{o.refundRef ? <p className="text-xs">{o.refundRef}</p> : null}</div>,
                refundable(o) ? <AdminActionButton key="r" type="button" variant="danger" onClick={() => refund(o)}>{pick("ফেরত দিন", "Refund")}</AdminActionButton> : null,
              ])}
            />
            <AdminPagination page={page} pageSize={d.pageSize} total={d.total} loading={state.loading} onPage={setPage} onPageSize={() => undefined} pageSizes={[d.pageSize]} />
          </>
        )}
      </LoadState>
      {decision ? <DecisionDialog decision={decision} onClose={() => setDecision(null)} onDone={() => void state.reload()} /> : null}
    </div>
  );
}

"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminDrawer } from "@/components/admin-ui/AdminDrawer";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { communityApi, listPath, useCommunity, type Page, type Post, type Report } from "./client";
import { Choice, DecisionDialog, inputClass, LoadState, Overlay, Status, useFormat, type Decision } from "./ui";

export default function PostsModeration({ view }: Readonly<{ view: "reports" | "posts" }>) {
  const { pick } = useFormat();
  return (
    <>
      <AdminPageHeader
        title={view === "reports" ? pick("অভিযোগ", "Reports") : pick("সব পোস্ট", "All posts")}
        description={view === "reports" ? pick("যথেষ্ট অভিযোগ হলে পোস্ট আপনা থেকে লুকায়; চূড়ান্ত সিদ্ধান্ত এখানে।", "Posts hide themselves after enough reports; the final decision is made here.") : pick("যেকোনো পোস্ট খুঁজে দেখুন, সরান বা ফিরিয়ে আনুন। প্রতিটি সিদ্ধান্তের কারণ অডিট লগে থাকে।", "Find any post, remove it or restore it. Every decision and its reason is kept in the audit log.")}
      />
      {view === "reports" ? <Reports /> : <Posts />}
    </>
  );
}

function Reports() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("OPEN");
  const [targetType, setTargetType] = useState("");
  const [decision, setDecision] = useState<Decision | null>(null);
  const state = useCommunity<Page<Report>>(listPath("reports", page, { status, targetType }));
  const { pick, when, label } = useFormat();
  const filter = (set: (v: string) => void) => (v: string) => { set(v); setPage(1); };
  const close = (r: Report) => setDecision({
    title: pick("অভিযোগ বাতিল করবেন?", "Dismiss this report?"), message: pick("লেখাটি যেমন আছে তেমনই থাকবে।", "The content stays as it is."), confirm: pick("বাতিল করুন", "Dismiss"), reason: "required",
    run: ({ reason }) => communityApi(`reports/${r.id}/resolve`, "POST", { status: "DISMISSED", reason }), done: pick("অভিযোগ বাতিল হয়েছে।", "Report dismissed."),
  });
  const act = (r: Report) => setDecision({
    title: r.targetType === "POST" ? pick("পোস্টটি সরাবেন?", "Remove this post?") : r.targetType === "COMMENT" ? pick("মন্তব্যটি সরাবেন?", "Remove this comment?") : pick("ব্যবস্থা নেওয়া হয়েছে বলে রাখবেন?", "Mark as actioned?"),
    message: r.targetType === "POST" || r.targetType === "COMMENT" ? pick("কেউ আর এটি দেখতে পাবে না।", "Nobody will be able to see it.") : pick("প্রোফাইল বা কোর্সের ব্যবস্থা তার নিজের পাতা থেকে নিন, এখানে শুধু লিখে রাখা হবে।", "Act on the profile or course from its own page; this only records the outcome."),
    confirm: pick("নিশ্চিত করুন", "Confirm"), danger: true, reason: "required",
    run: ({ reason }) => (r.targetType === "POST" && r.targetStatus !== "REMOVED" ? communityApi(`posts/${r.targetId}/moderate`, "POST", { status: "REMOVED", reason }) : communityApi(`reports/${r.id}/resolve`, "POST", { status: "ACTIONED", reason })),
    done: pick("ব্যবস্থা নেওয়া হয়েছে।", "Done."),
  });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Choice label={pick("অবস্থা", "Status")} value={status} onChange={filter(setStatus)} options={[["OPEN", label("OPEN")], ["ACTIONED", label("ACTIONED")], ["DISMISSED", label("DISMISSED")], ["", pick("সব", "All")]]} />
        <Choice label={pick("কী নিয়ে", "About")} value={targetType} onChange={filter(setTargetType)} options={[["", pick("সব", "All")], ...["POST", "COMMENT", "PROFILE", "COURSE"].map((t) => [t, label(t)] as const)]} />
      </div>
      <LoadState state={state} isEmpty={(d) => !d.total} empty={status === "OPEN" ? pick("নতুন কোনো অভিযোগ নেই।", "No open reports.") : pick("এই ফিল্টারে কিছু নেই।", "Nothing matches these filters.")}>
        {(d) => (
          <>
            <AdminTable
              caption={pick("অভিযোগ", "Reports")} headers={[pick("কী নিয়ে", "About"), pick("লেখা", "Content"), pick("কারণ", "Reason"), pick("কে, কখন", "By, when"), pick("অবস্থা", "Status"), ""]}
              rows={d.rows.map((r) => [
                <Status key="t" value={r.targetType} />,
                <div key="p" className="max-w-md"><p className="line-clamp-3 whitespace-pre-wrap break-words">{r.preview || "—"}</p><p className="mt-1 text-xs text-[var(--pd-admin-muted)]">{r.ownerName ?? "—"}</p></div>,
                r.reasonCode,
                <div key="w"><p>{r.reporterName}</p><p className="text-xs text-[var(--pd-admin-muted)]">{when(r.createdAt)}</p></div>,
                <div key="s" className="space-y-1"><Status value={r.status} />{r.note ? <p className="max-w-48 text-xs text-[var(--pd-admin-muted)]">{r.note}</p> : null}</div>,
                r.status === "OPEN" ? <div key="a" className="flex gap-2"><AdminActionButton type="button" variant="danger" onClick={() => act(r)}>{pick("ব্যবস্থা নিন", "Act")}</AdminActionButton><AdminActionButton type="button" variant="secondary" onClick={() => close(r)}>{pick("বাতিল", "Dismiss")}</AdminActionButton></div> : null,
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

function Posts() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [kind, setKind] = useState("");
  const [reported, setReported] = useState(false);
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Post | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const state = useCommunity<Page<Post>>(listPath("posts", page, { status, kind, reported, q }));
  const { pick, n, when, label } = useFormat();
  const filter = (set: (v: string) => void) => (v: string) => { set(v); setPage(1); };
  const decide = (p: Post) => {
    const restore = p.status === "REMOVED";
    setDecision({
      title: restore ? pick("পোস্টটি ফিরিয়ে আনবেন?", "Restore this post?") : pick("পোস্টটি সরাবেন?", "Remove this post?"),
      message: restore ? pick("আবার সবাই দেখতে পাবে, আর খোলা অভিযোগ বাতিল হবে।", "Everyone sees it again and open reports are dismissed.") : pick("কেউ আর দেখতে পাবে না, আর লেখককে জানানো হবে।", "Nobody can see it, and the author is told."),
      confirm: restore ? pick("ফিরিয়ে আনুন", "Restore") : pick("সরিয়ে দিন", "Remove"), danger: !restore, reason: "required",
      run: ({ reason }) => communityApi(`posts/${p.id}/moderate`, "POST", { status: restore ? "PUBLISHED" : "REMOVED", reason }),
      done: restore ? pick("পোস্ট ফিরেছে।", "Post restored.") : pick("পোস্ট সরানো হয়েছে।", "Post removed."),
    });
  };
  const canDecide = (p: Post) => p.status === "PUBLISHED" || p.status === "SCHEDULED" || (p.status === "REMOVED" && p.removedReason !== "AUTHOR");
  return (
    <div className="space-y-4">
      <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); setQ(typed.trim()); setPage(1); }}>
        <Choice label={pick("অবস্থা", "Status")} value={status} onChange={filter(setStatus)} options={[["", pick("সব (খসড়া ছাড়া)", "All except drafts")], ...["PUBLISHED", "SCHEDULED", "REMOVED"].map((s) => [s, label(s)] as const)]} />
        <Choice label={pick("ধরন", "Kind")} value={kind} onChange={filter(setKind)} options={[["", pick("সব", "All")], ...["TEXT", "IMAGE", "VIDEO"].map((k) => [k, label(k)] as const)]} />
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={reported} onChange={(e) => { setReported(e.target.checked); setPage(1); }} />{pick("শুধু অভিযোগ আছে এমন", "Reported only")}</label>
        <input className={inputClass} type="search" value={typed} aria-label={pick("পোস্টে খুঁজুন", "Search posts")} placeholder={pick("পোস্টের লেখা", "Post text")} onChange={(e) => setTyped(e.target.value)} />
        <AdminActionButton type="submit" variant="secondary">{pick("খুঁজুন", "Search")}</AdminActionButton>
      </form>
      <LoadState state={state} isEmpty={(d) => !d.total} empty={pick("এই ফিল্টারে কোনো পোস্ট নেই।", "No posts match these filters.")}>
        {(d) => (
          <>
            <AdminTable
              caption={pick("পোস্ট", "Posts")} headers={[pick("লেখক", "Author"), pick("পোস্ট", "Post"), pick("সাড়া", "Response"), pick("অভিযোগ", "Reports"), pick("অবস্থা", "Status"), ""]}
              rows={d.rows.map((p) => [
                <div key="a"><p className="font-medium">{p.authorName}</p><p className="text-xs text-[var(--pd-admin-muted)]">{when(p.publishedAt ?? p.createdAt)}</p></div>,
                <div key="b" className="max-w-md"><p className="line-clamp-2 break-words">{p.bodyText || "—"}</p><p className="mt-1 text-xs text-[var(--pd-admin-muted)]">{label(p.kind)}{p.audience === "FOLLOWERS" ? ` · ${pick("শুধু অনুসারী", "Followers only")}` : ""}</p></div>,
                <span key="c" className="whitespace-nowrap text-xs">{pick("লাইক", "Likes")} {n(p.likeCount)} · {pick("মন্তব্য", "Comments")} {n(p.commentCount)}</span>,
                n(p.openReports),
                <div key="s" className="space-y-1"><Status value={p.status} />{p.removedReason ? <p className="text-xs text-[var(--pd-admin-muted)]">{label(p.removedReason)}</p> : null}</div>,
                <div key="d" className="flex gap-2"><AdminActionButton type="button" variant="secondary" onClick={() => setOpen(p)}>{pick("দেখুন", "View")}</AdminActionButton>{canDecide(p) ? <AdminActionButton type="button" variant={p.status === "REMOVED" ? "success" : "danger"} onClick={() => decide(p)}>{p.status === "REMOVED" ? pick("ফেরান", "Restore") : pick("সরান", "Remove")}</AdminActionButton> : null}</div>,
              ])}
            />
            <AdminPagination page={page} pageSize={d.pageSize} total={d.total} loading={state.loading} onPage={setPage} onPageSize={() => undefined} pageSizes={[d.pageSize]} />
          </>
        )}
      </LoadState>
      {open ? (
        <Overlay><AdminDrawer title={open.authorName} description={when(open.publishedAt ?? open.createdAt)} onClose={() => setOpen(null)}>
          <p className="whitespace-pre-wrap break-words">{open.bodyText}</p>
          {open.media.map((m) => m.kind === "IMAGE" && m.url
            // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived link
            ? <img key={m.mediaAssetId} src={m.url} alt={pick("পোস্টের ছবি", "Post photo")} className="w-full rounded-lg" />
            : <VideoPreview key={m.mediaAssetId} assetId={m.mediaAssetId} status={m.status} />)}
        </AdminDrawer></Overlay>
      ) : null}
      {decision ? <DecisionDialog decision={decision} onClose={() => setDecision(null)} onDone={() => void state.reload()} /> : null}
    </div>
  );
}

export function VideoPreview({ assetId, status }: Readonly<{ assetId: string; status: string }>) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const { pick } = useFormat();
  if (status !== "READY") return <Status value={status} />;
  if (url) return <video src={url} controls autoPlay className="w-full rounded-lg bg-black" />;
  return (
    <div className="space-y-1">
      <AdminActionButton type="button" variant="secondary" onClick={() => communityApi<{ url: string }>(`media/${assetId}/preview`).then((r) => setUrl(r.url), (c: unknown) => setError(c instanceof Error ? c.message : String(c)))}>{pick("ভিডিও দেখুন", "Watch video")}</AdminActionButton>
      {error ? <p role="alert" className="text-xs text-red-700 dark:text-red-300">{error}</p> : null}
    </div>
  );
}

"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminDrawer } from "@/components/admin-ui/AdminDrawer";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminToast } from "@/lib/admin/toast";

import { communityApi, listPath, useCommunity, type Member, type MemberDetail, type Page } from "./client";
import { Choice, DecisionDialog, inputClass, LoadState, Overlay, useFormat, type Decision } from "./ui";

const KINDS: readonly (readonly [string, string, string])[] = [
  ["COMMENT", "মন্তব্য করা বন্ধ", "No commenting"],
  ["POST", "পোস্ট করা বন্ধ", "No posting"],
  ["MESSAGE", "বার্তা পাঠানো বন্ধ", "No messaging"],
  ["ALL", "পোস্ট, মন্তব্য ও বার্তা সব বন্ধ", "No posting, commenting or messaging"],
];
const DURATIONS: readonly (readonly [string, string, string])[] = [
  ["1", "১ দিন", "1 day"], ["3", "৩ দিন", "3 days"], ["7", "৭ দিন", "7 days"], ["30", "৩০ দিন", "30 days"], ["90", "৯০ দিন", "90 days"], ["365", "১ বছর", "1 year"], ["forever", "যতদিন না আমি খুলি", "Until I lift it"],
];
const ROLES: Record<string, [string, string]> = { CUSTOMER: ["খামারি/সদস্য", "Member"], DOCTOR: ["ডাক্তার", "Doctor"], TECHNICIAN: ["টেকনিশিয়ান", "Technician"], AI_TECHNICIAN: ["টেকনিশিয়ান", "Technician"] };

export default function MembersAdmin() {
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [restricted, setRestricted] = useState("");
  const [target, setTarget] = useState<Member | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const state = useCommunity<Page<Member>>(listPath("members", page, { q, role, restricted }));
  const { pick, n, when, label } = useFormat();
  const kindText = (k: string) => { const f = KINDS.find((x) => x[0] === k); return f ? pick(f[1], f[2]) : k; };
  const lift = (restrictionId: string) => setDecision({
    title: pick("বিধিনিষেধ খুলবেন?", "Lift this restriction?"), message: pick("সদস্য সঙ্গে সঙ্গে আবার আগের মতো করতে পারবেন।", "The member can do it again straight away."),
    confirm: pick("খুলে দিন", "Lift"), reason: "optional", run: ({ reason }) => communityApi(`restrictions/${restrictionId}/lift`, "POST", { reason }), done: pick("বিধিনিষেধ খোলা হয়েছে।", "Restriction lifted."),
  });
  return (
    <>
      <AdminPageHeader title={pick("সদস্য ও বিধিনিষেধ", "Members and restrictions")} description={pick("নাম দিয়ে সদস্য খুঁজুন। কারও পোস্ট, মন্তব্য বা বার্তা সাময়িক বা অনির্দিষ্টকালের জন্য বন্ধ করা যায়। সদস্য শুধু কতদিন বন্ধ তা জানেন, কারণ বা কে সিদ্ধান্ত নিলেন তা নয়।", "Search by name. You can stop someone posting, commenting or messaging for a while, or until you lift it. The member sees how long, never why or who decided.")} />
      <form className="mb-4 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); setQ(input.trim()); setPage(1); }}>
        <label className="flex flex-col gap-1 text-xs font-medium text-[var(--pd-admin-muted)]">{pick("নাম বা অ্যাকাউন্ট আইডি", "Name or account id")}<input className={`${inputClass} w-64`} value={input} maxLength={80} onChange={(e) => setInput(e.target.value)} /></label>
        <Choice label={pick("কে", "Who")} value={role} onChange={(v) => { setRole(v); setPage(1); }} options={[["", pick("সবাই", "Everyone")], ["CUSTOMER", pick("খামারি/সদস্য", "Members")], ["DOCTOR", pick("ডাক্তার", "Doctors")], ["AI_TECHNICIAN", pick("টেকনিশিয়ান", "Technicians")]]} />
        <Choice label={pick("অবস্থা", "State")} value={restricted} onChange={(v) => { setRestricted(v); setPage(1); }} options={[["", pick("সব", "All")], ["true", pick("বিধিনিষেধ চালু আছে", "Currently restricted")]]} />
        <AdminActionButton type="submit" variant="secondary">{pick("খুঁজুন", "Search")}</AdminActionButton>
      </form>
      <LoadState state={state} isEmpty={(d) => !d.total} empty={pick("কোনো সদস্য পাওয়া যায়নি।", "No members found.")}>
        {(d) => (
          <>
            <AdminTable
              caption={pick("সদস্য", "Members")} headers={[pick("সদস্য", "Member"), pick("পোস্ট", "Posts"), pick("বিধিনিষেধ", "Restrictions"), ""]}
              rows={d.rows.map((m) => [
                <div key="m"><p className="font-medium">{m.name}</p><p className="text-xs text-[var(--pd-admin-muted)]">{pick(...(ROLES[m.role] ?? [m.role, m.role]) as [string, string])} · {label(m.status)} · {when(m.joinedAt)}</p></div>,
                <div key="p"><p>{n(m.posts)}</p>{m.removedPosts ? <p className="text-xs text-red-700 dark:text-red-300">{pick("সরানো", "Removed")}: {n(m.removedPosts)}</p> : null}</div>,
                m.restrictions.length ? <div key="r" className="flex flex-wrap gap-1">{m.restrictions.map((r) => <AdminBadge key={r.id} variant="danger">{kindText(r.kind)}{r.expiresAt ? ` · ${when(r.expiresAt)}` : ` · ${pick("অনির্দিষ্ট", "open-ended")}`}</AdminBadge>)}</div> : <span key="r" className="text-[var(--pd-admin-muted)]">—</span>,
                <div key="a" className="flex flex-wrap gap-2"><AdminActionButton type="button" variant="secondary" onClick={() => setDetailId(m.userId)}>{pick("ইতিহাস", "History")}</AdminActionButton><AdminActionButton type="button" variant="danger" onClick={() => setTarget(m)}>{pick("বিধিনিষেধ দিন", "Restrict")}</AdminActionButton></div>,
              ])}
            />
            <AdminPagination page={page} pageSize={d.pageSize} total={d.total} loading={state.loading} onPage={setPage} onPageSize={() => undefined} pageSizes={[d.pageSize]} />
          </>
        )}
      </LoadState>
      {target ? <RestrictDialog member={target} onClose={() => setTarget(null)} onDone={() => void state.reload()} /> : null}
      {detailId ? <History id={detailId} onClose={() => setDetailId(null)} onLift={lift} /> : null}
      {decision ? <DecisionDialog decision={decision} onClose={() => setDecision(null)} onDone={() => { void state.reload(); setDetailId(null); }} /> : null}
    </>
  );
}

function RestrictDialog({ member, onClose, onDone }: Readonly<{ member: Member; onClose: () => void; onDone: () => void }>) {
  const { pick } = useAdminI18n();
  const [kind, setKind] = useState("COMMENT");
  const [duration, setDuration] = useState("7");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await communityApi(`members/${member.userId}/restrict`, "POST", { kind, reason: reason.trim(), ...(duration === "forever" ? { forever: true } : { days: Number(duration) }) });
      adminToast.success(pick("বিধিনিষেধ চালু হয়েছে।", "Restriction is on."));
      onDone();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setBusy(false);
    }
  };
  return (
    <Overlay><AdminModal
      title={`${pick("বিধিনিষেধ দিন", "Restrict")}: ${member.name}`} closeLabel={pick("বন্ধ করুন", "Close")} onClose={onClose}
      footer={<><AdminActionButton type="button" variant="secondary" onClick={onClose} disabled={busy}>{pick("বাতিল", "Cancel")}</AdminActionButton><AdminActionButton type="button" variant="danger" onClick={() => void submit()} disabled={busy || reason.trim().length < 3}>{busy ? pick("অপেক্ষা করুন…", "Please wait…") : pick("বিধিনিষেধ দিন", "Restrict")}</AdminActionButton></>}
    >
      <div className="space-y-4 text-sm">
        <Choice label={pick("কী বন্ধ হবে", "What stops")} value={kind} onChange={setKind} options={KINDS.map(([k, bn, en]) => [k, pick(bn, en)] as const)} />
        <Choice label={pick("কত দিন", "For how long")} value={duration} onChange={setDuration} options={DURATIONS.map(([k, bn, en]) => [k, pick(bn, en)] as const)} />
        <label className="flex flex-col gap-1 font-medium">{pick("কারণ (বাধ্যতামূলক, অডিট লগে থাকবে)", "Reason (required, kept in the audit log)")}<textarea className={`${inputClass} min-h-24`} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} /></label>
        <p className="text-xs text-[var(--pd-admin-muted)]">{pick("সদস্য শুধু জানবেন কতদিন বন্ধ। আপনার লেখা কারণ তিনি দেখবেন না। সদস্য আগের সবকিছু পড়তে পারবেন।", "The member only learns for how long. They never see your reason. They can still read everything.")}</p>
        {error ? <p role="alert" className="font-medium text-red-700 dark:text-red-300">{error}</p> : null}
      </div>
    </AdminModal></Overlay>
  );
}

function History({ id, onClose, onLift }: Readonly<{ id: string; onClose: () => void; onLift: (restrictionId: string) => void }>) {
  const state = useCommunity<MemberDetail>(`members/${id}`);
  const { pick, n, when } = useFormat();
  const kindText = (k: string) => { const f = KINDS.find((x) => x[0] === k); return f ? pick(f[1], f[2]) : k; };
  return (
    <Overlay><AdminDrawer title={state.data?.name ?? pick("সদস্য", "Member")} description={state.data ? `${pick("যোগ দিয়েছেন", "Joined")}: ${when(state.data.joinedAt)}` : undefined} onClose={onClose}>
      <LoadState state={state}>
        {(d) => (
          <div className="space-y-5 text-sm">
            <dl className="grid grid-cols-2 gap-3">
              {([[pick("প্রকাশিত পোস্ট", "Published posts"), d.posts["PUBLISHED"] ?? 0], [pick("সরানো পোস্ট", "Removed posts"), d.posts["REMOVED"] ?? 0], [pick("মন্তব্য", "Comments"), d.comments], [pick("প্রোফাইলে অভিযোগ", "Profile reports"), d.reportsAgainst]] as const).map(([k, v]) => (
                <div key={k} className="rounded-lg bg-[var(--pd-admin-app-bg)] p-3"><dt className="text-xs text-[var(--pd-admin-muted)]">{k}</dt><dd className="text-lg font-semibold tabular-nums">{n(v)}</dd></div>
              ))}
            </dl>
            <h3 className="font-semibold">{pick("বিধিনিষেধের ইতিহাস", "Restriction history")}</h3>
            {d.history.length ? (
              <ul className="space-y-3">
                {d.history.map((h) => (
                  <li key={h.id} className="rounded-lg border border-[var(--pd-admin-border)] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{kindText(h.kind)}</span><AdminBadge variant={h.active ? "danger" : "neutral"}>{h.active ? pick("চালু", "Active") : h.liftedAt ? pick("খোলা হয়েছে", "Lifted") : pick("মেয়াদ শেষ", "Expired")}</AdminBadge></div>
                    <p className="mt-1 text-xs text-[var(--pd-admin-muted)]">{when(h.createdAt)} · {h.by ?? "—"} · {h.expiresAt ? `${pick("শেষ", "until")} ${when(h.expiresAt)}` : pick("অনির্দিষ্টকাল", "open-ended")}</p>
                    <p className="mt-2">{h.reason}</p>
                    {h.liftedAt ? <p className="mt-1 text-xs text-[var(--pd-admin-muted)]">{pick("খুলেছেন", "Lifted by")} {h.liftedBy ?? "—"}, {when(h.liftedAt)}{h.liftReason ? ` — ${h.liftReason}` : ""}</p> : null}
                    {h.active ? <div className="mt-2"><AdminActionButton type="button" variant="secondary" onClick={() => onLift(h.id)}>{pick("খুলে দিন", "Lift")}</AdminActionButton></div> : null}
                  </li>
                ))}
              </ul>
            ) : <p className="text-[var(--pd-admin-muted)]">{pick("কখনো কোনো বিধিনিষেধ ছিল না।", "Never restricted.")}</p>}
          </div>
        )}
      </LoadState>
    </AdminDrawer></Overlay>
  );
}

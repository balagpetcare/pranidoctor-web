"use client";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { adminConfirm, adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminGet, adminPost, fmt } from "@/components/admin/portal/api";
import { cleanApiMessage, showToast } from "@/lib/admin/toast";

import { btnClass, btnPrimary, inputClass, priorityVariant, REQUESTER_TYPE, statusVariant, TICKET_CATEGORY, TICKET_PRIORITY, TICKET_STATUS, type Party } from "./support-shared";

type Msg = { id: string; authorType: string; body: string; createdAt: string; attachments: { id: string; fileName: string; downloadUrl: string }[] };
type Note = { id: string; body: string; createdAt: string; author: string | null };
type Ticket = {
  id: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  requesterType: string;
  requester: Party | null;
  assignee: { id: string; label: string } | null;
  escalatedToRole: string | null;
  escalatedAt: string | null;
  resolution: string | null;
  slaDueAt: string | null;
  firstResponseAt: string | null;
  overdue: boolean;
  createdAt: string;
  messages: Msg[];
  notes: Note[];
};
type Staff = { id: string; role: string; label: string };

export function TicketDetail({ ticketId, viewerRole }: { ticketId: string; viewerRole: string }) {
  const [t, setT] = useState<Ticket | null>(null);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [reply, setReply] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isAdmin = viewerRole === "ADMIN" || viewerRole === "SUPER_ADMIN";

  const load = useCallback(async () => {
    try {
      const [d, s] = await Promise.all([adminGet<Ticket>(`support/tickets/${ticketId}`), adminGet<{ items: Staff[] }>("support/staff")]);
      setT(d);
      setStaff(s.items);
    } catch (e) {
      setError(e instanceof Error ? cleanApiMessage(e.message) : "লোড করা যায়নি");
    }
  }, [ticketId]);
  useEffect(() => {
    void load();
  }, [load]);

  async function act(path: string, body: unknown, okMsg: string): Promise<boolean> {
    setBusy(true);
    try {
      await adminPost(`support/tickets/${ticketId}/${path}`, body);
      showToast(okMsg, "success");
      await load();
      return true;
    } catch (e) {
      showToast(e instanceof Error ? cleanApiMessage(e.message) : "কাজটি করা যায়নি", "error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(status: string) {
    let resolution: string | undefined;
    if (status === "RESOLVED") {
      const r = await adminPrompt({ title: "সমাধানের বিবরণ", message: "কীভাবে সমাধান হলো তা লিখুন।", multiline: true, required: true });
      if (r === null) return;
      resolution = r;
    } else if (status === "CLOSED" && !(await adminConfirm({ message: "টিকেটটি বন্ধ করবেন? ব্যবহারকারী আর উত্তর দিতে পারবেন না।", danger: true }))) return;
    await act("status", { status, ...(resolution ? { resolution } : {}) }, "অবস্থা বদলানো হয়েছে");
  }

  async function escalate() {
    const reason = await adminPrompt({ title: "অ্যাডমিনের কাছে পাঠান", message: "কেন অ্যাডমিনের সিদ্ধান্ত দরকার? (কমপক্ষে ১০ অক্ষর)", multiline: true, required: true });
    if (reason === null) return;
    await act("escalate", { reason }, "অ্যাডমিনের কাছে পাঠানো হয়েছে");
  }

  if (error) return <AdminErrorState message={error} />;
  if (!t) return <p className="text-sm">লোড হচ্ছে…</p>;
  const closed = t.status === "CLOSED";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <AdminFormSection title={t.subject}>
          <div className="flex flex-wrap gap-2">
            <AdminBadge variant={statusVariant(t.status)}>{TICKET_STATUS[t.status] ?? t.status}</AdminBadge>
            <AdminBadge variant={priorityVariant(t.priority)}>{TICKET_PRIORITY[t.priority] ?? t.priority}</AdminBadge>
            <AdminBadge variant="neutral">{TICKET_CATEGORY[t.category] ?? t.category}</AdminBadge>
            {t.overdue ? <AdminBadge variant="danger">SLA পেরিয়েছে</AdminBadge> : null}
            {t.escalatedToRole ? <AdminBadge variant="warning">অ্যাডমিনের কাছে পাঠানো</AdminBadge> : null}
          </div>
          <p className="whitespace-pre-wrap break-words text-sm">{t.description}</p>
          {t.resolution ? <p className="rounded-md bg-[#22c55e]/10 p-3 text-sm"><strong>সমাধান:</strong> {t.resolution}</p> : null}
        </AdminFormSection>

        <AdminFormSection title="কথোপকথন" description="ব্যবহারকারী এই অংশটি অ্যাপে দেখতে পান।">
          <ul className="space-y-3">
            {t.messages.map((m) => (
              <li key={m.id} className={`rounded-md p-3 text-sm ${m.authorType === "SUPPORT" ? "bg-[#1c84ee]/10" : "bg-black/5"}`}>
                <div className="mb-1 flex justify-between gap-2 text-xs text-[var(--pd-admin-muted,#64748b)]"><span>{m.authorType === "SUPPORT" ? "সাপোর্ট" : "ব্যবহারকারী"}</span><span>{fmt(m.createdAt)}</span></div>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                {m.attachments.map((a) => <a key={a.id} className="mt-1 block text-xs text-[#1c6fd1] hover:underline" href={a.downloadUrl} target="_blank" rel="noreferrer">{a.fileName}</a>)}
              </li>
            ))}
            {t.messages.length === 0 ? <li className="text-sm text-[var(--pd-admin-muted,#64748b)]">এখনো কোনো উত্তর নেই।</li> : null}
          </ul>
          {!closed ? (
            <div>
              <textarea className={inputClass} rows={4} maxLength={5000} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="ব্যবহারকারীকে উত্তর লিখুন" />
              <button className={`${btnPrimary} mt-2`} disabled={busy || !reply.trim()} onClick={async () => { if (await act("reply", { body: reply }, "উত্তর পাঠানো হয়েছে")) setReply(""); }}>উত্তর পাঠান</button>
            </div>
          ) : null}
        </AdminFormSection>

        <AdminFormSection title="অভ্যন্তরীণ নোট" description="শুধু স্টাফ দেখতে পান — ব্যবহারকারী কখনো দেখেন না।">
          <ul className="space-y-2">
            {t.notes.map((n) => (
              <li key={n.id} className="rounded-md border border-dashed border-[var(--pd-admin-border)] p-3 text-sm">
                <div className="mb-1 flex justify-between gap-2 text-xs text-[var(--pd-admin-muted,#64748b)]"><span>{n.author ?? "—"}</span><span>{fmt(n.createdAt)}</span></div>
                <p className="whitespace-pre-wrap break-words">{n.body}</p>
              </li>
            ))}
          </ul>
          <textarea className={inputClass} rows={3} maxLength={5000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="নোট লিখুন" />
          <button className={btnClass} disabled={busy || !note.trim()} onClick={async () => { if (await act("note", { body: note }, "নোট যোগ হয়েছে")) setNote(""); }}>নোট যোগ করুন</button>
        </AdminFormSection>
      </div>

      <aside className="space-y-6">
        <AdminFormSection title="বিবরণ">
          <dl className="space-y-2 text-sm">
            <div><dt className="text-xs text-[var(--pd-admin-muted,#64748b)]">অনুরোধকারী</dt><dd>{t.requester ? <>{t.requester.label}<div className="text-xs">{REQUESTER_TYPE[t.requesterType] ?? t.requesterType} · {t.requester.phone}</div><Link className="text-xs text-[#1c6fd1] hover:underline" href={`/admin/support/accounts?q=${encodeURIComponent(t.requester.userId)}`}>অ্যাকাউন্ট দেখুন</Link></> : "—"}</dd></div>
            <div><dt className="text-xs text-[var(--pd-admin-muted,#64748b)]">তৈরি</dt><dd>{fmt(t.createdAt)}</dd></div>
            <div><dt className="text-xs text-[var(--pd-admin-muted,#64748b)]">প্রথম উত্তরের সময়সীমা</dt><dd>{fmt(t.slaDueAt)}</dd></div>
            <div><dt className="text-xs text-[var(--pd-admin-muted,#64748b)]">প্রথম উত্তর দেওয়া হয়েছে</dt><dd>{fmt(t.firstResponseAt)}</dd></div>
            {t.escalatedAt ? <div><dt className="text-xs text-[var(--pd-admin-muted,#64748b)]">অ্যাডমিনে পাঠানো</dt><dd>{fmt(t.escalatedAt)}</dd></div> : null}
          </dl>
        </AdminFormSection>
        <AdminFormSection title="কাজ">
          <label className="block text-xs">
            দায়িত্বপ্রাপ্ত
            <select className={inputClass} value={t.assignee?.id ?? ""} disabled={busy || closed} onChange={(e) => void act("assign", { assigneeId: e.target.value || null }, "দায়িত্ব বদলানো হয়েছে")}>
              <option value="">কেউ নয়</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
          <label className="block text-xs">
            অবস্থা
            <select className={inputClass} value={t.status} disabled={busy} onChange={(e) => void changeStatus(e.target.value)}>
              {Object.entries(TICKET_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          {!isAdmin && t.escalatedToRole ? <p className="text-xs text-[var(--pd-admin-muted,#64748b)]">অ্যাডমিনের কাছে পাঠানো টিকেট শুধু অ্যাডমিন সমাধান বা বন্ধ করতে পারেন।</p> : null}
          {!t.escalatedToRole && !closed ? <button className={btnClass} disabled={busy} onClick={() => void escalate()}>অ্যাডমিনের কাছে পাঠান</button> : null}
        </AdminFormSection>
      </aside>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { adminConfirm, adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminGet, adminPost, fmt } from "@/components/admin/portal/api";
import { cleanApiMessage, showToast } from "@/lib/admin/toast";

import { ACCOUNT_STATUS, btnClass, btnPrimary, canSuspendRole, inputClass, ROLE_LABEL, type Party } from "./support-shared";

type Account = Party & { lockedUntil: string | null };
type View = {
  expiresAt: string;
  account: Party & { createdAt: string; lockedUntil: string | null; lockReason: string | null };
  menus: string[];
  activeSessions: { channel: string; lastSeenAt: string }[];
  openTickets: number;
  recentTickets: { id: string; subject: string; status: string; createdAt: string }[];
};

const STAFF = ["SUPPORT", "ADMIN", "SUPER_ADMIN"];

export function AccountsSupport({ viewerRole, initialQuery }: { viewerRole: string; initialQuery: string }) {
  const [q, setQ] = useState(initialQuery);
  const [rows, setRows] = useState<Account[] | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const fail = (e: unknown) => showToast(e instanceof Error ? cleanApiMessage(e.message) : "কাজটি করা যায়নি", "error");

  async function search(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    try {
      setRows(await adminGet<Account[]>(`support/accounts?q=${encodeURIComponent(q.trim())}`));
      setView(null);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (initialQuery.trim().length >= 3) void search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function withReason(title: string, message: string): Promise<string | null> {
    return adminPrompt({ title, message: `${message} (কমপক্ষে ১০ অক্ষর; অডিট লগে রাখা হবে)`, multiline: true, required: true });
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  const openView = (a: Account) => run(async () => {
    const reason = await withReason("অ্যাকাউন্ট দেখুন", "কেন এই অ্যাকাউন্টের তথ্য দেখছেন?");
    if (reason === null) return;
    setView(await adminPost<View>(`support/accounts/${a.userId}/view`, { reason }));
  });
  const reveal = (a: Account) => run(async () => {
    const reason = await withReason("সম্পূর্ণ ফোন নম্বর", "কেন কল করা দরকার?");
    if (reason === null) return;
    const r = await adminPost<{ phone: string | null }>(`support/accounts/${a.userId}/phone`, { reason });
    setPhones((p) => ({ ...p, [a.userId]: r.phone ?? "—" }));
  });
  const lock = (a: Account) => run(async () => {
    const hours = await adminPrompt({ title: "সাময়িক লক", message: "কত ঘণ্টার জন্য লক করবেন? (১–৭২)", defaultValue: "24", inputMode: "numeric", required: true });
    if (hours === null) return;
    const reason = await withReason("সাময়িক লক", "লকের কারণ লিখুন।");
    if (reason === null) return;
    await adminPost(`support/accounts/${a.userId}/lock`, { reason, hours: Number(hours) });
    showToast("অ্যাকাউন্ট সাময়িক লক করা হয়েছে; সব সেশন বাতিল।", "success");
    await search();
  });
  const unlock = (a: Account) => run(async () => {
    const reason = await withReason("লক খুলুন", "কেন লক খুলছেন?");
    if (reason === null) return;
    await adminPost(`support/accounts/${a.userId}/unlock`, { reason });
    showToast("লক খোলা হয়েছে।", "success");
    await search();
  });
  const suspend = (a: Account) => run(async () => {
    if (!(await adminConfirm({ title: "স্থায়ী স্থগিত", message: `${a.label} — অ্যাকাউন্টটি স্থায়ীভাবে স্থগিত করবেন? শুধু অ্যাডমিন এটি আবার চালু করতে পারেন।`, danger: true, confirmLabel: "স্থগিত করুন" }))) return;
    const reason = await withReason("স্থায়ী স্থগিত", "স্থগিতের কারণ লিখুন।");
    if (reason === null) return;
    await adminPost(`support/accounts/${a.userId}/suspend`, { reason });
    showToast("অ্যাকাউন্ট স্থগিত করা হয়েছে।", "success");
    await search();
  });

  return (
    <div className="space-y-6">
      <AdminFormSection title="অ্যাকাউন্ট খুঁজুন" description="নাম, ইমেইল, ফোন বা ব্যবহারকারী আইডি (কমপক্ষে ৩ অক্ষর)। ফলাফলে নাম, ইমেইল ও ফোন আংশিক ঢাকা থাকে।">
        <form onSubmit={search} className="flex flex-wrap gap-2">
          <input className={`${inputClass} !mt-0 max-w-md flex-1`} value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} />
          <button className={btnPrimary} disabled={busy || q.trim().length < 3}>খুঁজুন</button>
        </form>
      </AdminFormSection>

      {rows ? (
        <AdminFormSection title={`ফলাফল (${rows.length})`}>
          {rows.length === 0 ? <p className="text-sm">কিছু পাওয়া যায়নি।</p> : null}
          <ul className="divide-y divide-[var(--pd-admin-border)]">
            {rows.map((a) => {
              const staff = STAFF.includes(a.role);
              return (
                <li key={a.userId} className="space-y-2 py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium break-words">{a.label}</span>
                    <AdminBadge variant="neutral">{ROLE_LABEL[a.role] ?? a.role}</AdminBadge>
                    <AdminBadge variant={a.status === "ACTIVE" ? "success" : "danger"}>{ACCOUNT_STATUS[a.status] ?? a.status}</AdminBadge>
                    {a.lockedUntil ? <AdminBadge variant="warning">লক: {fmt(a.lockedUntil)} পর্যন্ত</AdminBadge> : null}
                  </div>
                  <div className="text-xs text-[var(--pd-admin-muted,#64748b)] break-all">{a.email} · {phones[a.userId] ?? a.phone}</div>
                  {!staff ? (
                    <div className="flex flex-wrap gap-2">
                      <button className={btnClass} disabled={busy} onClick={() => void openView(a)}>অ্যাকাউন্ট দেখুন</button>
                      <button className={btnClass} disabled={busy} onClick={() => void reveal(a)}>ফোন দেখুন</button>
                      {a.status === "ACTIVE" ? <button className={btnClass} disabled={busy} onClick={() => void lock(a)}>সাময়িক লক</button> : <button className={btnClass} disabled={busy} onClick={() => void unlock(a)}>লক খুলুন</button>}
                      {canSuspendRole(viewerRole) && a.status === "ACTIVE" ? <button className={btnClass} disabled={busy} onClick={() => void suspend(a)}>স্থায়ী স্থগিত</button> : null}
                    </div>
                  ) : <p className="text-xs">স্টাফ অ্যাকাউন্ট এখান থেকে পরিচালনা করা যায় না।</p>}
                </li>
              );
            })}
          </ul>
        </AdminFormSection>
      ) : null}

      {view ? (
        <AdminFormSection title={`ব্যবহারকারী যা দেখেন — ${view.account.label}`} description={`শুধু দেখার জন্য, লগইন নয়। ${fmt(view.expiresAt)} পর্যন্ত বৈধ।`}>
          <div className="grid gap-4 md:grid-cols-2 text-sm">
            <div>
              <h5 className="mb-1 font-semibold">অ্যাপের মেনু</h5>
              <ul className="list-disc pl-5">{view.menus.map((m) => <li key={m}>{m}</li>)}</ul>
            </div>
            <div>
              <h5 className="mb-1 font-semibold">সক্রিয় সেশন</h5>
              {view.activeSessions.length === 0 ? <p>নেই</p> : <ul className="list-disc pl-5">{view.activeSessions.map((s, i) => <li key={i}>{s.channel} — {fmt(s.lastSeenAt)}</li>)}</ul>}
              <h5 className="mb-1 mt-3 font-semibold">সাম্প্রতিক টিকেট (খোলা: {view.openTickets})</h5>
              <ul className="list-disc pl-5">{view.recentTickets.map((x) => <li key={x.id} className="break-words">{x.subject}</li>)}</ul>
              {view.account.lockReason ? <p className="mt-3 text-xs">লকের কারণ: {view.account.lockReason}</p> : null}
            </div>
          </div>
        </AdminFormSection>
      ) : null}
    </div>
  );
}

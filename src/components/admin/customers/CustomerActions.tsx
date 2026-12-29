"use client";

import { Ban, KeyRound, Lock, LockOpen, Phone, type LucideIcon } from "lucide-react";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminActionModal, AdminField, adminFieldInput } from "@/components/admin-ui/AdminActionModal";
import { adminPost } from "@/components/admin/portal/api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { showToast } from "@/lib/admin/toast";

import type { CustomerDetail } from "./customer-api";
import { errorText } from "./customer-ui";

export type CustomerAction = "lock" | "unlock" | "suspend" | "signOut" | "revealPhone";
type Label = readonly [string, string];

const ACTIONS: Record<CustomerAction, { icon: LucideIcon; label: Label; effect: Label; done: Label; danger?: boolean }> = {
  lock: { icon: Lock, label: ["সাময়িক লক", "Lock for a while"], effect: ["ঠিক করা সময় পর্যন্ত লগইন বন্ধ থাকবে, তারপর নিজে থেকেই খুলে যাবে। সব ডিভাইস থেকে লগআউট হবে।", "Sign-in stops until the time you set, then opens by itself. Every device is signed out."], done: ["অ্যাকাউন্ট সাময়িক লক হয়েছে", "Account locked"], danger: true },
  suspend: { icon: Ban, label: ["স্থগিত করুন", "Suspend"], effect: ["অ্যাডমিন আবার চালু না করা পর্যন্ত লগইন বন্ধ থাকবে। কোনো তথ্য মুছবে না।", "Sign-in stops until an admin restores the account. No data is deleted."], done: ["অ্যাকাউন্ট স্থগিত হয়েছে", "Account suspended"], danger: true },
  unlock: { icon: LockOpen, label: ["আবার চালু করুন", "Restore access"], effect: ["ব্যবহারকারী আবার লগইন করতে পারবেন।", "The person can sign in again."], done: ["অ্যাকাউন্ট আবার চালু হয়েছে", "Access restored"] },
  signOut: { icon: KeyRound, label: ["সব ডিভাইস থেকে লগআউট", "Sign out everywhere"], effect: ["ফোন হারালে বা পাসওয়ার্ড অন্য কেউ জানলে ব্যবহার করুন। অ্যাকাউন্ট চালু থাকবে।", "For a lost phone or a shared password. The account stays active."], done: ["সব ডিভাইস থেকে লগআউট হয়েছে", "Signed out everywhere"] },
  revealPhone: { icon: Phone, label: ["পুরো ফোন নম্বর দেখুন", "Show full phone number"], effect: ["শুধু কল করার দরকার হলে দেখুন। কে দেখেছেন তা লগে থাকবে।", "Only when you need to call. The log records who looked."], done: ["", ""] },
};

const MIN_REASON = 10;

export function availableActions(d: CustomerDetail): CustomerAction[] {
  return (Object.keys(ACTIONS) as CustomerAction[]).filter((a) => d.can[a]);
}

export function CustomerActionButtons({ detail, only, onChanged }: Readonly<{ detail: CustomerDetail; only?: CustomerAction[]; onChanged: () => void }>) {
  const { pick } = useAdminI18n();
  const [open, setOpen] = useState<CustomerAction | null>(null);
  const actions = availableActions(detail).filter((a) => !only || only.includes(a));
  return (
    <>
      {actions.map((a) => {
        const { icon: Icon, label } = ACTIONS[a];
        return (
          <AdminActionButton key={a} type="button" variant={a === "suspend" ? "danger" : a === "unlock" ? "success" : "secondary"} onClick={() => setOpen(a)}>
            <Icon className="size-4" aria-hidden />
            {pick(label[0], label[1])}
          </AdminActionButton>
        );
      })}
      {open ? <ActionDialog action={open} detail={detail} onClose={() => setOpen(null)} onChanged={onChanged} /> : null}
    </>
  );
}

function ActionDialog({ action, detail, onClose, onChanged }: Readonly<{ action: CustomerAction; detail: CustomerDetail; onClose: () => void; onChanged: () => void }>) {
  const { pick, n } = useAdminI18n();
  const a = ACTIONS[action];
  const [reason, setReason] = useState("");
  const [hours, setHours] = useState("24");
  const [phone, setPhone] = useState<string | null>(null);
  const ready = reason.trim().length >= MIN_REASON;

  const submit = async () => {
    const account = `support/accounts/${detail.id}`;
    const body = { reason: reason.trim() };
    if (action === "revealPhone") {
      const r = await adminPost<{ phone: string | null }>(`${account}/phone`, body);
      setPhone(r.phone ?? "—");
      return;
    }
    if (action === "signOut") await adminPost(`customers/${detail.id}/sign-out`, body);
    else await adminPost(`${account}/${action}`, action === "lock" ? { ...body, hours: Number(hours) } : body);
    showToast(pick(a.done[0], a.done[1]), "success");
    onClose();
    onChanged();
  };

  return (
    <AdminActionModal
      title={`${pick(a.label[0], a.label[1])}: ${detail.name ?? detail.phone ?? detail.email ?? ""}`}
      description={pick(a.effect[0], a.effect[1])}
      submitLabel={pick(a.label[0], a.label[1])}
      submitBusyLabel={pick("হচ্ছে…", "Working…")}
      cancelLabel={phone ? pick("বন্ধ করুন", "Close") : pick("থাক", "Cancel")}
      danger={a.danger ?? false}
      submitDisabled={!ready || phone !== null}
      onClose={onClose}
      onSubmit={() => submit().catch((e: unknown) => Promise.reject(new Error(errorText(e))))}
    >
      {action === "lock" ? (
        <AdminField label={pick("কত ঘণ্টা", "Hours")} hint={pick("১ থেকে ৭২ ঘণ্টা", "1 to 72 hours")} htmlFor="customer-lock-hours">
          <input id="customer-lock-hours" type="number" min={1} max={72} required className={adminFieldInput} value={hours} onChange={(e) => setHours(e.target.value)} />
        </AdminField>
      ) : null}
      <AdminField label={pick("কারণ", "Reason")} hint={pick(`কমপক্ষে ${n(MIN_REASON)} অক্ষর। অ্যাডমিন লগে থাকবে।`, `At least ${MIN_REASON} characters. Kept in the admin log.`)} htmlFor="customer-action-reason">
        <textarea id="customer-action-reason" rows={3} maxLength={500} required className={adminFieldInput} value={reason} onChange={(e) => setReason(e.target.value)} />
      </AdminField>
      {phone ? <p role="status" className="text-lg font-semibold tabular-nums text-[var(--pd-admin-app-fg)]">{phone}</p> : null}
    </AdminActionModal>
  );
}

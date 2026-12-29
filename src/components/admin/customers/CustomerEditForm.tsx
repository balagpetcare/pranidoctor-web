"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { adminPatch } from "@/components/admin/portal/api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { showToast } from "@/lib/admin/toast";

import type { CustomerDetail } from "./customer-api";
import { useCustomerDetail } from "./CustomerDetailView";
import { LoadingRows } from "./CustomerRecords";
import { errorText } from "./customer-ui";

export function CustomerEditForm({ userId }: Readonly<{ userId: string }>) {
  const { pick } = useAdminI18n();
  const { detail, error, reload } = useCustomerDetail(userId);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <AdminPageHeader title={pick("ব্যবহারকারীর তথ্য সম্পাদনা", "Edit user details")} description={detail?.name ?? undefined} />
      {detail ? (
        detail.can.edit ? (
          <Form detail={detail} />
        ) : (
          <AdminCard>
            <p className="text-sm">{pick("এই অ্যাকাউন্টের তথ্য বদলানোর অনুমতি আপনার নেই, অথবা অ্যাকাউন্টটি মুছে ফেলা হয়েছে।", "You may not edit this account, or it has been deleted.")}</p>
          </AdminCard>
        )
      ) : (
        <AdminCard flush>
          {error ? <div className="space-y-3 p-5"><p role="alert" className="text-sm">{error}</p><AdminErrorState message={error} onRetry={reload} /></div> : <LoadingRows />}
        </AdminCard>
      )}
    </div>
  );
}

function Form({ detail: d }: Readonly<{ detail: CustomerDetail }>) {
  const { pick, n } = useAdminI18n();
  const router = useRouter();
  const start = { displayName: d.profile?.displayName ?? "", villageName: d.profile?.villageName ?? "", phone: d.phone ?? "", email: d.email ?? "" };
  const [v, setV] = useState(start);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const changed = (Object.keys(start) as (keyof typeof start)[]).filter((k) => v[k].trim() !== start[k]);
  const contact = changed.includes("phone") || changed.includes("email");
  const set = (k: keyof typeof start) => (e: { target: { value: string } }) => setV((old) => ({ ...old, [k]: e.target.value }));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // Only what was changed is sent, so an untouched field can never be overwritten by an older copy.
      await adminPatch(`customers/${d.id}`, { ...Object.fromEntries(changed.map((k) => [k, v[k].trim()])), reason: reason.trim() });
      showToast(pick("তথ্য সংরক্ষণ হয়েছে", "Details saved"), "success");
      router.push(`/admin/customers/${d.id}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save}>
      <AdminCard>
        <div className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            {d.profile ? (
              <>
                <label className={adminLabelClass("space-y-1.5")}>
                  <span className="block">{pick("নাম", "Name")}</span>
                  <input className={adminInputClass()} value={v.displayName} onChange={set("displayName")} minLength={2} maxLength={120} required />
                </label>
                <label className={adminLabelClass("space-y-1.5")}>
                  <span className="block">{pick("গ্রাম", "Village")}</span>
                  <input className={adminInputClass()} value={v.villageName} onChange={set("villageName")} maxLength={120} />
                </label>
              </>
            ) : null}
            <label className={adminLabelClass("space-y-1.5")}>
              <span className="block">{pick("ফোন", "Phone")}</span>
              <input type="tel" className={adminInputClass()} value={v.phone} onChange={set("phone")} maxLength={20} />
              <span className={adminHintClass}>{pick("এই নম্বর দিয়ে লগইন হয়", "Used to sign in")}</span>
            </label>
            <label className={adminLabelClass("space-y-1.5")}>
              <span className="block">{pick("ইমেইল", "Email")}</span>
              <input type="email" className={adminInputClass()} value={v.email} onChange={set("email")} maxLength={200} />
              <span className={adminHintClass}>{pick("এই ইমেইল দিয়ে লগইন হয়", "Used to sign in")}</span>
            </label>
          </div>
          {contact ? (
            <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              {pick("ফোন বা ইমেইল বদলালে ব্যবহারকারী সব ডিভাইস থেকে লগআউট হবেন এবং নতুনটি দিয়ে লগইন করতে হবে। বদলানোর আগে মালিকানা নিশ্চিত করুন।", "Changing the phone or email signs the person out everywhere, and they must use the new one to sign in. Confirm it is theirs first.")}
            </p>
          ) : null}
          <label className={adminLabelClass("space-y-1.5")}>
            <span className="block">{pick("বদলের কারণ", "Reason for the change")}</span>
            <textarea rows={3} className={adminInputClass()} value={reason} onChange={(e) => setReason(e.target.value)} minLength={10} maxLength={500} required />
            <span className={adminHintClass}>{pick(`কমপক্ষে ${n(10)} অক্ষর। অ্যাডমিন লগে থাকবে।`, "At least 10 characters. Kept in the admin log.")}</span>
          </label>
          {error ? <p role="alert" className="rounded-lg bg-[#ef5f5f]/10 px-4 py-3 text-sm text-[#b91c1c] dark:text-red-200">{error}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <AdminActionButton href={`/admin/customers/${d.id}`} variant="secondary">{pick("ফিরে যান", "Back")}</AdminActionButton>
            <AdminActionButton type="submit" disabled={busy || changed.length === 0 || reason.trim().length < 10}>{busy ? pick("সংরক্ষণ হচ্ছে…", "Saving…") : pick("সংরক্ষণ করুন", "Save")}</AdminActionButton>
          </div>
        </div>
      </AdminCard>
    </form>
  );
}

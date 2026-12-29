"use client";

import { useState, type FormEvent } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { useAdminList } from "@/components/admin/ai-technicians/technician-ui";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { Field } from "../partner-packages/Field";

import { PAYOUTS_URL, useAct, type PayoutSettings } from "./shared";

export function SettingsTab() {
  const { lang, pick } = useAdminI18n();
  const { data, error, reload } = useAdminList<PayoutSettings>(`${PAYOUTS_URL}/settings`);
  if (error) return <AdminErrorState message={adminErrorText(error, lang, pick("সেটিংস লোড করা যায়নি।", "Could not load settings."))} onRetry={() => void reload()} />;
  if (!data) return <AdminLoadingState message={pick("লোড হচ্ছে…", "Loading…")} />;
  return <SettingsForm key={JSON.stringify(data)} initial={data} onSaved={reload} />;
}

function SettingsForm({ initial, onSaved }: Readonly<{ initial: PayoutSettings; onSaved: () => Promise<void> }>) {
  const { pick } = useAdminI18n();
  const { busy, act } = useAct();
  const [s, setS] = useState({ ...initial, holidaysText: initial.holidays.join("\n") });
  const num = (k: "minPayoutBdt" | "waitHours" | "accountWaitHours" | "hourOfDay") => (e: { target: { value: string } }) => setS((x) => ({ ...x, [k]: Number(e.target.value) }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { holidaysText, ...rest } = s;
    const holidays = holidaysText.split(/[\s,]+/).filter(Boolean);
    if (await act(`${PAYOUTS_URL}/settings`, "PUT", { ...rest, holidays }, pick("সেটিংস সংরক্ষিত হয়েছে।", "Settings saved."))) await onSaved();
  }
  const check = (key: "autoEnabled" | "emergencyStop", label: string, hint: string) => (
    <label className="flex items-start gap-3">
      <input type="checkbox" className="mt-1 h-4 w-4" checked={s[key]} onChange={(e) => setS((x) => ({ ...x, [key]: e.target.checked }))} />
      <span><span className={adminLabelClass()}>{label}</span><span className="block text-xs text-[var(--pd-admin-muted)]">{hint}</span></span>
    </label>
  );

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-5">
      <AdminCard>
        <h2 className="mb-1 text-base font-semibold">{pick("সময়সূচি", "Schedule")}</h2>
        <p className="mb-4 text-xs text-[var(--pd-admin-muted)]">{pick("প্রতি মাসের প্রথম মঙ্গলবার, বাংলাদেশ সময়ে, গত মাসের আয় যাবে। ছুটি পড়লে পরের কর্মদিবসে (শুক্র ও শনি বাদে)।", "First Tuesday of the month, Dhaka time, for last month's earnings. On a holiday it moves to the next working day (Friday and Saturday excluded).")}</p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Field label={pick("পাঠানোর সময় (ঘণ্টা, ২৪ ঘণ্টার হিসাবে)", "Hour of day (24h)")} type="number" min={6} max={20} value={s.hourOfDay} onChange={num("hourOfDay")} />
          <Field label={pick("ন্যূনতম পেআউট (৳)", "Minimum payout (৳)")} type="number" min={0} step="1" value={s.minPayoutBdt} onChange={num("minPayoutBdt")} hint={pick("এর কম হলে পরের মাসে যোগ হয়", "Below this it rolls to next month")} />
          <Field label={pick("সেবার পর অপেক্ষা (ঘণ্টা)", "Wait after service (hours)")} type="number" min={0} value={s.waitHours} onChange={num("waitHours")} hint={pick("অভিযোগের সময়", "Dispute window")} />
          <Field label={pick("নতুন অ্যাকাউন্টে অপেক্ষা (ঘণ্টা)", "Wait for a new account (hours)")} type="number" min={0} value={s.accountWaitHours} onChange={num("accountWaitHours")} />
        </div>
        <label className="mt-4 block">
          <span className={adminLabelClass("mb-1.5")}>{pick("ছুটির তারিখ (বছর-মাস-দিন, প্রতি লাইনে একটি)", "Holidays (yyyy-mm-dd, one per line)")}</span>
          <textarea className={adminInputClass()} rows={4} value={s.holidaysText} onChange={(e) => setS((x) => ({ ...x, holidaysText: e.target.value }))} />
        </label>
      </AdminCard>
      <AdminCard>
        <h2 className="mb-4 text-base font-semibold">{pick("সুইচ", "Switches")}</h2>
        <div className="space-y-4">
          {check("autoEnabled", pick("অটো পেআউট", "Automatic payout"), pick("চালু থাকলে সিস্টেম নিজে ব্যাচের খসড়া বানায়। অনুমোদন ও টাকা ছাড়া আপনার লোকের হাতে।", "When on, the system drafts the batch. Approval and releasing money stay with your people."))}
          {check("emergencyStop", pick("জরুরি বন্ধ", "Emergency stop"), pick("চালু করলে নতুন ব্যাচ বানানো, অনুমোদন ও ফাইল নামানো বন্ধ হবে।", "Stops building, approving and downloading until turned off."))}
        </div>
      </AdminCard>
      <AdminActionButton type="submit" disabled={busy}>{pick("সংরক্ষণ করুন", "Save")}</AdminActionButton>
    </form>
  );
}

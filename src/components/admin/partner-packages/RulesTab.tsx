"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { Field } from "./Field";
import { METHOD_NAMES, PACKAGES_URL, useSave, type ManualAccount, type ManualMethod, type Overview, type PackageSettings } from "./shared";

const METHODS: ManualMethod[] = ["BKASH", "NAGAD", "ROCKET", "BANK"];

export function RulesTab({ overview, onSaved }: Readonly<{ overview: Overview; onSaved: () => Promise<void> }>) {
  const { pick, n } = useAdminI18n();
  const { busy, save } = useSave();
  const initial = overview.settings;
  const [doctorFrom, setDoctorFrom] = useState(initial.doctorRequiredFrom ?? "");
  const [grace, setGrace] = useState(String(initial.doctorGraceDays));
  const [billingFrom, setBillingFrom] = useState(initial.technicianBillingFrom ?? "");
  const [dueDay, setDueDay] = useState(String(initial.technicianDueDay));
  const [warn, setWarn] = useState(String(initial.warnDays));
  const [online, setOnline] = useState(initial.onlinePayment);
  const [accounts, setAccounts] = useState<ManualAccount[]>(initial.manualAccounts);
  const change = (index: number, next: Partial<ManualAccount>) =>
    setAccounts((old) => old.map((account, i) => (i === index ? { ...account, ...next } : account)));

  async function submit(event: FormEvent) {
    event.preventDefault();
    const body: PackageSettings = {
      doctorRequiredFrom: doctorFrom || null,
      doctorGraceDays: Number(grace),
      technicianBillingFrom: billingFrom || null,
      technicianDueDay: Number(dueDay),
      warnDays: Number(warn),
      onlinePayment: online,
      manualAccounts: accounts,
    };
    if (await save(PACKAGES_URL, "PUT", body, pick("নিয়ম সংরক্ষিত হয়েছে।", "Rules saved."))) await onSaved();
  }

  return (
    <form className="space-y-5" onSubmit={(event) => void submit(event)}>
      <AdminFormSection
        title={pick("ডাক্তার", "Doctors")}
        description={pick(
          `এখন ${n(overview.counts.doctorsWithoutPackage)} জন সক্রিয় ডাক্তারের প্যাকেজ নেই। নিয়ম চালু থাকলে তাঁরা তালিকায় দেখাবেন না।`,
          `Active doctors without a package now: ${n(overview.counts.doctorsWithoutPackage)}. They are not listed while the rule is on.`,
        )}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            type="date"
            label={pick("যে তারিখ থেকে প্যাকেজ লাগবে", "Package needed from")}
            hint={pick("খালি রাখলে নিয়ম বন্ধ, সব ডাক্তার দেখাবে।", "Empty keeps the rule off and lists every doctor.")}
            value={doctorFrom}
            onChange={(event) => setDoctorFrom(event.target.value)}
          />
          <Field
            type="number"
            required
            min={0}
            max={30}
            step={1}
            label={pick("মেয়াদ শেষের পর আরও যত দিন দেখাবে", "Days still listed after expiry")}
            value={grace}
            onChange={(event) => setGrace(event.target.value)}
          />
        </div>
      </AdminFormSection>

      <AdminFormSection
        title={pick("এআই টেকনিশিয়ান", "AI technicians")}
        description={pick(
          "মাস শেষ হলে বিল তৈরি হয়। শেষ তারিখের মধ্যে না দিলে তালিকায় দেখাবে না।",
          "A bill is made after each month ends. Unpaid after the due day, the profile leaves the lists.",
        )}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            type="month"
            pattern="\d{4}-\d{2}"
            label={pick("প্রথম যে মাসের বিল হবে", "First month to bill")}
            hint={pick("খালি রাখলে বিল হবে না।", "Empty means no bills.")}
            value={billingFrom}
            onChange={(event) => setBillingFrom(event.target.value)}
          />
          <Field
            type="number"
            required
            min={1}
            max={28}
            step={1}
            label={pick("পরের মাসের যে তারিখ শেষ দিন", "Due day of the next month")}
            value={dueDay}
            onChange={(event) => setDueDay(event.target.value)}
          />
          <Field
            type="number"
            required
            min={1}
            max={15}
            step={1}
            label={pick("যত দিন আগে জানানো হবে", "Days of warning before")}
            hint={pick("ডাক্তারের জন্যও একই।", "Used for doctors too.")}
            value={warn}
            onChange={(event) => setWarn(event.target.value)}
          />
        </div>
      </AdminFormSection>

      <AdminFormSection title={pick("টাকা নেওয়ার উপায়", "How partners pay")}>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 accent-[#ff6c2f]" checked={online} onChange={(event) => setOnline(event.target.checked)} />
          <span>
            {pick("অ্যাপের ভেতরে অনলাইন পেমেন্ট", "Online payment inside the app")}
            <span className={adminHintClass}>{pick("ইপিএস সার্ভারে সেট করা থাকলে তবেই দেখাবে।", "Shown only when EPS is set up on the server.")}</span>
          </span>
        </label>
        <fieldset className="space-y-3">
          <legend className={adminLabelClass("mb-1.5")}>{pick("সরাসরি পাঠানোর নম্বর", "Accounts for direct transfer")}</legend>
          <p className={adminHintClass}>
            {pick("সেবাদাতা এই নম্বরে টাকা পাঠিয়ে ট্রানজেকশন নম্বর দেবেন। আপনি মিলিয়ে নিশ্চিত করবেন।", "Partners send money here and give the transaction number. You confirm it.")}
          </p>
          {accounts.map((account, index) => (
            <div key={index} className="grid items-end gap-3 sm:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1fr)_auto]">
              <label>
                <span className={adminLabelClass("mb-1.5")}>{pick("মাধ্যম", "Method")}</span>
                <select value={account.method} onChange={(event) => change(index, { method: event.target.value as ManualMethod })} className={adminInputClass()}>
                  {METHODS.map((code) => (
                    <option key={code} value={code}>
                      {pick(...METHOD_NAMES[code]!)}
                    </option>
                  ))}
                </select>
              </label>
              <Field label={pick("নম্বর বা হিসাব", "Number or account")} required minLength={5} maxLength={60} value={account.number} onChange={(event) => change(index, { number: event.target.value })} />
              <Field label={pick("নির্দেশনা", "Instruction")} maxLength={200} value={account.note} onChange={(event) => change(index, { note: event.target.value })} />
              <AdminActionButton type="button" variant="secondary" aria-label={pick("এই নম্বর সরান", "Remove this account")} onClick={() => setAccounts((old) => old.filter((_, i) => i !== index))}>
                <Trash2 className="size-4" aria-hidden />
              </AdminActionButton>
            </div>
          ))}
          {accounts.length < 8 ? (
            <AdminActionButton type="button" variant="secondary" onClick={() => setAccounts((old) => [...old, { method: "BKASH", number: "", note: "" }])}>
              <Plus className="size-4" aria-hidden />
              {pick("নম্বর যোগ করুন", "Add an account")}
            </AdminActionButton>
          ) : null}
        </fieldset>
      </AdminFormSection>

      <AdminActionButton type="submit" disabled={busy}>
        <Save className="size-4" aria-hidden />
        {pick("সংরক্ষণ", "Save changes")}
      </AdminActionButton>
    </form>
  );
}

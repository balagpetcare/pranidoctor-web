"use client";

import { BadgePercent, Banknote, CalendarClock, Loader2, Save, Trophy } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { useAdminList } from "@/components/admin/ai-technicians/technician-ui";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { adminToast } from "@/lib/admin/toast";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

type Settings = {
  monthlyFeeBdt: number;
  perServiceFeeBdt: number;
  perServiceFeePercent: number | null;
  monthlyFeeWaiverServices: number;
};

const URL = "/api/admin/partner-fee-settings";
/** A round service price for the worked example on the page. */
const EXAMPLE_PRICE = 1000;

export function PartnerFeeSettings() {
  const { lang, pick, n } = useAdminI18n();
  const { data, error, reload } = useAdminList<Settings>(URL);
  const taka = (value: number) => `৳ ${n(value)}`;

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={pick("এআই ফি নীতি", "AI fee policy")}
        description={pick(
          "কৃত্রিম প্রজনন সেবার মাসিক ফি ও প্রতি সফল সেবার ফি।",
          "Monthly fee and per-service fee for artificial insemination.",
        )}
      />

      {error ? (
        <AdminErrorState
          message={adminErrorText(error, lang, pick("ফি নীতি লোড করা যায়নি।", "Could not load the fee policy."))}
          onRetry={() => void reload()}
        />
      ) : !data ? (
        <AdminLoadingState message={pick("ফি নীতি লোড হচ্ছে…", "Loading the fee policy…")} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <AdminStatCard
              title={pick("মাসিক ফি", "Monthly fee")}
              value={taka(data.monthlyFeeBdt)}
              description={pick("শুধু এআই টেকনিশিয়ান দেন", "Paid by AI technicians only")}
              icon={CalendarClock}
              tone="blue"
            />
            <AdminStatCard
              title={pick("প্রতি সফল সেবায়", "Per successful service")}
              value={data.perServiceFeePercent === null ? taka(data.perServiceFeeBdt) : `${n(data.perServiceFeePercent)}%`}
              description={pick("টেকনিশিয়ান ও ডাক্তার দুজনেই দেন", "Paid by technicians and doctors")}
              icon={data.perServiceFeePercent === null ? Banknote : BadgePercent}
              tone="green"
            />
            <AdminStatCard
              title={pick("মাসিক ফি মওকুফ", "Monthly fee waived at")}
              value={pick(`${n(data.monthlyFeeWaiverServices)} সেবা`, `${n(data.monthlyFeeWaiverServices)} services`)}
              description={pick("এক মাসে এতগুলো সফল সেবা হলে", "Successful services in the month")}
              icon={Trophy}
              tone="yellow"
            />
          </div>
          <FeeForm key={JSON.stringify(data)} initial={data} onSaved={reload} />
        </>
      )}
    </div>
  );
}

function FeeForm({ initial, onSaved }: Readonly<{ initial: Settings; onSaved: () => Promise<void> }>) {
  const { lang, pick, n } = useAdminI18n();
  // Text while typing: a cleared field must stay empty and block saving, not become a fee of zero.
  const [monthly, setMonthly] = useState(String(initial.monthlyFeeBdt));
  const [waiver, setWaiver] = useState(String(initial.monthlyFeeWaiverServices));
  const [fixed, setFixed] = useState(String(initial.perServiceFeeBdt));
  const [percent, setPercent] = useState(String(initial.perServiceFeePercent ?? 5));
  const [percentMode, setPercentMode] = useState(initial.perServiceFeePercent !== null);
  const [busy, setBusy] = useState(false);

  const active = percentMode ? percent : fixed;
  const fee = percentMode ? Math.round((EXAMPLE_PRICE * Number(percent)) / 100) : Number(fixed);
  const label = adminLabelClass("mb-1.5");

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await readAdminJson<Settings>(
        await adminFetch(URL, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            monthlyFeeBdt: Number(monthly),
            monthlyFeeWaiverServices: Number(waiver),
            perServiceFeeBdt: fixed.trim() === "" ? initial.perServiceFeeBdt : Number(fixed),
            perServiceFeePercent: percentMode ? Number(percent) : null,
          } satisfies Settings),
        }),
      );
      adminToast.success(pick("ফি নীতি সংরক্ষিত হয়েছে।", "Fee policy saved."));
      await onSaved();
    } catch (e) {
      adminToast.error(adminErrorText(e, lang, pick("সংরক্ষণ করা যায়নি।", "Could not save.")));
    } finally {
      setBusy(false);
    }
  }

  const modes = [
    { value: false, title: pick("নির্দিষ্ট টাকা", "Fixed amount"), hint: pick("সেবামূল্য যা-ই হোক, ফি একই", "Same fee whatever the price") },
    { value: true, title: pick("সেবামূল্যের শতাংশ", "Percent of price"), hint: pick("সেবামূল্য বাড়লে ফি বাড়ে", "The fee grows with the price") },
  ];

  return (
    <form onSubmit={(event) => void save(event)} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-5">
        <AdminFormSection title={pick("মাসিক ফি", "Monthly fee")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className={label}>{pick("মাসিক ফি (টাকা)", "Monthly fee (BDT)")}</span>
              <input
                type="number"
                required
                min={0}
                max={100000}
                step="any"
                value={monthly}
                onChange={(event) => setMonthly(event.target.value)}
                className={adminInputClass()}
              />
            </label>
            <label>
              <span className={label}>{pick("মওকুফের জন্য সফল সেবা", "Services needed for the waiver")}</span>
              <input
                type="number"
                required
                min={0}
                max={100000}
                step={1}
                value={waiver}
                onChange={(event) => setWaiver(event.target.value)}
                className={adminInputClass()}
              />
              <span className={adminHintClass}>
                {pick("শূন্য দিলে মাসিক ফি সবার জন্য মওকুফ হবে।", "Zero waives the monthly fee for everyone.")}
              </span>
            </label>
          </div>
        </AdminFormSection>

        <AdminFormSection title={pick("প্রতি সফল সেবার ফি", "Fee per successful service")}>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className={label}>{pick("হিসাবের ধরন", "How it is charged")}</legend>
            {modes.map((mode) => (
              <label
                key={String(mode.value)}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--pd-admin-border)] px-4 py-3 hover:bg-[var(--pd-admin-app-bg)] has-[:checked]:border-[#ff6c2f] has-[:checked]:bg-[#ff6c2f]/10"
              >
                <input
                  type="radio"
                  name="fee-mode"
                  checked={percentMode === mode.value}
                  onChange={() => setPercentMode(mode.value)}
                  className="mt-0.5 size-4 shrink-0 accent-[#ff6c2f]"
                />
                <span>
                  <span className={adminLabelClass()}>{mode.title}</span>
                  <span className={adminHintClass}>{mode.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <label className="block sm:max-w-xs">
            <span className={label}>{percentMode ? pick("শতাংশ (০ থেকে ১০০)", "Percent (0 to 100)") : pick("ফি (টাকা)", "Fee (BDT)")}</span>
            <input
              key={String(percentMode)}
              type="number"
              required
              min={0}
              max={percentMode ? 100 : 100000}
              step="any"
              value={active}
              onChange={(event) => (percentMode ? setPercent : setFixed)(event.target.value)}
              className={adminInputClass()}
            />
          </label>
        </AdminFormSection>
      </div>

      {/* The wrapper is what sticks: .pd-card sets its own position. */}
      <div className="xl:sticky xl:top-[calc(var(--bs-topbar-height)+0.5rem)]">
      <AdminCard title={pick("সংরক্ষণ", "Save")}>
        <div className="space-y-4 text-sm">
          <div className="rounded-lg bg-[var(--pd-admin-app-bg)] p-4">
            <p className="text-[var(--pd-admin-muted)]">
              {pick(`উদাহরণ: সেবামূল্য ৳ ${n(EXAMPLE_PRICE)}`, `Example: service price ৳ ${n(EXAMPLE_PRICE)}`)}
            </p>
            <p className="mt-1 text-lg font-semibold text-[var(--pd-admin-app-fg)]">
              {pick("প্ল্যাটফর্ম ফি ", "Platform fee ")}
              {active.trim() === "" || !Number.isFinite(fee) ? "—" : `৳ ${n(fee)}`}
            </p>
          </div>
          <p className="text-[var(--pd-admin-muted)]">
            {pick("সংরক্ষণের পর নতুন সম্পন্ন কাজে এই ফি প্রযোজ্য হবে।", "Applies to services completed after you save.")}
          </p>
          <AdminActionButton type="submit" disabled={busy} className="w-full">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
            {busy ? pick("সংরক্ষণ হচ্ছে…", "Saving…") : pick("সংরক্ষণ", "Save changes")}
          </AdminActionButton>
        </div>
      </AdminCard>
      </div>
    </form>
  );
}

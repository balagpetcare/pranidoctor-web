"use client";

import { Banknote, EyeOff, FileClock, Hourglass } from "lucide-react";
import { useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { TechnicianTabs, useAdminList } from "@/components/admin/ai-technicians/technician-ui";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { InvoicesTab } from "./InvoicesTab";
import { MembersTab } from "./MembersTab";
import { PackagesTab } from "./PackagesTab";
import { RulesTab } from "./RulesTab";
import { PACKAGES_URL, type Overview } from "./shared";

type Tab = "INVOICES" | "DOCTOR" | "AI_TECHNICIAN" | "PACKAGES" | "RULES";

export function PartnerPackagesAdmin() {
  const { lang, pick, n } = useAdminI18n();
  const [tab, setTab] = useState<Tab>("INVOICES");
  const { data, error, reload } = useAdminList<Overview>(PACKAGES_URL);

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={pick("সেবাদাতার প্যাকেজ ও বিল", "Partner packages and bills")}
        description={pick(
          "ডাক্তারের মাসিক প্যাকেজ, এআই টেকনিশিয়ানের মাসিক বিল ও তালিকায় দেখানোর নিয়ম।",
          "Doctor packages, AI technician bills, and who appears in the customer app.",
        )}
      />
      {error ? (
        <AdminErrorState
          message={adminErrorText(error, lang, pick("তথ্য লোড করা যায়নি।", "Could not load the page."))}
          onRetry={() => void reload()}
        />
      ) : !data ? (
        <AdminLoadingState message={pick("তথ্য লোড হচ্ছে…", "Loading…")} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AdminStatCard
              title={pick("যাচাই বাকি পেমেন্ট", "Payments to confirm")}
              value={n(data.counts.submitted)}
              description={pick("সেবাদাতা ট্রানজেকশন নম্বর পাঠিয়েছেন", "Partners sent a transaction number")}
              icon={FileClock}
              tone="blue"
            />
            <AdminStatCard
              title={pick("বাকি মাসিক বিল", "Monthly bills due")}
              value={n(data.counts.due)}
              description={pick("এআই টেকনিশিয়ানের বিল", "AI technician bills")}
              icon={Hourglass}
              tone="yellow"
            />
            <AdminStatCard
              title={pick("প্যাকেজ ছাড়া ডাক্তার", "Doctors without a package")}
              value={n(data.counts.doctorsWithoutPackage)}
              description={pick(
                `মোট ${n(data.counts.activeDoctors)} জন সক্রিয় ডাক্তারের মধ্যে`,
                `Out of ${n(data.counts.activeDoctors)} active doctors`,
              )}
              icon={EyeOff}
              tone="red"
            />
            <AdminStatCard
              title={pick("৩০ দিনে আদায়", "Received in 30 days")}
              value={`৳ ${n(data.counts.paidLast30DaysBdt)}`}
              description={pick("প্যাকেজ ও মাসিক বিল মিলিয়ে", "Packages and monthly bills")}
              icon={Banknote}
              tone="green"
            />
          </div>
          <TechnicianTabs
            label={pick("পাতার অংশ", "Page sections")}
            value={tab}
            onChange={setTab}
            tabs={[
              { key: "INVOICES", label: pick("বিল ও পেমেন্ট", "Bills and payments"), count: data.counts.submitted },
              { key: "DOCTOR", label: pick("ডাক্তার", "Doctors") },
              { key: "AI_TECHNICIAN", label: pick("এআই টেকনিশিয়ান", "AI technicians") },
              { key: "PACKAGES", label: pick("প্যাকেজ", "Packages") },
              { key: "RULES", label: pick("নিয়ম ও পেমেন্ট নম্বর", "Rules and payment accounts") },
            ]}
          />
          {tab === "INVOICES" ? <InvoicesTab duplicates={data.counts.duplicates} onChanged={reload} /> : null}
          {tab === "DOCTOR" || tab === "AI_TECHNICIAN" ? <MembersTab key={tab} kind={tab} onChanged={reload} /> : null}
          {tab === "PACKAGES" ? <PackagesTab packages={data.packages} onChanged={reload} /> : null}
          {tab === "RULES" ? <RulesTab key={JSON.stringify(data.settings)} overview={data} onSaved={reload} /> : null}
        </>
      )}
    </div>
  );
}

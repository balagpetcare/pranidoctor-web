"use client";

import { useState } from "react";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { TechnicianTabs } from "@/components/admin/ai-technicians/technician-ui";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { AccountsTab } from "./AccountsTab";
import { BatchesTab } from "./BatchesTab";
import { RulesTab } from "./RulesTab";
import { SettingsTab } from "./SettingsTab";

type Tab = "BATCHES" | "ACCOUNTS" | "RULES" | "SETTINGS";

export function PartnerPayoutsAdmin() {
  const { lang, pick } = useAdminI18n();
  const [tab, setTab] = useState<Tab>("BATCHES");
  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={pick("পার্টনার পেআউট", "Partner payouts")}
        description={pick(
          "প্রতি মাসের প্রথম মঙ্গলবার গত মাসের আয় পার্টনারের অ্যাকাউন্টে যায়। এখান থেকে ব্যাচ, অ্যাকাউন্ট যাচাই, কমিশন ও সময়সূচি দেখুন।",
          "Last month's earnings go out on the first Tuesday. Manage batches, account checks, commission and the schedule here.",
        )}
      />
      <TechnicianTabs
        label={pick("পাতার অংশ", "Page sections")}
        value={tab}
        onChange={setTab}
        tabs={[
          { key: "BATCHES", label: pick("পেআউট ব্যাচ", "Payout batches") },
          { key: "ACCOUNTS", label: pick("অ্যাকাউন্ট যাচাই", "Account checks") },
          { key: "RULES", label: pick("কমিশন", "Commission") },
          { key: "SETTINGS", label: pick("সেটিংস", "Settings") },
        ]}
      />
      {tab === "BATCHES" ? <BatchesTab /> : null}
      {tab === "ACCOUNTS" ? <AccountsTab /> : null}
      {tab === "RULES" ? <RulesTab /> : null}
      {tab === "SETTINGS" ? <SettingsTab /> : null}
    </div>
  );
}

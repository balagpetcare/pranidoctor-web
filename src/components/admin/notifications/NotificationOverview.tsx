"use client";

import { MessageSquareText, Radio } from "lucide-react";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { SmsAdminStatusSnapshot } from "@/lib/sms/service";
import { NotificationInbox } from "./NotificationInbox";

export function NotificationOverview({ snapshot }: { snapshot: SmsAdminStatusSnapshot }) {
  const { pick, lang } = useAdminI18n();
  const provider = snapshot.effectiveProvider === "local" ? pick("লোকাল লগ", "Local log")
    : snapshot.effectiveProvider === "noop" ? pick("প্রেরণ বন্ধ", "Disabled")
    : pick("HTTP প্রোভাইডার", "HTTP provider");
  return (
    <div className="m-0 w-full max-w-none p-0 space-y-6" lang={lang}>
      <AdminPageHeader className="mb-0" title={pick("নোটিফিকেশন ও এসএমএস", "Notifications and SMS")}
        description={pick("ইনবক্সের বার্তা, সংশ্লিষ্ট যাচাই এবং এসএমএস ব্যবস্থার অবস্থা দেখুন।", "Manage inbox messages, related reviews and SMS configuration status.")} />
      <NotificationInbox />
      <AdminFormSection title={<span className="flex items-center gap-2"><Radio size={19} aria-hidden />{pick("এসএমএস প্রোভাইডার", "SMS provider")}</span>}
        description={pick("কনফিগারেশনের নিরাপদ সারাংশ। গোপন কী, URL ও ওটিপি দেখানো হয় না।", "Safe configuration summary. Keys, URLs and OTPs are never displayed.")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminStatCard title={pick("সক্রিয় প্রেরণ পদ্ধতি", "Active transport")} value={provider}
            description={`NODE_ENV=${snapshot.nodeEnv}`} />
          <AdminStatCard title={pick("কনফিগার করা নাম", "Configured name")} value={snapshot.configuredProvider || "—"}
            description="SMS_PROVIDER" />
        </div>
        <div className="flex flex-wrap gap-2">
          <AdminBadge variant={snapshot.effectiveProvider === "http" && snapshot.httpCredentialsConfigured ? "success" : "info"}>{provider}</AdminBadge>
          {snapshot.httpIgnoredInNonProduction && <AdminBadge variant="warning">{pick("নন-প্রোডাকশনে লোকাল লগ", "Local log in non-production")}</AdminBadge>}
          {snapshot.unknownRawProvider && <AdminBadge variant="danger">{pick("অজানা প্রোভাইডার", "Unknown provider")}</AdminBadge>}
          {snapshot.effectiveProvider === "http" && !snapshot.httpCredentialsConfigured &&
            <AdminBadge variant="warning">{pick("ক্রেডেনশিয়াল অসম্পূর্ণ", "Credentials incomplete")}</AdminBadge>}
        </div>
        <p className="text-sm leading-relaxed text-[var(--pd-admin-muted)]">
          {snapshot.effectiveProvider === "local"
            ? pick("বার্তা সার্ভার লগে লেখা হয়। প্রকৃত এসএমএস পাঠানো হয় না।", "Messages are written to server logs. No SMS is sent.")
            : snapshot.effectiveProvider === "noop"
              ? pick("বাহ্যিক এসএমএস পাঠানো বন্ধ আছে।", "External SMS delivery is disabled.")
              : pick("HTTP প্রোভাইডারের কনফিগারেশন দেখানো হচ্ছে।", "HTTP provider configuration is shown.")}
        </p>
      </AdminFormSection>
      <AdminFormSection title={pick("এসএমএস ডেলিভারি লগ", "SMS delivery logs")}
        description={pick("বর্তমানে ডেলিভারি স্ট্যাটাস সংরক্ষিত হয় না।", "Delivery status is not currently persisted.")}>
        <AdminEmptyState icon={MessageSquareText} title={pick("সংরক্ষিত লগ নেই", "No stored delivery logs")}
          description={pick("লোকাল লগ বা প্রোভাইডারের ত্রুটির জন্য সার্ভার লগ দেখুন।", "Check server logs for local messages or provider errors.")} />
      </AdminFormSection>
    </div>
  );
}

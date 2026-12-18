"use client";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

export function TechnicianPageHeading({ mode }: { mode: "detail" | "edit" | "new" }) {
  const { pick } = useAdminI18n();
  const titles = {
    detail: pick("এআই টেকনিশিয়ান প্রোফাইল", "AI technician profile"),
    edit: pick("এআই টেকনিশিয়ান সম্পাদনা", "Edit AI technician"),
    new: pick("নতুন এআই টেকনিশিয়ান", "New AI technician"),
  };
  return <AdminPageHeader title={titles[mode]} description={mode === "detail"
    ? pick("পরিচয়, সেবার এলাকা ও যাচাইয়ের তথ্য দেখুন।", "Review identity, service areas and verification status.")
    : pick("অ্যাকাউন্ট, সেবা ফি ও কাজের এলাকা পরিচালনা করুন।", "Manage account details, service fees and coverage.")} />;
}

"use client";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

export function DoctorPageHeading({ mode }: { mode: "detail" | "edit" | "create"; doctorId?: string }) {
  const { pick, lang } = useAdminI18n();
  return <div className="space-y-4" lang={lang}>
    <AdminPageHeader title={mode === "create" ? pick("নতুন ডাক্তার", "New doctor") : mode === "detail" ? pick("ডাক্তার প্রোফাইল", "Doctor profile") : pick("ডাক্তার সম্পাদনা", "Edit doctor")}
      description={mode === "create" ? pick("ডাক্তারের তথ্য যোগ করুন। এরপর নথি ও কাজের ক্ষেত্র যাচাই করুন।", "Add the doctor, then review documents and practice areas.") : mode === "detail" ? pick("পরিচয়, সার্ভিস এলাকা ও বিভাগ দেখুন।", "Review identity, service areas and categories.") :
        pick("যোগাযোগ, পেশাগত তথ্য, ফি, এলাকা ও বিভাগ সম্পাদনা করুন।", "Edit contact details, credentials, fees, areas and categories.")} />
  </div>;
}

export function DoctorServiceReviewLinks() {
  const { pick } = useAdminI18n();
  return <div className="d-flex flex-wrap gap-2">
    <AdminActionButton href="/admin/service-media" variant="secondary">{pick("সেবার লেখা ও ছবি যাচাই", "Review service text and images")}</AdminActionButton>
    <AdminActionButton href="/admin/partner-media" variant="secondary">{pick("প্রোফাইল ছবি যাচাই", "Review profile photos")}</AdminActionButton>
  </div>;
}

"use client";

import { Eye, FileCheck, Pencil, Users } from "lucide-react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

type Props = { mode: "new"; technicianId?: undefined } | { mode: "detail" | "edit"; technicianId: string };

export function TechnicianPageHeading({ mode, technicianId }: Props) {
  const { pick } = useAdminI18n();
  const titles = {
    detail: pick("এআই টেকনিশিয়ান প্রোফাইল", "AI technician profile"),
    edit: pick("এআই টেকনিশিয়ান সম্পাদনা", "Edit AI technician"),
    new: pick("নতুন এআই টেকনিশিয়ান", "New AI technician"),
  };
  return (
    <AdminPageHeader
      title={titles[mode]}
      description={
        mode === "detail"
          ? pick("পরিচয়, সেবার এলাকা ও যাচাইয়ের তথ্য।", "Identity, service areas and verification.")
          : pick("অ্যাকাউন্ট, সেবা ফি ও কাজের এলাকা।", "Account, service fee and coverage.")
      }
      actions={
        <>
          <AdminActionButton href="/admin/ai-technicians" variant="secondary">
            <Users className="size-4" aria-hidden />
            {pick("তালিকা", "List")}
          </AdminActionButton>
          {mode === "edit" ? (
            <AdminActionButton href={`/admin/ai-technicians/${technicianId}`} variant="secondary">
              <Eye className="size-4" aria-hidden />
              {pick("প্রোফাইল দেখুন", "View profile")}
            </AdminActionButton>
          ) : null}
          {mode === "detail" ? (
            <>
              <AdminActionButton href={`/admin/partner-verifications/AI_TECHNICIAN/${technicianId}`} variant="secondary">
                <FileCheck className="size-4" aria-hidden />
                {pick("সেবা ও নথি", "Services and documents")}
              </AdminActionButton>
              <AdminActionButton href={`/admin/ai-technicians/${technicianId}/edit`}>
                <Pencil className="size-4" aria-hidden />
                {pick("সম্পাদনা", "Edit")}
              </AdminActionButton>
            </>
          ) : null}
        </>
      }
    />
  );
}

"use client";

import { AdminErrorState, type AdminErrorStateProps } from "@/components/admin-ui/AdminErrorState";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

export function DoctorErrorState(props: AdminErrorStateProps) {
  const { pick } = useAdminI18n();
  return <AdminErrorState {...props} title={props.title ?? pick("সমস্যা হয়েছে", "Something went wrong")}
    retryLabel={pick("আবার চেষ্টা করুন", "Try again")} />;
}

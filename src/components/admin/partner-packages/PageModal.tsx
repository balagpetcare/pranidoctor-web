"use client";

import type { ComponentProps } from "react";

import { AdminModal } from "@/components/admin-ui/AdminModal";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

/** AdminModal with the close button named in the admin's language. */
export function PageModal(props: Omit<ComponentProps<typeof AdminModal>, "closeLabel">) {
  const { pick } = useAdminI18n();
  return <AdminModal closeLabel={pick("বন্ধ করুন", "Close")} {...props} />;
}

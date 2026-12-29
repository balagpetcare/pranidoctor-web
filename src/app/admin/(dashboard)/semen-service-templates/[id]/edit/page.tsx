import type { Metadata } from "next";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

import { TemplateForm } from "@/components/admin/semen-template/TemplateForm";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("টেমপ্লেট সম্পাদনা", "Edit semen service template");
}

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return <TemplateForm mode="edit" templateId={id} />;
}

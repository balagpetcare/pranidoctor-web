import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";
import { adminGetSemenTemplate } from "@/lib/admin-semen/templates-service";

import { SemenServiceTemplateDetailView } from "@/components/admin/semen/SemenServiceTemplateDetailView";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("সিমেন টেমপ্লেট বিস্তারিত", "Semen service template detail");
}

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  const template = await adminGetSemenTemplate(id);
  if (!template) notFound();

  return <SemenServiceTemplateDetailView template={template} />;
}

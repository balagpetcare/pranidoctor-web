import { notFound } from "next/navigation";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { parseOrganizationTypeSlug } from "@/lib/portal/organization-types";

import { OrganizationsAdmin } from "@/components/admin/portal/OrganizationsAdmin";

/**
 * One organisation type's list — the sidebar's per-type "Organisations" entry.
 *
 * The list, the detail page and the access panel are the same components the unfiltered `/admin/organizations`
 * page uses; only the query the list starts with differs. The heading and its type-specific wording live in the
 * component, so the title follows the EN/BN switch with everything else on the page.
 */
export default async function Page({ params }: Readonly<{ params: Promise<{ type: string }> }>) {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);
  const { type: slug } = await params;
  const type = parseOrganizationTypeSlug(slug);
  if (!type) notFound();

  return <OrganizationsAdmin organizationType={type} />;
}

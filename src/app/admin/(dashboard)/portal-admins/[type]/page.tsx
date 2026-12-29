import { notFound, redirect } from "next/navigation";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { organizationTypeSlug, parseOrganizationTypeSlug } from "@/lib/portal/organization-types";

/**
 * The old per-type portal-admins route. Kept only so an existing bookmark or mail still lands somewhere useful: it
 * redirects to the consolidated `/admin/portal-admins` page with the type pre-selected in that page's filter.
 *
 * An unknown slug still 404s rather than falling through to the unfiltered list — a typo in a URL should not quietly
 * show every organisation's accounts.
 */
export default async function Page({ params }: Readonly<{ params: Promise<{ type: string }> }>) {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);
  const { type: slug } = await params;
  const type = parseOrganizationTypeSlug(slug);
  if (!type) notFound();

  redirect(`/admin/portal-admins?type=${organizationTypeSlug(type)}`);
}

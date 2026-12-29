import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { parseOrganizationTypeSlug } from "@/lib/portal/organization-types";

import { PortalUsersAdmin } from "@/components/admin/portal/PortalUsersAdmin";

/**
 * **Partner admin management** — the one page for every external portal account, whatever its organisation type.
 *
 * This replaces the four `<Type> — portal admins` pages the previous pass shipped. The three capabilities on a member
 * row (create an account with a password, set/reset a password, take over a session for support) do not differ by
 * organisation type, so four copies were four places for the same rule to drift.
 *
 * The type is a **filter inside this page**, not a route: `?type=medicine-company` narrows the list, the organisation
 * picker and the rows in one place. The old `/admin/portal-admins/<slug>` routes still resolve — they redirect here
 * with that filter pre-applied — so a bookmarked link or a mail keeps working.
 *
 * Pending invitations and the portal audit log are cross-type too, and sit under this same sidebar heading rather than
 * loose at the top of Portals; they keep their own pages and are linked from the foot of this one.
 */
export default async function Page({
  searchParams,
}: Readonly<{ searchParams: Promise<{ type?: string | string[] }> }>) {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);
  const { type: rawType } = await searchParams;
  const slug = Array.isArray(rawType) ? rawType[0] : rawType;
  const initialType = parseOrganizationTypeSlug(slug) ?? undefined;

  return <PortalUsersAdmin manage initialType={initialType} />;
}

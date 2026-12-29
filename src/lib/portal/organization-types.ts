/**
 * Organisation types as they appear in admin URLs.
 *
 * The admin sidebar links per organisation type (`/admin/organizations/type/<slug>`) instead of carrying a `?type=`
 * query parameter, because the sidebar's active-link resolution works on the pathname only — four items pointing at
 * the same path would light up together and a query string would never match at all.
 *
 * The consolidated `/admin/portal-admins` page is the one exception, and only because it is one sidebar entry: its type
 * is an in-page filter (`?type=<slug>`), and the old `/admin/portal-admins/<slug>` URLs redirect into it with that
 * filter applied, so this table still owns the slug ↔ enum mapping they need.
 *
 * The slug is derived from the enum name (lower case, `_` → `-`) rather than hand-mapped, so a new organisation type
 * needs no table here. `@/lib/portal/organization-types` is the single import for both the nav data and the pages.
 */
export const ADMIN_ORGANIZATION_TYPES = [
  "MEDICINE_COMPANY",
  "SEMEN_COMPANY",
  "REGULATOR",
  "GOVT_AUTHORITY",
] as const;

export type AdminOrganizationType = (typeof ADMIN_ORGANIZATION_TYPES)[number];

export function organizationTypeSlug(type: AdminOrganizationType): string {
  return type.toLowerCase().replace(/_/g, "-");
}

/** `null` for anything that is not one of the four known slugs, so a hand-typed URL is a 404 rather than a filter of nothing. */
export function parseOrganizationTypeSlug(slug: string | undefined): AdminOrganizationType | null {
  const wanted = (slug ?? "").trim().toLowerCase();
  return ADMIN_ORGANIZATION_TYPES.find((t) => organizationTypeSlug(t) === wanted) ?? null;
}

/** Bengali labels, matching `OrganizationsAdmin`'s `ORG_TYPES` so the two screens never disagree. */
export const ORGANIZATION_TYPE_LABEL_BN: Readonly<Record<AdminOrganizationType, string>> = {
  MEDICINE_COMPANY: "ওষুধ কোম্পানি",
  SEMEN_COMPANY: "সিমেন/ব্রিডিং কোম্পানি",
  REGULATOR: "ভেটেরিনারি কাউন্সিল (নিয়ন্ত্রক)",
  GOVT_AUTHORITY: "সরকারি কর্তৃপক্ষ",
};

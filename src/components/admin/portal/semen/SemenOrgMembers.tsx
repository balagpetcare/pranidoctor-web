"use client";

import { AccessControl } from "../AccessControl";

/**
 * The semen company tab's members view is the shared access component, not its own copy.
 *
 * It used to be a read-only table, which meant the one organisation type with presets had no way to resend an
 * invitation, end a session or send a reset link from the admin side. Now every organisation type is edited with the
 * same rules and the same buttons; the permission ceiling stays on this page's config tab, so `showCeiling` is off
 * here to keep one place to change it.
 */
export function SemenOrgMembers({ organizationId }: Readonly<{ organizationId: string }>) {
  return <AccessControl organizationId={organizationId} showCeiling={false} />;
}

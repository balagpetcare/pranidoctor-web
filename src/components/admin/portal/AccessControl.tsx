"use client";

import { Ban, KeyRound, LogOut, Mail, Pencil, RefreshCw, Search, UserCheck, UserPlus, UserX } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminActionModal, AdminField, adminFieldInput } from "@/components/admin-ui/AdminActionModal";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminStepUp } from "@/components/admin-ui/AdminStepUpGate";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { adminGet, adminPatch, adminPost, fmt } from "./api";
import {
  MemberAdminActions,
  PasswordReveal,
  type ActiveTakeoverRow,
  type IssuedCredentials,
} from "./MemberAdminActions";
import { memberStateLabel, memberStateVariant, orgRoleLabel, presetLabel } from "./portal-labels";

/**
 * Member and permission control for **every** external organisation type.
 *
 * This is the one component the super admin uses to see and change who works in a company, a regulator or a
 * government authority. It replaced the two divergent implementations (a three-role table on the generic page and a
 * semen-only tab), so a rule change lands everywhere at once.
 *
 * Every change happens in a dialog, never in the table: a row that grows an inline editor reflows the seven columns
 * beside it and loses the reader's place. The table stays a list to be read; the dialog is where something is changed,
 * and it is the only place that can say "this failed and here is why" without covering the row that failed.
 *
 * What it refuses, and why that refusal is the interesting part:
 *   - a permission this organisation type can never hold is listed as such instead of offered, because
 *     `TYPE_FORBIDDEN` in `portal-permissions.ts` silently strips it and a checkbox that saves to nothing is a lie;
 *   - deactivating or demoting the last active organisation admin answers 409, because an organisation with no admin
 *     cannot invite, cannot reset its own passwords and has to be rescued by support;
 *   - of the actions that can strand an organisation, suspend / deactivate / ceiling / password reset all require the
 *     operator to re-enter their own password (step-up) rather than just clicking twice.
 */
type MemberRow = {
  memberId: string;
  userId: string;
  email: string;
  orgRole: string;
  preset: string | null;
  presetLabelBn: string | null;
  presetLabelEn: string | null;
  extraPermissions: string[];
  deniedPermissions: string[];
  effectivePermissions: string[];
  isActive: boolean;
  acceptedAt: string | null;
  lastLoginAt: string | null;
  invitedAt: string;
  activeTakeover: ActiveTakeoverRow | null;
};

type InviteRow = {
  inviteId: string;
  email: string;
  orgRole: string;
  preset: string | null;
  expiresAt: string;
  createdAt: string;
  sendCount: number;
  lastSentAt: string | null;
  expired: boolean;
};

type PresetRow = { key: string; labelBn: string; labelEn: string; permissions: readonly string[] };

type AccessView = {
  organizationId: string;
  nameBn: string;
  nameEn: string;
  type: string;
  status: string;
  maxMembers: number;
  activeCount: number;
  activeAdminCount: number;
  permissionCeiling: string[];
  presets: PresetRow[];
  assignablePermissions: readonly string[];
  forbiddenPermissions: readonly string[];
  members: MemberRow[];
  invites: InviteRow[];
};

type Modal =
  | { kind: "invite" }
  | { kind: "create" }
  | { kind: "ceiling" }
  | { kind: "edit"; member: MemberRow }
  | { kind: "action"; member: MemberRow; action: MemberActionKind }
  | { kind: "invite-action"; invite: InviteRow; action: InviteActionKind };

const ROLES = ["ORG_ADMIN", "ORG_ANALYST", "ORG_VIEWER"] as const;

const MIN_REASON = 10;

const MEMBER_ACTIONS = {
  deactivate: {
    titleBn: "সদস্য নিষ্ক্রিয় করুন",
    titleEn: "Deactivate member",
    bodyBn: "সদস্যকে নিষ্ক্রিয় করা হবে এবং তার সব সেশন বন্ধ হবে।",
    bodyEn: "The member will be deactivated and all their sessions will end.",
    submitBn: "নিষ্ক্রিয় করুন",
    submitEn: "Deactivate",
    needsReason: true,
    danger: true,
  },
  activate: {
    titleBn: "সদস্য সক্রিয় করুন",
    titleEn: "Activate member",
    bodyBn: "সদস্যকে আবার সক্রিয় করা হবে এবং তিনি আবার সাইন-ইন করতে পারবেন।",
    bodyEn: "The member will be re-activated and can sign in again.",
    submitBn: "সক্রিয় করুন",
    submitEn: "Activate",
    needsReason: false,
    danger: false,
  },
  signout: {
    titleBn: "সব সেশন বন্ধ করুন",
    titleEn: "End every session",
    bodyBn: "সদস্যের সব পোর্টাল সেশন বন্ধ করা হবে; পাসওয়ার্ড অপরিবর্তিত থাকবে।",
    bodyEn: "All of the member's portal sessions will end; the password is unchanged.",
    submitBn: "সেশন বন্ধ করুন",
    submitEn: "End sessions",
    needsReason: true,
    danger: true,
  },
  reset: {
    titleBn: "পাসওয়ার্ড রিসেট লিংক পাঠান",
    titleEn: "Send a password reset link",
    bodyBn: "সদস্যকে পাসওয়ার্ড রিসেট লিংক ইমেইলে পাঠানো হবে।",
    bodyEn: "A password reset link will be emailed to the member.",
    submitBn: "লিংক পাঠান",
    submitEn: "Send link",
    needsReason: false,
    danger: false,
  },
} as const;

type MemberActionKind = keyof typeof MEMBER_ACTIONS;

const INVITE_ACTIONS = {
  resend: {
    titleBn: "আমন্ত্রণ আবার পাঠান",
    titleEn: "Resend invitation",
    bodyBn: "নতুন লিংক তৈরি হবে; আগের লিংকটি বাতিল হয়ে যাবে।",
    bodyEn: "A new link is issued and the old one stops working.",
    submitBn: "আবার পাঠান",
    submitEn: "Resend",
    danger: false,
  },
  revoke: {
    titleBn: "আমন্ত্রণ প্রত্যাহার করুন",
    titleEn: "Withdraw invitation",
    bodyBn: "ইমেইলে পাঠানো লিংকটি আর কাজ করবে না। আবার আমন্ত্রণ পাঠানো যাবে।",
    bodyEn: "The emailed link stops working. A new invitation can still be sent.",
    submitBn: "প্রত্যাহার করুন",
    submitEn: "Withdraw",
    danger: true,
  },
} as const;

type InviteActionKind = keyof typeof INVITE_ACTIONS;

/** `scope.view` → `scope`, so a long permission list reads as a few named groups. */
const permissionGroup = (permission: string): string => {
  const [head] = permission.split(".");
  return head || permission;
};

export function AccessControl({
  organizationId,
  showCeiling = true,
}: Readonly<{ organizationId: string; showCeiling?: boolean }>) {
  const { lang, pick, n } = useAdminI18n();
  const [view, setView] = useState<AccessView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [created, setCreated] = useState<IssuedCredentials | null>(null);
  const [modal, setModal] = useState<Modal | null>(null);
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState<"all" | "active" | "inactive" | "pending">("all");
  const stepUp = useAdminStepUp();

  const load = useCallback(async () => {
    setError(null);
    try {
      setView(await adminGet<AccessView>(`organizations/${organizationId}/access`));
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("সদস্য তালিকা লোড করা যায়নি।", "Could not load the member list."));
    }
  }, [organizationId, pick]);

  useEffect(() => {
    void load();
  }, [load]);

  /**
   * One step-up gate for the page. It rejects on a real failure so the dialog that fired it can show the message
   * inline, and re-loads the list after a success so the table cannot show what the operator just changed.
   */
  const stepUpRun = useCallback(
    async (label: string, fn: () => Promise<void>) => {
      setNote(null);
      setError(null);
      await stepUp.run(async () => {
        await fn();
        await load();
      }, label);
    },
    [stepUp, load],
  );

  const presets = useMemo(() => {
    const all = view?.presets ?? [];
    // Presets name semen-domain permission sets, so only that organisation type is offered them; every other type is
    // invited with a role plus explicit permissions. A preset the type cannot expand is refused by the backend anyway.
    return view?.type === "SEMEN_COMPANY" ? all : all.filter((p) => p.key === "OWNER");
  }, [view]);

  const members = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (view?.members ?? []).filter((member) => {
      if (q && !member.email.toLowerCase().includes(q)) return false;
      if (stateFilter === "active" && !member.isActive) return false;
      if (stateFilter === "inactive" && member.isActive) return false;
      if (stateFilter === "pending" && member.acceptedAt) return false;
      return true;
    });
  }, [view, search, stateFilter]);

  if (!view) {
    return error ? (
      <AdminToastNotice message={error} kind="error" />
    ) : (
      <p className="text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>
    );
  }

  const atLimit = view.activeCount >= view.maxMembers;
  const lastAdmin = view.activeAdminCount <= 1;
  const seatPercent = Math.min(100, Math.round((view.activeCount / Math.max(1, view.maxMembers)) * 100));
  const filtered = members.length !== view.members.length;

  return (
    <div className="space-y-4">
      <AdminToastNotice message={error} kind="error" />
      <AdminToastNotice message={note} kind="success" />

      <AdminCard
        title={pick("সদস্য ও অনুমতি", "Members and permissions")}
        subtitle={
          <span className="block space-y-2">
            <span className="block">
              {pick(
                `${n(view.activeCount)} সক্রিয় / সর্বোচ্চ ${n(view.maxMembers)} · প্রতিষ্ঠান-অ্যাডমিন ${n(view.activeAdminCount)}`,
                `${n(view.activeCount)} active of ${n(view.maxMembers)} seats · ${n(view.activeAdminCount)} organisation admins`,
              )}
            </span>
            <span className="block h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[var(--pd-admin-app-bg)]">
              <span
                className={cn("block h-full rounded-full", atLimit ? "bg-[#ef5f5f]" : "bg-[#ff6c2f]")}
                style={{ width: `${seatPercent}%` }}
              />
            </span>
          </span>
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <AdminActionButton
              variant="secondary"
              disabled={view.status !== "ACTIVE" || atLimit}
              onClick={() => setModal({ kind: "invite" })}
            >
              <UserPlus className="size-4" aria-hidden />
              {pick("আমন্ত্রণ", "Invite")}
            </AdminActionButton>
            <AdminActionButton
              disabled={view.status !== "ACTIVE" || atLimit}
              onClick={() => setModal({ kind: "create" })}
            >
              <KeyRound className="size-4" aria-hidden />
              {pick("অ্যাকাউন্ট তৈরি", "Create account")}
            </AdminActionButton>
          </div>
        }
        flush
      >
        <AdminTable
          caption={pick("সদস্য তালিকা", "Member list")}
          toolbar={
            <div className="flex flex-wrap items-center gap-3">
              <label className="relative flex-1 sm:max-w-xs">
                <span className="sr-only">{pick("ইমেইল দিয়ে খুঁজুন", "Search by email")}</span>
                <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[var(--pd-admin-muted)]" aria-hidden />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={pick("ইমেইল দিয়ে খুঁজুন", "Search by email")}
                  className={cn(adminFieldInput, "ps-9")}
                />
              </label>
              <select
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value as typeof stateFilter)}
                aria-label={pick("অবস্থা", "Status")}
                className={cn(adminFieldInput, "w-auto")}
              >
                <option value="all">{pick("সব সদস্য", "All members")}</option>
                <option value="active">{pick("সক্রিয়", "Active")}</option>
                <option value="inactive">{pick("নিষ্ক্রিয়", "Inactive")}</option>
                <option value="pending">{pick("আমন্ত্রণ গ্রহণ করেননি", "Invitation not accepted")}</option>
              </select>
              <span className="text-xs text-[var(--pd-admin-muted)]">
                {filtered
                  ? pick(`${n(members.length)} / ${n(view.members.length)} দেখানো হচ্ছে`, `${n(members.length)} of ${n(view.members.length)} shown`)
                  : pick(`${n(view.members.length)} সদস্য`, `${n(view.members.length)} members`)}
              </span>
              <AdminIconButton icon={RefreshCw} label={pick("রিফ্রেশ", "Refresh")} onClick={() => void load()} className="ms-auto" />
            </div>
          }
          headers={[
            pick("সদস্য", "Member"),
            pick("ভূমিকা", "Role"),
            pick("প্রিসেট", "Preset"),
            pick("অনুমতি", "Permissions"),
            pick("শেষ লগইন", "Last login"),
            pick("অবস্থা", "Status"),
            pick("কাজ", "Actions"),
          ]}
        >
          <tbody className="divide-y divide-[var(--pd-admin-border)]">
            {members.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-4">
                  <AdminEmptyState
                    title={
                      view.members.length === 0
                        ? pick("কোনো সদস্য নেই", "No members yet")
                        : pick("এই ফিল্টারে কেউ নেই", "Nobody matches this filter")
                    }
                    description={
                      view.members.length === 0
                        ? pick(
                            "উপরের ‘আমন্ত্রণ’ বা ‘অ্যাকাউন্ট তৈরি’ দিয়ে প্রথম সদস্য যোগ করুন।",
                            "Add the first member with Invite or Create account above.",
                          )
                        : pick("খোঁজ বা অবস্থা বদলে দেখুন।", "Change the search or the status filter.")
                    }
                  />
                </td>
              </tr>
            ) : (
              members.map((member) => (
                <MemberRowView
                  key={member.memberId}
                  member={member}
                  lastAdmin={lastAdmin}
                  atLimit={atLimit}
                  onEdit={() => setModal({ kind: "edit", member })}
                  onAction={(action) => setModal({ kind: "action", member, action })}
                  orgId={organizationId}
                  run={stepUpRun}
                />
              ))
            )}
          </tbody>
        </AdminTable>
        {atLimit ? (
          <p className="border-t border-[var(--pd-admin-border)] px-4 py-2 text-xs text-[#dc2626]">
            {pick(
              "সদস্য সীমা পূর্ণ। নতুন সদস্য যোগ করতে সীমা বাড়ান অথবা একজনকে নিষ্ক্রিয় করুন।",
              "The seat limit is full. Raise the limit or deactivate someone to add a member.",
            )}
          </p>
        ) : null}
      </AdminCard>

      {showCeiling ? (
        <AdminCard
          title={pick("অনুমতির সীমা (ceiling)", "Permission ceiling")}
          subtitle={pick(
            "সীমার বাইরের কোনো অনুমতি সদস্যকে দেওয়া গেলেও কার্যকর হবে না। সীমা বদলালে প্রতিষ্ঠানের সব সেশন বন্ধ হয়ে যায়।",
            "A permission outside the ceiling has no effect even if a member is granted it. Changing the ceiling ends every session in the organisation.",
          )}
          action={
            <AdminActionButton variant="secondary" onClick={() => setModal({ kind: "ceiling" })}>
              {pick("সীমা সম্পাদনা", "Edit ceiling")}
            </AdminActionButton>
          }
        >
          {view.permissionCeiling.length === 0 ? (
            <AdminBadge variant="success">{pick("কোনো সীমা নেই", "No ceiling")}</AdminBadge>
          ) : (
            <div className="flex flex-wrap gap-2">
              {view.permissionCeiling.map((permission) => (
                <AdminBadge key={permission} variant="info">
                  <span className="font-mono">{permission}</span>
                </AdminBadge>
              ))}
            </div>
          )}
        </AdminCard>
      ) : null}

      <AdminCard
        title={pick("অপেক্ষমাণ আমন্ত্রণ", "Pending invitations")}
        subtitle={pick(
          "আবার পাঠালে আগের লিংকটি বাতিল হয়ে নতুন লিংক যায়; প্রত্যাহার করলে ইমেইলের লিংকটি আর কাজ করে না।",
          "Resending cancels the old link and issues a new one; withdrawing stops the emailed link from working.",
        )}
        flush
      >
        {view.invites.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={pick("কোনো অপেক্ষমাণ আমন্ত্রণ নেই", "No pending invitations")}
              description={pick(
                "‘আমন্ত্রণ’ বোতাম দিয়ে নতুন আমন্ত্রণ পাঠানো যায়।",
                "Send a new invitation with the Invite button above.",
              )}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("অপেক্ষমাণ আমন্ত্রণ", "Pending invitations")}
            headers={[
              pick("ইমেইল", "Email"),
              pick("ভূমিকা / প্রিসেট", "Role / preset"),
              pick("মেয়াদ", "Expires"),
              pick("পাঠানো হয়েছে", "Sent"),
              pick("কাজ", "Actions"),
            ]}
            rows={view.invites.map((invite) => [
              <span key="email" className="font-medium">
                {invite.email}
              </span>,
              <span key="role">{presetLabel(invite.preset, null, null, lang) ?? orgRoleLabel(invite.orgRole, lang)}</span>,
              <span key="expiry" className="flex flex-wrap items-center gap-2 whitespace-nowrap">
                {fmt(invite.expiresAt, lang)}
                <AdminBadge variant={invite.expired ? "danger" : "warning"}>
                  {invite.expired ? pick("মেয়াদোত্তীর্ণ", "Expired") : pick("অপেক্ষমাণ", "Pending")}
                </AdminBadge>
              </span>,
              <span key="sent" className="text-xs">
                {pick(`${n(invite.sendCount)} বার`, `${n(invite.sendCount)} times`)}
              </span>,
              <AdminRowActions key="actions">
                <AdminIconButton
                  icon={Mail}
                  label={pick("আবার পাঠান", "Resend")}
                  tone="info"
                  onClick={() => setModal({ kind: "invite-action", invite, action: "resend" })}
                />
                <AdminIconButton
                  icon={Ban}
                  label={pick("প্রত্যাহার", "Withdraw")}
                  tone="danger"
                  onClick={() => setModal({ kind: "invite-action", invite, action: "revoke" })}
                />
              </AdminRowActions>,
            ])}
          />
        )}
      </AdminCard>

      {modal?.kind === "invite" ? (
        <InviteModal
          status={view.status}
          atLimit={atLimit}
          presets={presets}
          onClose={() => setModal(null)}
          onSubmit={async (draft) => {
            await stepUpRun(
              pick(
                "এই ঠিকানায় প্রতিষ্ঠানের প্রবেশাধিকারসহ আমন্ত্রণ পাঠানো হবে।",
                "An invitation with access to this organisation will be sent to this address.",
              ),
              async () => {
                await adminPost(`organizations/${organizationId}/access/invite`, {
                  email: draft.email,
                  orgRole: draft.orgRole,
                  ...(draft.preset ? { preset: draft.preset } : {}),
                });
                setNote(pick(`${draft.email} কে আমন্ত্রণ পাঠানো হয়েছে।`, `Invitation sent to ${draft.email}.`));
              },
            );
            setModal(null);
          }}
        />
      ) : null}

      {modal?.kind === "create" ? (
        <CreateAccountModal
          status={view.status}
          atLimit={atLimit}
          presets={presets}
          onClose={() => setModal(null)}
          onSubmit={async (draft) => {
            await stepUpRun(
              pick(
                "এই ইমেইলে পোর্টাল অ্যাকাউন্ট তৈরি হবে এবং সঙ্গে সঙ্গে সক্রিয় হবে।",
                "A portal account will be created for this email and activated immediately.",
              ),
              async () => {
                const result = await adminPost<IssuedCredentials & { userId: string }>(
                  `organizations/${organizationId}/access/members`,
                  {
                    email: draft.email,
                    orgRole: draft.orgRole,
                    ...(draft.preset ? { preset: draft.preset } : {}),
                    ...(draft.password.trim() ? { password: draft.password } : {}),
                    sendEmail: draft.sendEmail,
                    reason: draft.reason.trim(),
                  },
                );
                setCreated(result);
              },
            );
            setModal(null);
          }}
        />
      ) : null}

      {modal?.kind === "edit" ? (
        <EditMemberModal
          member={modal.member}
          presets={presets}
          assignable={view.assignablePermissions}
          forbidden={view.forbiddenPermissions}
          lastAdmin={lastAdmin}
          onClose={() => setModal(null)}
          onSubmit={async (draft) => {
            await stepUpRun(
              pick(
                "সদস্যের ভূমিকা ও অনুমতি সংরক্ষণ করা হবে; তার চলতি সেশন বন্ধ হবে।",
                "The member's role and permissions will be saved and their running session will end.",
              ),
              async () => {
                await adminPatch(`organizations/${organizationId}/access/members/${modal.member.memberId}`, draft);
                setNote(pick("সদস্যের অনুমতি সংরক্ষণ করা হয়েছে।", "The member's access has been saved."));
              },
            );
            setModal(null);
          }}
        />
      ) : null}

      {modal?.kind === "action" ? (
        <MemberActionModal
          member={modal.member}
          action={modal.action}
          onClose={() => setModal(null)}
          onSubmit={async (reason) => {
            const spec = MEMBER_ACTIONS[modal.action];
            await stepUpRun(pick(spec.titleBn, spec.titleEn), async () => {
              const base = `organizations/${organizationId}/access/members/${modal.member.memberId}`;
              if (modal.action === "deactivate") await adminPost(`${base}/deactivate`, { reason });
              else if (modal.action === "activate") await adminPost(`${base}/activate`, {});
              else if (modal.action === "signout") await adminPost(`${base}/sessions`, { reason });
              else await adminPost(`${base}/reset-password`, {});
              setNote(
                modal.action === "deactivate"
                  ? pick("সদস্য নিষ্ক্রিয় করা হয়েছে।", "The member has been deactivated.")
                  : modal.action === "activate"
                    ? pick("সদস্য আবার সক্রিয়।", "The member is active again.")
                    : modal.action === "signout"
                      ? pick("সব সেশন বন্ধ করা হয়েছে।", "All sessions ended.")
                      : pick("রিসেট লিংক পাঠানো হয়েছে।", "Reset link sent."),
              );
            });
            setModal(null);
          }}
        />
      ) : null}

      {modal?.kind === "invite-action" ? (
        <InviteActionModal
          invite={modal.invite}
          action={modal.action}
          onClose={() => setModal(null)}
          onSubmit={async (reason) => {
            const spec = INVITE_ACTIONS[modal.action];
            await stepUpRun(pick(spec.titleBn, spec.titleEn), async () => {
              const base = `organizations/${organizationId}/access/invites/${modal.invite.inviteId}`;
              await adminPost(modal.action === "resend" ? `${base}/resend` : `${base}/revoke`, { reason });
              setNote(
                modal.action === "resend"
                  ? pick("আমন্ত্রণ আবার পাঠানো হয়েছে।", "Invitation resent.")
                  : pick("আমন্ত্রণ প্রত্যাহার করা হয়েছে।", "Invitation withdrawn."),
              );
            });
            setModal(null);
          }}
        />
      ) : null}

      {modal?.kind === "ceiling" ? (
        <CeilingModal
          current={view.permissionCeiling}
          assignable={view.assignablePermissions}
          forbidden={view.forbiddenPermissions}
          onClose={() => setModal(null)}
          onSubmit={async (ceiling, reason) => {
            await stepUpRun(
              pick(
                "প্রতিষ্ঠানের অনুমতির সীমা বদলানো হবে এবং সব সদস্যের সেশন বন্ধ হবে।",
                "The organisation's permission ceiling will change and every member session will end.",
              ),
              async () => {
                await adminPatch(`organizations/${organizationId}/access/ceiling`, {
                  permissionCeiling: ceiling,
                  reason,
                });
                setNote(
                  pick("সীমা সংরক্ষণ করা হয়েছে; সব সেশন বন্ধ হয়েছে।", "Ceiling saved; every session has ended."),
                );
              },
            );
            setModal(null);
          }}
        />
      ) : null}

      {created ? (
        <AdminActionModal
          title={pick("পাসওয়ার্ড তৈরি হয়েছে", "Password created")}
          description={pick(
            "এটি আর দেখানো হবে না — এখনই কপি করে সদস্যকে দিন।",
            "This will not be shown again — copy it now and pass it on.",
          )}
          cancelLabel={pick("বন্ধ করুন", "Close")}
          closeLabel={pick("বন্ধ করুন", "Close")}
          submitLabel={pick("বুঝেছি", "Done")}
          onClose={() => setCreated(null)}
          onSubmit={async () => setCreated(null)}
        >
          <PasswordReveal credentials={created} onDismiss={() => setCreated(null)} />
        </AdminActionModal>
      ) : null}

      {stepUp.dialog}
    </div>
  );
}

function MemberRowView({
  orgId,
  member,
  lastAdmin,
  atLimit,
  onEdit,
  onAction,
  run,
}: Readonly<{
  orgId: string;
  member: MemberRow;
  lastAdmin: boolean;
  atLimit: boolean;
  onEdit: () => void;
  onAction: (action: MemberActionKind) => void;
  run: (label: string, fn: () => Promise<void>) => Promise<void>;
}>) {
  const { lang, pick, n } = useAdminI18n();
  const isLastActiveAdmin = member.isActive && member.orgRole === "ORG_ADMIN" && lastAdmin;

  return (
    <tr className="align-top">
      <td className="px-4 py-3">
        <span className="font-medium">{member.email}</span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5">
          {!member.acceptedAt ? (
            <AdminBadge variant="warning">{pick("আমন্ত্রণ গ্রহণ করেননি", "Invitation not accepted")}</AdminBadge>
          ) : null}
          {member.activeTakeover ? (
            <AdminBadge variant="info">{pick("অ্যাডমিন সেশন চালু", "Admin session active")}</AdminBadge>
          ) : null}
          {isLastActiveAdmin ? (
            <AdminBadge variant="danger">{pick("শেষ সক্রিয় অ্যাডমিন", "Last active admin")}</AdminBadge>
          ) : null}
        </span>
      </td>
      <td className="px-4 py-3">{orgRoleLabel(member.orgRole, lang)}</td>
      <td className="px-4 py-3 text-xs">
        {presetLabel(member.preset, member.presetLabelBn, member.presetLabelEn, lang) ??
          pick("প্রিসেট ছাড়া", "No preset")}
      </td>
      <td className="px-4 py-3 text-xs">
        <span title={member.effectivePermissions.join(", ")}>
          {pick(
            `${n(member.effectivePermissions.length)} টি কার্যকর`,
            `${n(member.effectivePermissions.length)} effective`,
          )}
        </span>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-xs">{fmt(member.lastLoginAt, lang)}</td>
      <td className="px-4 py-3">
        <AdminBadge variant={memberStateVariant(member.isActive)}>{memberStateLabel(member.isActive, lang)}</AdminBadge>
      </td>
      <td className="px-4 py-3">
        <AdminRowActions>
          <AdminIconButton icon={Pencil} label={pick("সম্পাদনা", "Edit")} tone="primary" onClick={onEdit} />
          <AdminIconButton
            icon={member.isActive ? UserX : UserCheck}
            label={member.isActive ? pick("নিষ্ক্রিয় করুন", "Deactivate") : pick("সক্রিয় করুন", "Activate")}
            tone={member.isActive ? "danger" : "success"}
            disabled={member.isActive ? isLastActiveAdmin : atLimit}
            onClick={() => onAction(member.isActive ? "deactivate" : "activate")}
          />
          <AdminIconButton
            icon={LogOut}
            label={pick("সব সেশন বন্ধ", "Sign out")}
            tone="warning"
            onClick={() => onAction("signout")}
          />
          <AdminIconButton
            icon={Mail}
            label={pick("রিসেট লিংক", "Reset link")}
            disabled={!member.isActive}
            onClick={() => onAction("reset")}
          />
          <MemberAdminActions
            orgId={orgId}
            memberId={member.memberId}
            email={member.email}
            isActive={member.isActive}
            takeover={member.activeTakeover}
            run={run}
          />
        </AdminRowActions>
      </td>
    </tr>
  );
}

/** Shared reason box: the audit log wants a sentence, not a word, so the same floor is applied everywhere. */
function ReasonField({
  value,
  onChange,
  label,
  hint,
  autoFocus,
}: Readonly<{ value: string; onChange: (v: string) => void; label: string; hint?: string; autoFocus?: boolean }>) {
  const id = useId();
  return (
    <AdminField label={label} hint={hint} htmlFor={id}>
      <textarea
        id={id}
        className={cn(adminFieldInput, "h-24 resize-y")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        minLength={MIN_REASON}
        autoFocus={autoFocus}
      />
    </AdminField>
  );
}

function InviteModal({
  status,
  atLimit,
  presets,
  onClose,
  onSubmit,
}: Readonly<{
  status: string;
  atLimit: boolean;
  presets: PresetRow[];
  onClose: () => void;
  onSubmit: (draft: { email: string; orgRole: string; preset: string }) => Promise<void>;
}>) {
  const { lang, pick } = useAdminI18n();
  const [email, setEmail] = useState("");
  const [orgRole, setOrgRole] = useState<string>("ORG_VIEWER");
  const [preset, setPreset] = useState("");
  const blocked = status !== "ACTIVE" || atLimit;

  return (
    <AdminActionModal
      title={pick("সদস্য আমন্ত্রণ", "Invite a member")}
      description={pick(
        "আমন্ত্রণ লিংক ইমেইলে যায়; গ্রহণ করার আগে সদস্য তালিকায় ‘আমন্ত্রণ গ্রহণ করেননি’ হিসেবে থাকে।",
        "The invitation link is emailed; until it is accepted the member is listed as not yet accepted.",
      )}
      closeLabel={pick("বন্ধ করুন", "Close")}
      cancelLabel={pick("বাতিল", "Cancel")}
      submitLabel={pick("আমন্ত্রণ পাঠান", "Send invitation")}
      submitBusyLabel={pick("পাঠানো হচ্ছে…", "Sending…")}
      submitDisabled={blocked}
      onClose={onClose}
      onSubmit={() => onSubmit({ email: email.trim(), orgRole, preset })}
      footerNote={
        atLimit
          ? pick("সদস্য সীমা পূর্ণ।", "The seat limit is full.")
          : status !== "ACTIVE"
            ? pick("প্রতিষ্ঠান সক্রিয় নয়।", "The organisation is not active.")
            : undefined
      }
    >
      <AdminField label={pick("ইমেইল", "Email")} htmlFor="pd-invite-email">
        <input
          id="pd-invite-email"
          type="email"
          required
          autoFocus
          autoComplete="off"
          className={adminFieldInput}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </AdminField>
      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label={pick("ভূমিকা", "Role")} htmlFor="pd-invite-role">
          <select
            id="pd-invite-role"
            className={adminFieldInput}
            value={orgRole}
            onChange={(e) => setOrgRole(e.target.value)}
          >
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {orgRoleLabel(role, lang)}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField
          label={pick("প্রিসেট (ঐচ্ছিক)", "Preset (optional)")}
          htmlFor="pd-invite-preset"
          hint={pick("প্রিসেট বাছলে অনুমতির তালিকা আর দিতে হয় না।", "A preset replaces the permission list.")}
        >
          <select
            id="pd-invite-preset"
            className={adminFieldInput}
            value={preset}
            onChange={(e) => setPreset(e.target.value)}
          >
            <option value="">{pick("প্রিসেট ছাড়া", "No preset")}</option>
            {presets.map((row) => (
              <option key={row.key} value={row.key}>
                {lang === "bn" ? row.labelBn : row.labelEn}
              </option>
            ))}
          </select>
        </AdminField>
      </div>
    </AdminActionModal>
  );
}

function CreateAccountModal({
  status,
  atLimit,
  presets,
  onClose,
  onSubmit,
}: Readonly<{
  status: string;
  atLimit: boolean;
  presets: PresetRow[];
  onClose: () => void;
  onSubmit: (draft: {
    email: string;
    orgRole: string;
    preset: string;
    password: string;
    reason: string;
    sendEmail: boolean;
  }) => Promise<void>;
}>) {
  const { lang, pick } = useAdminI18n();
  const [email, setEmail] = useState("");
  const [orgRole, setOrgRole] = useState("ORG_ADMIN");
  const [preset, setPreset] = useState("");
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [sendEmail, setSendEmail] = useState(false);
  const blocked = status !== "ACTIVE" || atLimit;

  return (
    <AdminActionModal
      size="lg"
      title={pick("সরাসরি পোর্টাল অ্যাকাউন্ট", "Direct portal account")}
      description={pick(
        "আমন্ত্রণের অপেক্ষা ছাড়াই অ্যাকাউন্ট তৈরি হয় এবং সঙ্গে সঙ্গে সাইন-ইন করা যায়। পাসওয়ার্ড একবারই দেখানো হবে — কোথাও সংরক্ষণ হয় না।",
        "The account is created without waiting for an invitation and can sign in immediately. The password is shown once — it is not stored anywhere.",
      )}
      closeLabel={pick("বন্ধ করুন", "Close")}
      cancelLabel={pick("বাতিল", "Cancel")}
      submitLabel={pick("অ্যাকাউন্ট তৈরি করুন", "Create account")}
      submitBusyLabel={pick("তৈরি হচ্ছে…", "Creating…")}
      submitDisabled={blocked}
      onClose={onClose}
      onSubmit={() => onSubmit({ email: email.trim(), orgRole, preset, password, reason, sendEmail })}
      footerNote={atLimit ? pick("সদস্য সীমা পূর্ণ।", "The seat limit is full.") : undefined}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label={pick("ইমেইল", "Email")} htmlFor="pd-create-email">
          <input
            id="pd-create-email"
            type="email"
            required
            autoFocus
            autoComplete="off"
            className={adminFieldInput}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </AdminField>
        <AdminField label={pick("ভূমিকা", "Role")} htmlFor="pd-create-role">
          <select
            id="pd-create-role"
            className={adminFieldInput}
            value={orgRole}
            onChange={(e) => setOrgRole(e.target.value)}
          >
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {orgRoleLabel(role, lang)}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label={pick("প্রিসেট (ঐচ্ছিক)", "Preset (optional)")} htmlFor="pd-create-preset">
          <select
            id="pd-create-preset"
            className={adminFieldInput}
            value={preset}
            onChange={(e) => setPreset(e.target.value)}
          >
            <option value="">{pick("প্রিসেট ছাড়া", "No preset")}</option>
            {presets.map((row) => (
              <option key={row.key} value={row.key}>
                {lang === "bn" ? row.labelBn : row.labelEn}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField
          label={pick("পাসওয়ার্ড", "Password")}
          htmlFor="pd-create-password"
          hint={pick(
            "খালি রাখলে সার্ভার তৈরি করবে — কমপক্ষে ১০ অক্ষর।",
            "Leave blank and the server generates one — at least 10 characters.",
          )}
        >
          <input
            id="pd-create-password"
            type="text"
            autoComplete="new-password"
            className={adminFieldInput}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </AdminField>
      </div>
      <AdminField
        label={pick("কারণ (কমপক্ষে ১০ অক্ষর)", "Reason (at least 10 characters)")}
        htmlFor="pd-create-reason"
        hint={pick("অডিট লগে লেখা হবে।", "Written to the audit log.")}
      >
        <input
          id="pd-create-reason"
          type="text"
          required
          minLength={MIN_REASON}
          className={adminFieldInput}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </AdminField>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} />
        {pick("ইমেইলেও পাঠান", "Email it too")}
      </label>
    </AdminActionModal>
  );
}

function EditMemberModal({
  member,
  presets,
  assignable,
  forbidden,
  lastAdmin,
  onClose,
  onSubmit,
}: Readonly<{
  member: MemberRow;
  presets: PresetRow[];
  assignable: readonly string[];
  forbidden: readonly string[];
  lastAdmin: boolean;
  onClose: () => void;
  onSubmit: (draft: {
    orgRole: string;
    preset: string;
    extraPermissions: string[];
    deniedPermissions: string[];
  }) => Promise<void>;
}>) {
  const { lang, pick, n } = useAdminI18n();
  const [orgRole, setOrgRole] = useState(member.orgRole);
  const [preset, setPreset] = useState(member.preset ?? "");
  const [extra, setExtra] = useState<string[]>(member.extraPermissions);
  const [denied, setDenied] = useState<string[]>(member.deniedPermissions);

  const granted = new Set([...extra]);
  const isLastAdmin = member.isActive && member.orgRole === "ORG_ADMIN" && lastAdmin;

  const toggle = (permission: string, on: boolean) => {
    if (on) {
      setExtra([...new Set([...extra, permission])]);
      setDenied(denied.filter((p) => p !== permission));
    } else {
      setDenied([...new Set([...denied, permission])]);
      setExtra(extra.filter((p) => p !== permission));
    }
  };

  const groups = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const permission of assignable) {
      const key = permissionGroup(permission);
      map.set(key, [...(map.get(key) ?? []), permission]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [assignable]);

  return (
    <AdminActionModal
      size="xl"
      title={member.email}
      description={pick(
        "ভূমিকা, প্রিসেট ও আলাদা অনুমতি। সংরক্ষণ করলে সদস্যের চলতি সেশন বন্ধ হবে।",
        "Role, preset and individual permissions. Saving ends the member's running session.",
      )}
      closeLabel={pick("বন্ধ করুন", "Close")}
      cancelLabel={pick("বাতিল", "Cancel")}
      submitLabel={pick("সংরক্ষণ করুন", "Save changes")}
      submitBusyLabel={pick("সংরক্ষণ হচ্ছে…", "Saving…")}
      onClose={onClose}
      onSubmit={() => onSubmit({ orgRole, preset, extraPermissions: extra, deniedPermissions: denied })}
      footerNote={
        isLastAdmin ? pick("শেষ সক্রিয় অ্যাডমিন — ভূমিকা বদলালে ৪০৯ আসবে।", "Last active admin — demoting answers 409.") : undefined
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label={pick("ভূমিকা", "Role")} htmlFor="pd-edit-role">
          <select
            id="pd-edit-role"
            className={adminFieldInput}
            value={orgRole}
            onChange={(e) => setOrgRole(e.target.value)}
          >
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {orgRoleLabel(role, lang)}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField
          label={pick("প্রিসেট", "Preset")}
          htmlFor="pd-edit-preset"
          hint={pick("প্রিসেট বাছলে আলাদা অনুমতির তালিকা উপেক্ষিত হয়।", "A preset overrides the individual permissions below.")}
        >
          <select
            id="pd-edit-preset"
            className={adminFieldInput}
            value={preset}
            onChange={(e) => setPreset(e.target.value)}
          >
            <option value="">{pick("প্রিসেট ছাড়া", "No preset")}</option>
            {presets.map((row) => (
              <option key={row.key} value={row.key}>
                {lang === "bn" ? row.labelBn : row.labelEn}
              </option>
            ))}
          </select>
        </AdminField>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-medium">{pick("আলাদা অনুমতি", "Individual permissions")}</p>
          <p className="text-xs text-[var(--pd-admin-muted)]">
            {pick(`${n(granted.size)} টি দেওয়া`, `${n(granted.size)} granted`)}
            {member.effectivePermissions.length !== granted.size
              ? pick(
                  ` · এখন কার্যকর ${n(member.effectivePermissions.length)}`,
                  ` · effective now ${n(member.effectivePermissions.length)}`,
                )
              : ""}
          </p>
        </div>
        <div className="grid max-h-72 gap-4 overflow-y-auto rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] p-3 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map(([group, permissions]) => (
            <fieldset key={group}>
              <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--pd-admin-muted)]">
                {group}
              </legend>
              <div className="space-y-1.5">
                {permissions.map((permission) => (
                  <label key={permission} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={granted.has(permission)}
                      onChange={(e) => toggle(permission, e.target.checked)}
                    />
                    <code>{permission}</code>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        {forbidden.length > 0 ? (
          <p className="text-xs text-[var(--pd-admin-muted)]">
            {pick("এই প্রতিষ্ঠান ধরনে কখনোই দেওয়া যায় না:", "Never grantable for this organisation type:")}{" "}
            <span className="font-mono">{forbidden.join(", ")}</span>
          </p>
        ) : null}
        <p className="text-xs text-[var(--pd-admin-muted)]">
          {pick(
            "সিলিংয়ের বাইরের অনুমতি দেওয়া গেলেও কার্যকর হবে না।",
            "A permission outside the ceiling has no effect even when granted here.",
          )}
        </p>
      </div>
    </AdminActionModal>
  );
}

function MemberActionModal({
  member,
  action,
  onClose,
  onSubmit,
}: Readonly<{
  member: MemberRow;
  action: MemberActionKind;
  onClose: () => void;
  onSubmit: (reason: string) => Promise<void>;
}>) {
  const { pick } = useAdminI18n();
  const spec = MEMBER_ACTIONS[action];
  const [reason, setReason] = useState("");

  return (
    <AdminActionModal
      size="sm"
      title={pick(spec.titleBn, spec.titleEn)}
      description={member.email}
      danger={spec.danger}
      closeLabel={pick("বন্ধ করুন", "Close")}
      cancelLabel={pick("বাতিল", "Cancel")}
      submitLabel={pick(spec.submitBn, spec.submitEn)}
      submitBusyLabel={pick("অপেক্ষা করুন…", "Working…")}
      submitDisabled={spec.needsReason && reason.trim().length < MIN_REASON}
      onClose={onClose}
      onSubmit={() => onSubmit(reason.trim())}
    >
      <p className="text-sm text-[var(--pd-admin-app-fg)]">{pick(spec.bodyBn, spec.bodyEn)}</p>
      {spec.needsReason ? (
        <ReasonField
          value={reason}
          onChange={setReason}
          autoFocus
          label={pick("কারণ", "Reason")}
          hint={pick("কমপক্ষে ১০ অক্ষর; অডিট লগে লেখা হবে।", "At least 10 characters; written to the audit log.")}
        />
      ) : null}
    </AdminActionModal>
  );
}

function InviteActionModal({
  invite,
  action,
  onClose,
  onSubmit,
}: Readonly<{
  invite: InviteRow;
  action: InviteActionKind;
  onClose: () => void;
  onSubmit: (reason: string) => Promise<void>;
}>) {
  const { pick } = useAdminI18n();
  const spec = INVITE_ACTIONS[action];
  const [reason, setReason] = useState("");

  return (
    <AdminActionModal
      size="sm"
      title={pick(spec.titleBn, spec.titleEn)}
      description={invite.email}
      danger={spec.danger}
      closeLabel={pick("বন্ধ করুন", "Close")}
      cancelLabel={pick("বাতিল", "Cancel")}
      submitLabel={pick(spec.submitBn, spec.submitEn)}
      submitBusyLabel={pick("অপেক্ষা করুন…", "Working…")}
      submitDisabled={reason.trim().length < MIN_REASON}
      onClose={onClose}
      onSubmit={() => onSubmit(reason.trim())}
    >
      <p className="text-sm text-[var(--pd-admin-app-fg)]">{pick(spec.bodyBn, spec.bodyEn)}</p>
      <ReasonField
        value={reason}
        onChange={setReason}
        autoFocus
        label={pick("কারণ", "Reason")}
        hint={pick("কমপক্ষে ১০ অক্ষর; অডিট লগে লেখা হবে।", "At least 10 characters; written to the audit log.")}
      />
    </AdminActionModal>
  );
}

function CeilingModal({
  current,
  assignable,
  forbidden,
  onClose,
  onSubmit,
}: Readonly<{
  current: string[];
  assignable: readonly string[];
  forbidden: readonly string[];
  onClose: () => void;
  onSubmit: (ceiling: string[], reason: string) => Promise<void>;
}>) {
  const { pick, n } = useAdminI18n();
  const [draft, setDraft] = useState<string[]>(current);
  const [reason, setReason] = useState("");
  const empty = draft.length === 0;

  const groups = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const permission of assignable) {
      const key = permissionGroup(permission);
      map.set(key, [...(map.get(key) ?? []), permission]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [assignable]);

  return (
    <AdminActionModal
      size="lg"
      title={pick("অনুমতির সীমা", "Permission ceiling")}
      description={pick(
        "সীমার বাইরের অনুমতি কোনো সদস্যের ক্ষেত্রে কার্যকর হবে না। খালি রাখলে সীমা প্রযোজ্য হয় না।",
        "No member can hold a permission outside this list. Leave everything unchecked and no ceiling applies.",
      )}
      closeLabel={pick("বন্ধ করুন", "Close")}
      cancelLabel={pick("বাতিল", "Cancel")}
      submitLabel={pick("সীমা সংরক্ষণ করুন", "Save ceiling")}
      submitBusyLabel={pick("সংরক্ষণ হচ্ছে…", "Saving…")}
      danger
      submitDisabled={reason.trim().length < MIN_REASON}
      onClose={onClose}
      onSubmit={() => onSubmit(draft, reason.trim())}
      footerNote={pick("সংরক্ষণ করলে সব সদস্যের সেশন বন্ধ হবে।", "Saving ends every member session.")}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <AdminBadge variant={empty ? "success" : "info"}>
            {empty ? pick("কোনো সীমা নেই", "No ceiling") : pick(`${n(draft.length)} টি অনুমতি`, `${n(draft.length)} permissions`)}
          </AdminBadge>
          {!empty ? (
            <button
              type="button"
              className="text-xs text-[var(--pd-admin-muted)] underline"
              onClick={() => setDraft(current)}
            >
              {pick("আগের অবস্থায় ফিরুন", "Reset")}
            </button>
          ) : null}
        </div>
        <div className="grid max-h-64 gap-4 overflow-y-auto rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] p-3 sm:grid-cols-2">
          {groups.map(([group, permissions]) => (
            <fieldset key={group}>
              <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--pd-admin-muted)]">
                {group}
              </legend>
              <div className="space-y-1.5">
                {permissions.map((permission) => (
                  <label key={permission} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={draft.includes(permission)}
                      onChange={(e) =>
                        setDraft((value) =>
                          e.target.checked ? [...new Set([...value, permission])] : value.filter((p) => p !== permission),
                        )
                      }
                    />
                    <code>{permission}</code>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        {forbidden.length > 0 ? (
          <p className="text-xs text-[var(--pd-admin-muted)]">
            {pick("এই প্রতিষ্ঠান ধরনে কখনোই দেওয়া যায় না:", "Never grantable for this organisation type:")}{" "}
            <span className="font-mono">{forbidden.join(", ")}</span>
          </p>
        ) : null}
      </div>
      <ReasonField
        value={reason}
        onChange={setReason}
        label={pick("কারণ", "Reason")}
        hint={pick("কমপক্ষে ১০ অক্ষর; অডিট লগে লেখা হবে।", "At least 10 characters; written to the audit log.")}
      />
    </AdminActionModal>
  );
}

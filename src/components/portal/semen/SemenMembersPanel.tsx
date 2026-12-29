"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { semenApi, type MembersView } from "@/lib/portal/semen-api";

import { usePortalPermission } from "./SemenPageFrame";
import {
  ActionLink,
  Alert,
  Card,
  Field,
  Notice,
  PageHeader,
  StatusPill,
  Table,
  fmtDateTime,
  inputClass,
  selectClass,
  useStepUpAction,
} from "@/components/portal/portal-ui";

/**
 * Company members. The organisation's permission ceiling is set by the platform admin and shown read-only here:
 * this page can narrow a member's access, never widen it past the ceiling.
 *
 * Two things the page must not hide, because they are the reasons a click fails:
 *   - an organisation always keeps one active organisation admin, so the last one cannot be switched off;
 *   - a permission the organisation type can never hold is not offered at all (`assignablePermissions`).
 */
const ACCESS_ERRORS: Record<string, AdminMessageKey> = {
  LAST_ADMIN: "portal.semen.members.lastAdmin",
  SELF_EDIT: "portal.semen.members.selfEdit",
  MEMBER_LIMIT: "portal.semen.members.memberLimit",
  TYPE_FORBIDDEN: "portal.semen.members.typeForbidden",
  CEILING_EXCEEDED: "portal.semen.members.ceilingExceeded",
  MEMBER_INACTIVE: "portal.semen.members.memberInactive",
  INVITE_ACCEPTED: "portal.semen.members.inviteAccepted",
  INVITE_REVOKED: "portal.semen.members.inviteRevoked",
};

export function SemenMembersPanel() {
  const { t } = useAdminI18n();
  const [view, setView] = useState<MembersView | null>(null);
  const [invite, setInvite] = useState({ email: "", preset: "", internalNote: "" });
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ preset: "", extra: [] as string[], denied: [] as string[] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const stepUp = useStepUpAction();
  const canManage = usePortalPermission("members.manage");

  function accessError(code: string, fallback: string): string {
    if (code === "STEP_UP_REQUIRED") return t("portal.common.stepUpRetry");
    const key = ACCESS_ERRORS[code];
    return key ? t(key) : fallback;
  }

  useEffect(() => {
    let alive = true;
    void semenApi.members().then((r) => {
      if (!alive) return;
      if (r.ok) {
        setView(r.data);
        setInvite((current) => (current.preset ? current : { ...current, preset: r.data.presets[0]?.key ?? "" }));
        setError(null);
      } else {
        setError(r.message);
      }
    });
    return () => {
      alive = false;
    };
  }, [attempt]);

  function startEdit(memberId: string, preset: string | null, extra: string[], denied: string[]) {
    setEditing(memberId);
    setDraft({ preset: preset ?? "", extra: [...extra], denied: [...denied] });
    setError(null);
    setMessage(null);
  }

  function toggle(list: "extra" | "denied", permission: string) {
    setDraft((d) => {
      const next = d[list].includes(permission) ? d[list].filter((p) => p !== permission) : [...d[list], permission];
      return { ...d, [list]: next };
    });
  }

  async function sendInvite() {
    if (!invite.email.trim() || !invite.preset) {
      setError(t("portal.semen.members.noEmail"));
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.inviteMember({
      email: invite.email.trim(),
      preset: invite.preset,
      ...(invite.internalNote.trim() ? { internalNote: invite.internalNote.trim() } : {}),
    });
    setBusy(false);
    if (!r.ok) {
      setError(accessError(r.code, r.message));
      return;
    }
    setMessage(t("portal.semen.members.inviteSent"));
    setInvite({ email: "", preset: invite.preset, internalNote: "" });
    reload();
  }

  async function saveMember(memberId: string) {
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.updateMember(memberId, {
      ...(draft.preset ? { preset: draft.preset } : {}),
      extraPermissions: draft.extra,
      deniedPermissions: draft.denied,
    });
    setBusy(false);
    if (!r.ok) {
      setError(accessError(r.code, r.message));
      return;
    }
    setMessage(t("portal.semen.members.updated"));
    setEditing(null);
    reload();
  }

  async function setActive(memberId: string, active: boolean) {
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.setMemberActive(memberId, active);
    setBusy(false);
    if (!r.ok) {
      setError(accessError(r.code, r.message));
      return;
    }
    setMessage(active ? t("portal.semen.members.reactivated") : t("portal.semen.members.deactivated"));
    reload();
  }

  async function revokeSessions(memberId: string) {
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.revokeSessions(memberId);
    setBusy(false);
    if (!r.ok) {
      setError(accessError(r.code, r.message));
      return;
    }
    setMessage(t("portal.semen.members.sessionsEnded", { count: r.data.revoked }));
    reload();
  }

  async function sendResetLink(memberId: string) {
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.sendResetLink(memberId);
    setBusy(false);
    if (!r.ok) {
      setError(accessError(r.code, r.message));
      return;
    }
    setMessage(t("portal.semen.members.resetSent", { email: r.data.email }));
  }

  async function resendInvite(inviteId: string) {
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.resendInvite(inviteId);
    setBusy(false);
    if (!r.ok) {
      setError(accessError(r.code, r.message));
      return;
    }
    setMessage(t("portal.semen.members.resent"));
    reload();
  }

  async function revokeInvite(inviteId: string) {
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.revokeInvite(inviteId);
    setBusy(false);
    if (!r.ok) {
      setError(accessError(r.code, r.message));
      return;
    }
    setMessage(t("portal.semen.members.withdrawn"));
    reload();
  }

  if (!view) {
    return error ? (
      <Alert message={error} />
    ) : (
      <p className="portal-note">{t("portal.common.loading")}</p>
    );
  }

  // The Owner preset grants `*`; showing a bare asterisk reads as a typo, so it is spelled out.
  const presetPermissions = view.presets.find((p) => p.key === invite.preset)?.permissions ?? [];
  const presetSummary = presetPermissions.includes("*")
    ? t("portal.semen.members.allPermissions")
    : presetPermissions.join(", ") || t("portal.semen.members.noPermissions");

  return (
    <section>
      {stepUp.dialog}
      <PageHeader
        eyebrow={t("portal.nav.groupAdministration")}
        title={t("portal.semen.members.title")}
        description={t("portal.semen.members.body", { active: view.activeCount, max: view.maxMembers })}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={reload}>
            <RefreshCw size={15} aria-hidden="true" />
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />
      <Alert message={message} tone="ok" />

      {view.permissionCeiling.length > 0 ? (
        <Notice message={t("portal.semen.members.ceiling", { list: view.permissionCeiling.join(", ") })} />
      ) : null}

      <Table
        head={[
          t("portal.semen.members.colMember"),
          t("portal.semen.members.colPreset"),
          t("portal.semen.members.colExtra"),
          t("portal.semen.members.colDenied"),
          t("portal.semen.members.colState"),
          t("portal.semen.members.colLastSignIn"),
          "",
        ]}
      >
        {view.members.map((member) => (
          <tr key={member.memberId}>
            <td>
              <span className="portal-cell-strong">{member.email}</span>
              <span className="portal-cell-sub">{member.orgRole.toLowerCase()}</span>
            </td>
            <td>{member.presetLabelEn ?? member.preset ?? t("portal.semen.members.custom")}</td>
            <td className="portal-cell-sub">{member.extraPermissions.join(", ") || "â€”"}</td>
            <td className="portal-cell-sub">{member.deniedPermissions.join(", ") || "â€”"}</td>
            <td>
              <StatusPill status={member.isActive ? "ACTIVE" : "ENDED"} />
            </td>
            <td>{fmtDateTime(member.lastLoginAt)}</td>
            <td className="portal-cell-actions">
              {canManage ? (
                <span className="portal-action-row">
                  <ActionLink
                    onClick={() => startEdit(member.memberId, member.preset, member.extraPermissions, member.deniedPermissions)}
                  >
                    {t("portal.semen.members.permissions")}
                  </ActionLink>
                  <ActionLink disabled={busy} onClick={() => stepUp.run(() => void revokeSessions(member.memberId))}>
                    {t("portal.semen.members.endSessions")}
                  </ActionLink>
                  <ActionLink
                    tone={member.isActive ? "danger" : "default"}
                    disabled={busy}
                    onClick={() => stepUp.run(() => void setActive(member.memberId, !member.isActive))}
                  >
                    {member.isActive ? t("portal.semen.members.deactivate") : t("portal.semen.members.reactivate")}
                  </ActionLink>
                  <ActionLink disabled={busy || !member.isActive} onClick={() => stepUp.run(() => void sendResetLink(member.memberId))}>
                    {t("portal.semen.members.sendReset")}
                  </ActionLink>
                </span>
              ) : (
                <span className="portal-cell-sub">{t("portal.semen.members.readOnly")}</span>
              )}
            </td>
          </tr>
        ))}
      </Table>

      {editing ? (
        <Card className="mt-4" title={t("portal.semen.members.editTitle")}>
          <Field label={t("portal.semen.members.colPreset")}>
            <select className={selectClass} value={draft.preset} onChange={(e) => setDraft({ ...draft, preset: e.target.value })}>
              <option value="">{t("portal.semen.members.keepCurrent")}</option>
              {view.presets.map((preset) => (
                <option key={preset.key} value={preset.key}>
                  {preset.labelEn} â€” {preset.labelBn}
                </option>
              ))}
            </select>
          </Field>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <p className="portal-card-title mb-2">{t("portal.semen.members.extraTitle")}</p>
              <ul className="grid gap-1">
                {view.assignablePermissions.map((permission) => (
                  <li key={permission}>
                    <label className="portal-check">
                      <input
                        type="checkbox"
                        checked={draft.extra.includes(permission)}
                        onChange={() => toggle("extra", permission)}
                      />
                      {permission}
                    </label>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="portal-card-title mb-2">{t("portal.semen.members.denyTitle")}</p>
              <ul className="grid gap-1">
                {view.assignablePermissions.map((permission) => (
                  <li key={permission}>
                    <label className="portal-check">
                      <input
                        type="checkbox"
                        checked={draft.denied.includes(permission)}
                        onChange={() => toggle("denied", permission)}
                      />
                      {permission}
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="portal-note mt-3">
            {t("portal.semen.members.precedence", { list: view.forbiddenPermissions.join(", ") || t("portal.semen.members.none") })}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="portal-button" disabled={busy} onClick={() => stepUp.run(() => void saveMember(editing))}>
              {busy ? t("portal.common.saving") : t("portal.common.save")}
            </button>
            <button type="button" className="portal-button portal-button-secondary" onClick={() => setEditing(null)}>
              {t("portal.common.cancel")}
            </button>
          </div>
        </Card>
      ) : null}

      <Card className="mt-6" title={t("portal.semen.members.inviteTitle")}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={t("portal.semen.members.fieldEmail")}>
            <input
              className={inputClass}
              type="email"
              value={invite.email}
              onChange={(e) => setInvite({ ...invite, email: e.target.value })}
              placeholder="name@company.com" // i18n-exempt: example address, not copy
            />
          </Field>
          <Field label={t("portal.semen.members.colPreset")}>
            <select className={selectClass} value={invite.preset} onChange={(e) => setInvite({ ...invite, preset: e.target.value })}>
              {view.presets.map((preset) => (
                <option key={preset.key} value={preset.key}>
                  {preset.labelEn}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("portal.semen.members.fieldNote")}>
            <input
              className={inputClass}
              value={invite.internalNote}
              onChange={(e) => setInvite({ ...invite, internalNote: e.target.value })}
            />
          </Field>
        </div>
        {invite.preset ? <p className="portal-note mt-2">{presetSummary}</p> : null}
        <div className="mt-4">
          <button type="button" className="portal-button" disabled={busy || !canManage} onClick={() => stepUp.run(() => void sendInvite())}>
            {busy ? t("portal.semen.tech.sending") : t("portal.semen.tech.sendInvite")}
          </button>
        </div>
      </Card>

      {view.invites.length > 0 ? (
        <Card className="mt-4" title={t("portal.semen.members.openInvites")}>
          <ul className="grid gap-2">
            {view.invites.map((row) => (
              <li key={row.inviteId} className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--portal-border)] pb-2 last:border-0 last:pb-0">
                <span className="portal-cell-strong">
                  {row.email}
                  <span className="portal-cell-sub">
                    {t("portal.semen.members.inviteExpires", {
                      preset: row.preset ?? row.orgRole.toLowerCase(),
                      time: fmtDateTime(row.expiresAt),
                    })}
                    {row.sendCount > 1 ? ` Â· ${t("portal.semen.members.sentTimes", { count: row.sendCount })}` : ""}
                    {row.expired ? ` Â· ${t("portal.semen.members.expired")}` : ""}
                  </span>
                </span>
                {canManage ? (
                  <span className="portal-action-row">
                    <ActionLink disabled={busy} onClick={() => stepUp.run(() => void resendInvite(row.inviteId))}>
                      {row.expired ? t("portal.semen.members.sendAgain") : t("portal.semen.members.resend")}
                    </ActionLink>
                    <ActionLink tone="danger" disabled={busy} onClick={() => stepUp.run(() => void revokeInvite(row.inviteId))}>
                      {t("portal.semen.members.withdraw")}
                    </ActionLink>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </section>
  );
}

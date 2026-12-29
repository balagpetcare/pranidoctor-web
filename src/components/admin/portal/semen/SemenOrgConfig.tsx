"use client";

import { Boxes, Gauge, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminActionModal, AdminField, adminFieldInput } from "@/components/admin-ui/AdminActionModal";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { num, semenAdminApi, type Overview } from "./api";

const MODULES = ["BULLS", "BATCHES", "CENTRAL_STOCK", "TECHNICIANS", "LIVE_USAGE", "ALERTS", "EXPORT"] as const;

type Modal = "seats" | "ceiling" | "modules" | null;

/** `scope.view` → `scope`, so a twelve-permission ceiling reads as a handful of named groups. */
const permissionGroup = (permission: string): string => {
  const [head] = permission.split(".");
  return head || permission;
};

/**
 * The organisation-wide switches. Every save writes an `AdminAuditEvent` with the reason, so a change here can be
 * traced back to the admin who made it and the ticket that asked for it.
 *
 * Each switch is edited in its own dialog and posts the whole configuration, because the endpoint takes the three
 * together: a seat-limit save that omitted the module flags would switch every module back on. The dialog is also the
 * only place the reason can be demanded, since a form on the page has nowhere to show a rejection without pushing the
 * cards below it out of view.
 */
export function SemenOrgConfig({ overview, onSaved }: Readonly<{ overview: Overview; onSaved: () => void }>) {
  const { lang, pick, n } = useAdminI18n();
  const server = useMemo(
    () => ({
      maxMembers: String(overview.maxMembers),
      ceiling: overview.permissionCeiling,
      flags: Object.fromEntries(overview.moduleFlags.map((flag) => [flag.module, flag.enabled])) as Record<
        string,
        boolean
      >,
    }),
    [overview],
  );

  const [maxMembers, setMaxMembers] = useState(server.maxMembers);
  const [ceiling, setCeiling] = useState<string[]>(server.ceiling);
  const [flags, setFlags] = useState<Record<string, boolean>>(server.flags);
  const [modal, setModal] = useState<Modal>(null);
  const [message, setMessage] = useState<string | null>(null);

  // The parent refetches the overview after every save, so the drafts follow the server rather than drifting from it.
  useEffect(() => {
    setMaxMembers(server.maxMembers);
    setCeiling(server.ceiling);
    setFlags(server.flags);
  }, [server]);

  const atLimit = overview.activeMembers >= overview.maxMembers;
  const disabledModules = MODULES.filter((module) => flags[module] === false);
  const ceilingGroups = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const permission of overview.allPermissions) {
      const key = permissionGroup(permission);
      map.set(key, [...(map.get(key) ?? []), permission]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [overview.allPermissions]);

  /** Posts the merged configuration. Every dialog calls this, so no save can half-apply the other two switches. */
  async function save(
    patch: { maxMembers?: number; permissionCeiling?: string[]; moduleFlags?: Record<string, boolean> },
    reason: string,
  ) {
    const seats = patch.maxMembers ?? Number(maxMembers);
    await semenAdminApi.updateConfig(overview.organizationId, {
      maxMembers: seats,
      permissionCeiling: patch.permissionCeiling ?? ceiling,
      moduleFlags: patch.moduleFlags ?? flags,
      reason,
    });
    setMessage(
      pick(
        "সংরক্ষণ হয়েছে। নতুন সীমা ও মডিউল এখনই কার্যকর।",
        "Saved. The new limit and modules are in effect now.",
      ),
    );
    onSaved();
  }

  return (
    <div className="space-y-4">
      <AdminToastNotice message={message} kind="success" />

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard
          title={pick("সদস্য সীমা", "Seat limit")}
          subtitle={pick(
            `এখন ${num(overview.activeMembers, lang)} জন সক্রিয়, সর্বোচ্চ ${num(overview.maxMembers, lang)} জন।`,
            `${num(overview.activeMembers, lang)} active right now, of ${num(overview.maxMembers, lang)}.`,
          )}
          action={
            <AdminActionButton variant="secondary" onClick={() => setModal("seats")}>
              <Gauge className="size-4" aria-hidden />
              {pick("সীমা বদলান", "Change limit")}
            </AdminActionButton>
          }
        >
          <div className="space-y-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-[var(--pd-admin-app-fg)]">
                {num(overview.activeMembers, lang)}
              </span>
              <span className="text-sm text-[var(--pd-admin-muted)]">/ {num(overview.maxMembers, lang)}</span>
              {atLimit ? (
                <AdminBadge variant="danger">{pick("সীমা পূর্ণ", "At the limit")}</AdminBadge>
              ) : (
                <AdminBadge variant="success">{pick("জায়গা আছে", "Room left")}</AdminBadge>
              )}
            </div>
            <span className="block h-1.5 w-full overflow-hidden rounded-full bg-[var(--pd-admin-app-bg)]">
              <span
                className={cn("block h-full rounded-full", atLimit ? "bg-[#ef5f5f]" : "bg-[#ff6c2f]")}
                style={{
                  width: `${Math.min(100, Math.round((overview.activeMembers / Math.max(1, overview.maxMembers)) * 100))}%`,
                }}
              />
            </span>
            <p className="text-xs text-[var(--pd-admin-muted)]">
              {pick(
                "সীমা কমানো হলে বর্তমান সদস্য বাদ যাবে না, তবে নতুন সদস্য যোগ করা যাবে না।",
                "Lowering the limit removes nobody who is already a member, but no new member can be added.",
              )}
            </p>
          </div>
        </AdminCard>

        <AdminCard
          title={pick("অনুমতি সিলিং", "Permission ceiling")}
          subtitle={pick(
            "খালি মানে কোনো সীমা নেই। কিছু বাছলে সদস্য কেবল বাছাই করা অনুমতিই পেতে পারে।",
            "Empty means no ceiling. Choose any and a member can only hold permissions you picked.",
          )}
          action={
            <AdminActionButton variant="secondary" onClick={() => setModal("ceiling")}>
              <ShieldCheck className="size-4" aria-hidden />
              {pick("সিলিং সম্পাদনা", "Edit ceiling")}
            </AdminActionButton>
          }
        >
          {ceiling.length === 0 ? (
            <AdminBadge variant="success">{pick("কোনো সীমা নেই", "No ceiling")}</AdminBadge>
          ) : (
            <div className="flex flex-wrap gap-2">
              {ceiling.map((permission) => (
                <AdminBadge key={permission} variant="info">
                  <span className="font-mono">{permission}</span>
                </AdminBadge>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-[var(--pd-admin-muted)]">
            {pick(
              "সিলিং সবকিছুর পরে প্রয়োগ হয়: সদস্যের নিজের অনুমতি থাকলেও সিলিংয়ের বাইরে কিছু কাজ হবে না।",
              "The ceiling is applied last: even a permission the member holds does nothing outside it.",
            )}
          </p>
        </AdminCard>
      </div>

      <AdminCard
        title={pick("মডিউল", "Modules")}
        subtitle={pick(
          "বন্ধ মডিউলের রুট ৪০৩ MODULE_DISABLED ফেরত দেয়, পর্দা খোলা থাকলেও।",
          "A disabled module's routes answer 403 MODULE_DISABLED even when the screen is open.",
        )}
        action={
          <AdminActionButton variant="secondary" onClick={() => setModal("modules")}>
            <Boxes className="size-4" aria-hidden />
            {pick("মডিউল বদলান", "Change modules")}
          </AdminActionButton>
        }
      >
        <div className="flex flex-wrap gap-2">
          {MODULES.map((module) => {
            const on = flags[module] !== false;
            return (
              <AdminBadge key={module} variant={on ? "success" : "neutral"}>
                {module} · {on ? pick("চালু", "on") : pick("বন্ধ", "off")}
              </AdminBadge>
            );
          })}
        </div>
        {disabledModules.length > 0 ? (
          <p className="mt-3 text-xs text-[#dc2626]">
            {pick(
              `${n(disabledModules.length)} টি মডিউল বন্ধ — ওই সব রুট এখন ৪০৩ ফেরত দিচ্ছে।`,
              `${n(disabledModules.length)} modules are off — their routes answer 403 right now.`,
            )}
          </p>
        ) : null}
      </AdminCard>

      {modal === "seats" ? (
        <SeatLimitModal
          current={overview.maxMembers}
          active={overview.activeMembers}
          onSubmit={async (seats, reason) => {
            await save({ maxMembers: seats }, reason);
            setModal(null);
          }}
          onClose={() => setModal(null)}
        />
      ) : null}

      {modal === "ceiling" ? (
        <CeilingConfigModal
          current={ceiling}
          groups={ceilingGroups}
          onSubmit={async (next, reason) => {
            setCeiling(next);
            await save({ permissionCeiling: next }, reason);
            setModal(null);
          }}
          onClose={() => setModal(null)}
        />
      ) : null}

      {modal === "modules" ? (
        <ModulesModal
          current={flags}
          onSubmit={async (next, reason) => {
            setFlags(next);
            await save({ moduleFlags: next }, reason);
            setModal(null);
          }}
          onClose={() => setModal(null)}
        />
      ) : null}
    </div>
  );
}

function SeatLimitModal({
  current,
  active,
  onSubmit,
  onClose,
}: Readonly<{
  current: number;
  active: number;
  onSubmit: (seats: number, reason: string) => Promise<void>;
  onClose: () => void;
}>) {
  const { pick, n } = useAdminI18n();
  const [value, setValue] = useState(String(current));
  const [reason, setReason] = useState("");
  const seats = Number(value);
  const valid = Number.isInteger(seats) && seats >= 1 && seats <= 50;
  const belowActive = valid && seats < active;

  return (
    <AdminActionModal
      size="sm"
      title={pick("সদস্য সীমা বদলান", "Change the seat limit")}
      description={pick(
        `এখন ${n(active)} জন সক্রিয় সদস্য আছেন।`,
        `${n(active)} members are active right now.`,
      )}
      closeLabel={pick("বন্ধ করুন", "Close")}
      cancelLabel={pick("বাতিল", "Cancel")}
      submitLabel={pick("সংরক্ষণ করুন", "Save")}
      submitBusyLabel={pick("সংরক্ষণ হচ্ছে…", "Saving…")}
      submitDisabled={!valid || reason.trim() === ""}
      onClose={onClose}
      onSubmit={() => onSubmit(seats, reason.trim())}
    >
      <AdminField
        label={pick("সর্বোচ্চ সদস্য (১–৫০)", "Maximum members (1–50)")}
        htmlFor="pd-seat-limit"
        hint={pick("পূর্ণ সংখ্যা, ১ থেকে ৫০।", "A whole number from 1 to 50.")}
      >
        <input
          id="pd-seat-limit"
          type="number"
          min={1}
          max={50}
          step={1}
          inputMode="numeric"
          autoFocus
          className={adminFieldInput}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </AdminField>
      {!valid ? (
        <p role="alert" className="text-xs text-[#dc2626]">
          {pick("সদস্য সীমা ১ থেকে ৫০ এর মধ্যে হতে হবে।", "The seat limit must be between 1 and 50.")}
        </p>
      ) : belowActive ? (
        <p className="text-xs text-[#a16207]">
          {pick(
            "সীমা বর্তমান সদস্য সংখ্যার নিচে — কাউকে বাদ দেওয়া হবে না, তবে নতুন সদস্য যোগ করা যাবে না।",
            "Below the current member count — nobody is removed, but no new member can be added.",
          )}
        </p>
      ) : null}
      <AdminField label={pick("কারণ (আবশ্যক)", "Reason (required)")} htmlFor="pd-seat-reason">
        <textarea
          id="pd-seat-reason"
          className={cn(adminFieldInput, "h-20 resize-y")}
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </AdminField>
    </AdminActionModal>
  );
}

function CeilingConfigModal({
  current,
  groups,
  onSubmit,
  onClose,
}: Readonly<{
  current: string[];
  groups: Array<[string, string[]]>;
  onSubmit: (next: string[], reason: string) => Promise<void>;
  onClose: () => void;
}>) {
  const { pick, n } = useAdminI18n();
  const [draft, setDraft] = useState<string[]>(current);
  const [reason, setReason] = useState("");
  const empty = draft.length === 0;

  return (
    <AdminActionModal
      size="lg"
      title={pick("অনুমতি সিলিং", "Permission ceiling")}
      description={pick(
        "সিলিংয়ের বাইরের অনুমতি কোনো সদস্যের ক্ষেত্রে কার্যকর হবে না। সব খালি রাখলে সীমা প্রযোজ্য হয় না।",
        "No member can hold a permission outside this list. Leave everything unchecked and no ceiling applies.",
      )}
      closeLabel={pick("বন্ধ করুন", "Close")}
      cancelLabel={pick("বাতিল", "Cancel")}
      submitLabel={pick("সিলিং সংরক্ষণ করুন", "Save ceiling")}
      submitBusyLabel={pick("সংরক্ষণ হচ্ছে…", "Saving…")}
      submitDisabled={reason.trim() === ""}
      onClose={onClose}
      onSubmit={() => onSubmit(draft, reason.trim())}
    >
      <div className="flex flex-wrap items-center gap-2">
        <AdminBadge variant={empty ? "success" : "info"}>
          {empty ? pick("কোনো সীমা নেই", "No ceiling") : pick(`${n(draft.length)} টি অনুমতি`, `${n(draft.length)} permissions`)}
        </AdminBadge>
        {draft.length !== current.length ? (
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
      <AdminField label={pick("কারণ (আবশ্যক)", "Reason (required)")} htmlFor="pd-ceiling-reason">
        <textarea
          id="pd-ceiling-reason"
          className={cn(adminFieldInput, "h-20 resize-y")}
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </AdminField>
    </AdminActionModal>
  );
}

function ModulesModal({
  current,
  onSubmit,
  onClose,
}: Readonly<{
  current: Record<string, boolean>;
  onSubmit: (next: Record<string, boolean>, reason: string) => Promise<void>;
  onClose: () => void;
}>) {
  const { pick } = useAdminI18n();
  const [draft, setDraft] = useState<Record<string, boolean>>({ ...current });
  const [reason, setReason] = useState("");
  const switchedOff = MODULES.filter((module) => draft[module] === false);

  return (
    <AdminActionModal
      size="md"
      title={pick("মডিউল চালু / বন্ধ", "Turn modules on or off")}
      description={pick(
        "বন্ধ মডিউলের রুট ৪০৩ MODULE_DISABLED ফেরত দেয়। বন্ধ করা মানে তথ্য মোছে না — কেবল পর্দা ও রুট বন্ধ হয়।",
        "A disabled module's routes answer 403 MODULE_DISABLED. Turning one off deletes nothing — it closes the screens and the routes.",
      )}
      closeLabel={pick("বন্ধ করুন", "Close")}
      cancelLabel={pick("বাতিল", "Cancel")}
      submitLabel={pick("মডিউল সংরক্ষণ করুন", "Save modules")}
      submitBusyLabel={pick("সংরক্ষণ হচ্ছে…", "Saving…")}
      submitDisabled={reason.trim() === ""}
      onClose={onClose}
      onSubmit={() => onSubmit(draft, reason.trim())}
      footerNote={
        switchedOff.length > 0
          ? pick(`${switchedOff.length} টি মডিউল বন্ধ থাকবে।`, `${switchedOff.length} modules will be off.`)
          : undefined
      }
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {MODULES.map((module) => (
          <label
            key={module}
            className="flex items-center justify-between gap-3 rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] px-3 py-2 text-sm"
          >
            <span className="font-mono text-xs">{module}</span>
            <input
              type="checkbox"
              checked={draft[module] !== false}
              onChange={(e) => setDraft({ ...draft, [module]: e.target.checked })}
            />
          </label>
        ))}
      </div>
      <AdminField label={pick("কারণ (আবশ্যক)", "Reason (required)")} htmlFor="pd-modules-reason">
        <textarea
          id="pd-modules-reason"
          className={cn(adminFieldInput, "h-20 resize-y")}
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </AdminField>
    </AdminActionModal>
  );
}

"use client";

import { KeyRound, MonitorPlay, XCircle } from "lucide-react";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminActionModal, AdminField, adminFieldInput } from "@/components/admin-ui/AdminActionModal";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminIconButton } from "@/components/admin-ui/AdminRowActions";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { adminPost, fmt } from "./api";

/**
 * The three admin-only capabilities that sit on top of the ordinary member actions, for one member:
 *
 *  - **set a password** — the admin types one or has the server generate one; the response carries it once and it is
 *    shown here with a copy button, never fetched again because it is not stored anywhere in readable form;
 *  - **access takeover** — a short-lived portal session as this member, for support, ending in a one-time link the
 *    admin opens in a new tab;
 *  - **end the takeover** — visible only while one is open, so a live assisted session cannot be forgotten.
 *
 * Kept in one component because both the organisation's access page and the type-wide "Portal admins" page offer the
 * same three buttons, and two implementations would drift on the one thing that matters: whether the password is
 * shown once or silently lost.
 *
 * Each of the three is a dialog. The result of two of them — a password and a one-time link — must be read before the
 * operator can carry on, and a result printed inside a table cell scrolls out of view the moment the list refetches.
 */

export type ActiveTakeoverRow = {
  grantId: string;
  adminEmail: string | null;
  reason: string;
  startedAt: string | null;
  expiresAt: string;
};

export type IssuedCredentials = {
  memberId: string;
  email: string;
  password: string;
  generated: boolean;
  mailSent: boolean;
  sessionsRevoked: number;
};

const MIN_REASON = 10;

export function PasswordReveal({
  credentials,
  onDismiss,
}: Readonly<{ credentials: IssuedCredentials; onDismiss: () => void }>) {
  const { pick, n } = useAdminI18n();
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard.writeText(credentials.password).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  };
  return (
    <div className="rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[#ff6c2f] bg-[var(--pd-admin-surface)] p-3 text-sm">
      <p className="text-xs text-[var(--pd-admin-muted)]">
        {pick("ইমেইল", "Email")} <strong className="text-[var(--pd-admin-app-fg)]">{credentials.email}</strong>
        {credentials.mailSent
          ? pick(" · ইমেইলে পাঠানো হয়েছে", " · also emailed")
          : pick(" · ইমেইলে পাঠানো হয়নি", " · not emailed")}
        {credentials.sessionsRevoked > 0
          ? pick(
              ` · ${n(credentials.sessionsRevoked)} টি পুরনো সেশন বন্ধ`,
              ` · ${n(credentials.sessionsRevoked)} previous sessions ended`,
            )
          : ""}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <code
          className="rounded bg-[var(--pd-admin-app-bg)] px-3 py-1.5 font-mono text-base tracking-wide"
          dir="ltr"
        >
          {credentials.password}
        </code>
        {credentials.generated ? (
          <AdminBadge variant="info">{pick("স্বয়ংক্রিয়", "Generated")}</AdminBadge>
        ) : null}
        <button type="button" className="text-[#e65b21] underline" onClick={copy}>
          {copied ? pick("কপি হয়েছে", "Copied") : pick("কপি করুন", "Copy")}
        </button>
        <button type="button" className="text-[var(--pd-admin-muted)] underline" onClick={onDismiss}>
          {pick("দেখানো বন্ধ করুন", "Hide")}
        </button>
      </div>
      <p className="mt-2 text-xs text-[#dc2626]">
        {pick(
          "এটি আর দেখানো হবে না — এখনই কপি করে সংরক্ষণ করুন।",
          "This will not be shown again — copy it now.",
        )}
      </p>
    </div>
  );
}

export function MemberAdminActions({
  orgId,
  memberId,
  email,
  isActive,
  takeover,
  /** Wraps an action in the shared step-up gate; the caller owns the single step-up dialog for the page. */
  run,
}: Readonly<{
  orgId: string;
  memberId: string;
  email: string;
  isActive: boolean;
  takeover: ActiveTakeoverRow | null;
  run: (label: string, fn: () => Promise<void>) => Promise<void>;
}>) {
  const { lang, pick } = useAdminI18n();
  const [panel, setPanel] = useState<"password" | "takeover" | "end" | null>(null);
  const [password, setPassword] = useState("");
  const [passwordReason, setPasswordReason] = useState("");
  const [sendEmail, setSendEmail] = useState(false);
  const [takeoverReason, setTakeoverReason] = useState("");
  const [issued, setIssued] = useState<IssuedCredentials | null>(null);
  const [handoff, setHandoff] = useState<{ assistUrl: string; expiresAt: string } | null>(null);

  const submitPassword = async () => {
    await run(
      pick(
        "এই সদস্যের পোর্টাল পাসওয়ার্ড প্রতিষ্ঠান-প্রশাসক হিসেবে সেট করা হবে এবং তার সব সেশন বন্ধ হবে।",
        "This member's portal password will be set by an organisation admin, and all their sessions will end.",
      ),
      async () => {
        const result = await adminPost<IssuedCredentials & { userId: string; memberId: string }>(
          `organizations/${orgId}/access/members/${memberId}/password`,
          {
            ...(password.trim() ? { password } : {}),
            sendEmail,
            reason: passwordReason.trim(),
          },
        );
        setIssued({
          memberId: result.memberId,
          email: result.email,
          password: result.password,
          generated: result.generated,
          mailSent: result.mailSent,
          sessionsRevoked: result.sessionsRevoked,
        });
        setPassword("");
        setPasswordReason("");
        setSendEmail(false);
        setPanel(null);
      },
    );
  };

  const startTakeover = async () => {
    await run(
      pick(
        "এই সদস্যের পোর্টাল সেশন সুপার-অ্যাডমিন হিসেবে গ্রহণ করা হবে (২০ মিনিট, একবার ব্যবহারযোগ্য লিংক)।",
        "This member's portal session will be taken over as super admin (20 minutes, single-use link).",
      ),
      async () => {
        const result = await adminPost<{ grantId: string; handoffCode: string; assistUrl: string; expiresAt: string }>(
          `organizations/${orgId}/access/members/${memberId}/takeover`,
          { reason: takeoverReason.trim() },
        );
        setHandoff({ assistUrl: result.assistUrl, expiresAt: result.expiresAt });
        setTakeoverReason("");
        setPanel(null);
      },
    );
  };

  const endTakeover = async () => {
    if (!takeover) return;
    await run(
      pick("চলমান অ্যাডমিন-সহায়িত সেশনটি এখনই বন্ধ করা হবে।", "The running admin-assisted session will end now."),
      async () => {
        await adminPost(`organizations/${orgId}/access/members/${memberId}/takeover/${takeover.grantId}/end`, {});
        setHandoff(null);
        setPanel(null);
      },
    );
  };

  return (
    <>
      <AdminIconButton
        icon={KeyRound}
        label={pick("পাসওয়ার্ড দিন", "Set password")}
        tone="info"
        disabled={!isActive}
        onClick={() => setPanel("password")}
      />
      <AdminIconButton
        icon={MonitorPlay}
        label={pick("সেশন নিন", "Take session")}
        tone="primary"
        disabled={!isActive || Boolean(takeover)}
        onClick={() => setPanel("takeover")}
      />
      {takeover ? (
        <AdminIconButton
          icon={XCircle}
          label={pick("সেশন বন্ধ করুন", "End session")}
          tone="danger"
          onClick={() => setPanel("end")}
        />
      ) : null}

      {panel === "password" ? (
        <AdminActionModal
          size="md"
          title={pick("পাসওয়ার্ড সেট করুন", "Set a password")}
          description={email}
          closeLabel={pick("বন্ধ করুন", "Close")}
          cancelLabel={pick("বাতিল", "Cancel")}
          submitLabel={pick("পাসওয়ার্ড সেট করুন", "Set password")}
          submitBusyLabel={pick("সেট হচ্ছে…", "Setting…")}
          submitDisabled={passwordReason.trim().length < MIN_REASON}
          onClose={() => setPanel(null)}
          onSubmit={submitPassword}
          footerNote={pick("সদস্যের সব চলতি সেশন বন্ধ হবে।", "Every running session of the member ends.")}
        >
          <AdminField
            label={pick("নতুন পাসওয়ার্ড", "New password")}
            htmlFor="pd-member-password"
            hint={pick(
              "খালি রাখলে সার্ভার তৈরি করবে — কমপক্ষে ১০ অক্ষর।",
              "Leave blank and the server generates one — at least 10 characters.",
            )}
          >
            <input
              id="pd-member-password"
              type="text"
              autoComplete="new-password"
              autoFocus
              className={adminFieldInput}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </AdminField>
          <AdminField
            label={pick("কারণ", "Reason")}
            htmlFor="pd-member-password-reason"
            hint={pick("কমপক্ষে ১০ অক্ষর; অডিট লগে লেখা হবে।", "At least 10 characters; written to the audit log.")}
          >
            <input
              id="pd-member-password-reason"
              type="text"
              required
              minLength={MIN_REASON}
              className={adminFieldInput}
              value={passwordReason}
              onChange={(e) => setPasswordReason(e.target.value)}
            />
          </AdminField>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} />
            {pick("ইমেইলেও পাঠান (পাসওয়ার্ড সবসময় এখানেও দেখা যাবে)", "Email it too (the password is still shown here)")}
          </label>
        </AdminActionModal>
      ) : null}

      {panel === "takeover" ? (
        <AdminActionModal
          size="md"
          title={pick("সেশন গ্রহণ করুন", "Take over the session")}
          description={email}
          danger
          closeLabel={pick("বন্ধ করুন", "Close")}
          cancelLabel={pick("বাতিল", "Cancel")}
          submitLabel={pick("এক-বারের লিংক তৈরি করুন", "Create one-time link")}
          submitBusyLabel={pick("তৈরি হচ্ছে…", "Creating…")}
          submitDisabled={takeoverReason.trim().length < MIN_REASON}
          onClose={() => setPanel(null)}
          onSubmit={startTakeover}
          footerNote={pick(
            "২০ মিনিটের জন্য, একবার ব্যবহারযোগ্য লিংক।",
            "Twenty minutes, single-use link.",
          )}
        >
          <p className="text-sm text-[var(--pd-admin-muted)]">
            {pick(
              "সদস্যের পোর্টাল সেশনটি সুপার-অ্যাডমিন হিসেবে খোলা হবে। সব কাজ অডিটে লেখা হবে এবং সদস্য নিজের পোর্টালে কারণটি দেখতে পাবেন।",
              "The member's portal session opens as super admin. Every action is audited and the member sees the reason in their own portal.",
            )}
          </p>
          <AdminField
            label={pick("কারণ", "Reason")}
            htmlFor="pd-takeover-reason"
            hint={pick("কমপক্ষে ১০ অক্ষর।", "At least 10 characters.")}
          >
            <textarea
              id="pd-takeover-reason"
              className={`${adminFieldInput} h-24 resize-y`}
              required
              minLength={MIN_REASON}
              autoFocus
              value={takeoverReason}
              onChange={(e) => setTakeoverReason(e.target.value)}
            />
          </AdminField>
        </AdminActionModal>
      ) : null}

      {panel === "end" && takeover ? (
        <AdminActionModal
          size="sm"
          title={pick("সেশন বন্ধ করুন", "End the session")}
          description={email}
          danger
          closeLabel={pick("বন্ধ করুন", "Close")}
          cancelLabel={pick("বাতিল", "Cancel")}
          submitLabel={pick("সেশন বন্ধ করুন", "End session")}
          submitBusyLabel={pick("বন্ধ হচ্ছে…", "Ending…")}
          onClose={() => setPanel(null)}
          onSubmit={endTakeover}
        >
          <p className="text-sm">
            {pick(
              "চলমান অ্যাডমিন-সহায়িত সেশনটি এখনই বন্ধ করা হবে।",
              "The running admin-assisted session will end now.",
            )}
          </p>
          <p className="text-xs text-[var(--pd-admin-muted)]">
            {pick("শুরু", "Started")} {fmt(takeover.startedAt, lang)} · {pick("মেয়াদ", "expires")}{" "}
            {fmt(takeover.expiresAt, lang)}
            {takeover.adminEmail ? ` · ${takeover.adminEmail}` : ""}
          </p>
        </AdminActionModal>
      ) : null}

      {issued ? (
        <AdminActionModal
          title={pick("পাসওয়ার্ড তৈরি হয়েছে", "Password created")}
          description={pick(
            "এটি আর দেখানো হবে না — এখনই কপি করে সদস্যকে দিন।",
            "This will not be shown again — copy it now and pass it on.",
          )}
          closeLabel={pick("বন্ধ করুন", "Close")}
          cancelLabel={pick("বন্ধ করুন", "Close")}
          submitLabel={pick("বুঝেছি", "Done")}
          onClose={() => setIssued(null)}
          onSubmit={async () => setIssued(null)}
        >
          <PasswordReveal credentials={issued} onDismiss={() => setIssued(null)} />
        </AdminActionModal>
      ) : null}

      {handoff ? (
        <AdminActionModal
          title={pick("সেশন লিংক তৈরি হয়েছে", "Session link created")}
          description={pick(
            "লিংকটি ২ মিনিটের মধ্যে একবার খুলুন।",
            "Open the link once, within two minutes.",
          )}
          cancelLabel={pick("বন্ধ করুন", "Close")}
          closeLabel={pick("বন্ধ করুন", "Close")}
          submitLabel={pick("বুঝেছি", "Done")}
          onClose={() => setHandoff(null)}
          onSubmit={async () => setHandoff(null)}
        >
          <p className="text-sm">
            {pick("সেশন চলবে", "The session runs until")} {fmt(handoff.expiresAt, lang)}
            {pick(" পর্যন্ত।", ".")}
          </p>
          <code className="block break-all rounded bg-[var(--pd-admin-app-bg)] px-3 py-2 font-mono text-xs" dir="ltr">
            {handoff.assistUrl}
          </code>
          <AdminActionButton href={handoff.assistUrl} target="_blank" rel="noreferrer" variant="secondary">
            {pick("নতুন ট্যাবে সেশন খুলুন", "Open session in a new tab")}
          </AdminActionButton>
          {takeover ? (
            <p className="text-xs text-[var(--pd-admin-muted)]">
              <AdminBadge variant="warning">{pick("অ্যাডমিন সেশন চালু", "Admin session active")}</AdminBadge>{" "}
              {takeover.adminEmail ?? pick("সুপার অ্যাডমিন", "Super admin")} · {pick("মেয়াদ", "expires")}{" "}
              {fmt(takeover.expiresAt, lang)}
            </p>
          ) : null}
        </AdminActionModal>
      ) : null}
    </>
  );
}

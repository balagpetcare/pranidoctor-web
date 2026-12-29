"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminStepUp } from "@/components/admin-ui/AdminStepUpGate";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { ADMIN_ORGANIZATION_TYPES, type AdminOrganizationType } from "@/lib/portal/organization-types";

import { MemberAdminActions, PasswordReveal, type ActiveTakeoverRow, type IssuedCredentials } from "./MemberAdminActions";
import { adminGet, adminPost, fmt } from "./api";
import {
  memberStateLabel,
  memberStateVariant,
  orgRoleLabel,
  orgTypeLabel,
} from "./portal-labels";

type Row = {
  memberId: string;
  userId: string;
  email: string;
  userStatus: string;
  orgRole: string;
  preset: string | null;
  isActive: boolean;
  acceptedAt: string | null;
  lastLoginAt: string | null;
  organization: { id: string; nameBn: string; nameEn: string; type: string; status: string };
  activeTakeover: ActiveTakeoverRow | null;
};

type Payload = {
  counts: { total: number; active: number; admins: number; pending: number };
  items: Row[];
};

type OrgOption = { id: string; nameBn: string; nameEn: string; type: string; status: string };

const ROLES = ["ORG_ADMIN", "ORG_ANALYST", "ORG_VIEWER"] as const;

const input =
  "mt-1 w-full rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm";

/**
 * Every external portal account, in one table — the member list of **Partner admin management**.
 *
 * `manage` turns on the three admin capabilities (create an account with a password, set/reset a password, take over a
 * session for support) and the create form. The read-only variant is what `/admin/organizations` links into: a
 * destructive button next to hundreds of rows with no organisation context is how the wrong person gets deactivated.
 *
 * The organisation type is a **select inside this component**, not a separate page or route. It filters three things at
 * once — the rows (server-side, `GET /api/admin/portal-users?type=`), the organisation picker of the create form and
 * therefore which organisation a new account lands in. `initialType` only seeds it, so a redirect from the old
 * `/admin/portal-admins/<slug>` routes arrives with the right type already chosen.
 */
export function PortalUsersAdmin({
  initialType,
  manage = false,
}: Readonly<{ initialType?: AdminOrganizationType; manage?: boolean }> = {}) {
  const { lang, pick, n } = useAdminI18n();
  const [data, setData] = useState<Payload | null>(null);
  const [orgs, setOrgs] = useState<OrgOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [q, setQ] = useState("");
  /** The search box as last submitted — a ref, so switching the type filter can honour it without making it a fetch key. */
  const qRef = useRef("");
  const [typeFilter, setTypeFilter] = useState<AdminOrganizationType | "">(initialType ?? "");
  const [create, setCreate] = useState({
    organizationId: "",
    email: "",
    orgRole: "ORG_ADMIN",
    password: "",
    reason: "",
    sendEmail: false,
  });
  const [created, setCreated] = useState<IssuedCredentials | null>(null);
  const stepUp = useAdminStepUp();

  const fetchRows = useCallback(
    async (search: string, type: AdminOrganizationType | "") => {
      setError(null);
      try {
        const query = new URLSearchParams();
        if (search) query.set("q", search);
        if (type) query.set("type", type);
        const qs = query.toString();
        setData(await adminGet<Payload>(`portal-users${qs ? `?${qs}` : ""}`));
      } catch (e) {
        setError(
          e instanceof Error ? e.message : pick("পোর্টাল ব্যবহারকারী তালিকা লোড করা যায়নি।", "Could not load portal users."),
        );
      }
    },
    [pick],
  );

  /** The type filter is the fetch key: changing it refetches, so the server does the narrowing, not the browser. */
  useEffect(() => {
    void fetchRows(qRef.current.trim(), typeFilter);
  }, [fetchRows, typeFilter]);

  /**
   * The picker lists organisations of **every** type. Fetched once and filtered in memory, because switching the type
   * filter must not cost a second round trip, and the list is small.
   */
  useEffect(() => {
    if (!manage) return;
    void (async () => {
      try {
        const list = await adminGet<{ items: OrgOption[] }>("organizations");
        setOrgs(list.items ?? []);
      } catch (e) {
        setError(
          e instanceof Error ? e.message : pick("প্রতিষ্ঠানের তালিকা লোড করা যায়নি।", "Could not load organisations."),
        );
      }
    })();
  }, [manage, pick]);

  const activeOrg = useMemo(
    () => orgs.filter((o) => o.status === "ACTIVE" && (!typeFilter || o.type === typeFilter)),
    [orgs, typeFilter],
  );

  // Keep the create form pointed at an organisation that exists in the current filter; a value left over from another
  // type would silently create the account in the wrong place.
  useEffect(() => {
    if (!manage) return;
    setCreate((c) =>
      activeOrg.some((o) => o.id === c.organizationId) ? c : { ...c, organizationId: activeOrg[0]?.id ?? "" },
    );
  }, [activeOrg, manage]);

  const reload = useCallback(() => fetchRows(qRef.current.trim(), typeFilter), [fetchRows, typeFilter]);

  /** One step-up dialog for the page; every row action runs through it. Rejects so the calling dialog can report. */
  const stepUpRun = useCallback(
    async (label: string, fn: () => Promise<void>) => {
      setError(null);
      setNote(null);
      await stepUp.run(async () => {
        await fn();
        await reload();
      }, label);
    },
    [reload, stepUp],
  );

  const run = useCallback(
    (label: string, fn: () => Promise<void>) => {
      void stepUpRun(label, fn).catch((e: unknown) => {
        setError(e instanceof Error ? e.message : pick("কাজটি সম্পন্ন হয়নি।", "The action did not complete."));
      });
    },
    [stepUpRun, pick],
  );

  const orgName = useCallback((o: { nameBn: string; nameEn: string }) => (lang === "bn" ? o.nameBn : o.nameEn), [lang]);

  const header = (
    <AdminPageHeader
      title={
        manage
          ? pick("পার্টনার অ্যাডমিন ব্যবস্থাপনা", "Partner admin management")
          : pick("পোর্টাল ব্যবহারকারী", "Portal users")
      }
      description={
        manage
          ? pick(
              "সব ধরনের প্রতিষ্ঠানের পোর্টাল অ্যাকাউন্ট এক জায়গায়: তৈরি, পাসওয়ার্ড সেট/রিসেট, সেশন গ্রহণ (শুধু সমর্থনের জন্য) এবং প্রতিষ্ঠানের অ্যাক্সেস পাতায় যাওয়া। ধরন বদলে তালিকা ও অ্যাকাউন্ট তৈরির প্রতিষ্ঠান বাছাই একসঙ্গে সংকুচিত হয়।",
              "Every organisation type's portal accounts in one place: create, set/reset a password, take over a session (support only) and jump to the organisation's access page. Changing the type narrows the list and the organisation the new account lands in, together.",
            )
          : pick(
              "সব প্রতিষ্ঠানের পোর্টাল অ্যাকাউন্টের তালিকা।",
              "Portal accounts across every organisation.",
            )
      }
    />
  );

  if (!data) {
    return (
      <div className="space-y-5">
        {header}
        {error ? (
          <AdminErrorState message={error} onRetry={() => void reload()} />
        ) : (
          <AdminLoadingState message={pick("পোর্টাল ব্যবহারকারী লোড হচ্ছে…", "Loading portal users…")} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {header}
      <AdminToastNotice message={error} kind="error" />
      <AdminToastNotice message={note} kind="success" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard title={pick("মোট অ্যাকাউন্ট", "Total accounts")} value={n(data.counts.total)} tone="blue" />
        <AdminStatCard title={pick("সক্রিয়", "Active")} value={n(data.counts.active)} tone="green" />
        <AdminStatCard
          title={pick("প্রতিষ্ঠান-অ্যাডমিন", "Organisation admins")}
          value={n(data.counts.admins)}
          tone="purple"
        />
        <AdminStatCard
          title={pick("আমন্ত্রণ গ্রহণ করেননি", "Invitation not accepted")}
          value={n(data.counts.pending)}
          tone="yellow"
        />
      </div>

      <AdminFormSection
        title={pick("খোঁজ ও ফিল্টার", "Search and filter")}
        description={pick(
          "প্রতিষ্ঠানের ধরন সার্ভারে ফিল্টার হয়, তাই বড় তালিকাও দ্রুত।",
          "The organisation type is filtered on the server, so even a long list stays quick.",
        )}
      >
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void reload();
          }}
        >
          <label className="text-sm">
            {pick("প্রতিষ্ঠানের ধরন", "Organisation type")}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as AdminOrganizationType | "")}
              className="mt-1 block rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm"
            >
              <option value="">{pick("সব ধরন", "All types")}</option>
              {ADMIN_ORGANIZATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {orgTypeLabel(t, lang)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            {pick("ইমেইল", "Email")}
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                qRef.current = e.target.value;
              }}
              placeholder={pick("ইমেইল দিয়ে খুঁজুন", "Search by email")}
              className="block w-64 rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm"
            />
          </label>
          <AdminActionButton type="submit">{pick("খুঁজুন", "Search")}</AdminActionButton>
        </form>
      </AdminFormSection>

      {data.items.length === 0 ? (
        <AdminEmptyState
          title={pick("কোনো পোর্টাল ব্যবহারকারী নেই", "No portal users")}
          description={pick(
            "প্রতিষ্ঠানের পাতায় গিয়ে সদস্য আমন্ত্রণ পাঠানো যায়, অথবা নিচের ফর্মে সরাসরি অ্যাকাউন্ট তৈরি করা যায়।",
            "Invite a member from the organisation's page, or create an account directly with the form below.",
          )}
        />
      ) : (
        <AdminCard
          title={pick("অ্যাকাউন্ট তালিকা", "Account list")}
          subtitle={pick(`${n(data.items.length)} টি অ্যাকাউন্ট দেখানো হচ্ছে`, `${n(data.items.length)} accounts shown`)}
          flush
        >
          <AdminTable
            caption={pick("পোর্টাল অ্যাকাউন্ট", "Portal accounts")}
            headers={[
              pick("ইমেইল", "Email"),
              pick("প্রতিষ্ঠান", "Organisation"),
              pick("ভূমিকা", "Role"),
              pick("শেষ লগইন", "Last login"),
              pick("অবস্থা", "Status"),
              ...(manage ? [pick("প্রশাসক", "Admin")] : []),
              pick("প্রতিষ্ঠান অ্যাক্সেস", "Organisation access"),
            ]}
            rows={data.items.map((r) => [
              <span key="email" className="font-medium">
                {r.email || "—"}
              </span>,
              <span key="org">
                {orgName(r.organization)}
                <span className="block text-xs text-[var(--pd-admin-muted)]">
                  {orgTypeLabel(r.organization.type, lang)}
                </span>
              </span>,
              orgRoleLabel(r.orgRole, lang),
              <span key="login" className="whitespace-nowrap text-xs">
                {r.lastLoginAt ? fmt(r.lastLoginAt, lang) : pick("কখনো নয়", "Never")}
              </span>,
              <span key="status" className="flex flex-wrap items-center gap-2">
                <AdminBadge variant={memberStateVariant(r.isActive)}>{memberStateLabel(r.isActive, lang)}</AdminBadge>
                {!r.acceptedAt ? (
                  <span className="text-xs text-[var(--pd-admin-muted)]">
                    {pick("আমন্ত্রণ গ্রহণ করেননি", "Invitation not accepted")}
                  </span>
                ) : null}
                {r.activeTakeover ? (
                  <AdminBadge variant="warning">{pick("অ্যাডমিন সেশন", "Admin session")}</AdminBadge>
                ) : null}
              </span>,
              ...(manage
                ? [
                    <MemberAdminActions
                      key="admin"
                      orgId={r.organization.id}
                      memberId={r.memberId}
                      email={r.email}
                      isActive={r.isActive}
                      takeover={r.activeTakeover}
                      run={stepUpRun}
                    />,
                  ]
                : []),
              <Link
                key="access"
                className="whitespace-nowrap text-[#e65b21] underline"
                href={`/admin/organizations/${r.organization.id}`}
              >
                {pick("অ্যাক্সেস", "Access")}
              </Link>,
            ])}
          />
        </AdminCard>
      )}

      {manage ? (
        <AdminFormSection
          title={pick("নতুন পোর্টাল অ্যাকাউন্ট", "New portal account")}
          description={pick(
            "আমন্ত্রণের অপেক্ষা ছাড়াই অ্যাকাউন্ট তৈরি হয়। পাসওয়ার্ড একবারই দেখানো হয়; সার্ভারে শুধু হ্যাশ থাকে।",
            "The account is created without an invitation. The password is shown once; only its hash is stored.",
          )}
        >
          {activeOrg.length === 0 ? (
            <p className="text-sm text-[var(--pd-admin-muted)]">
              {typeFilter
                ? pick(
                    "এই ধরনের কোনো সক্রিয় প্রতিষ্ঠান নেই। আগে প্রতিষ্ঠান সক্রিয় করুন।",
                    "No active organisation of this type. Activate one first.",
                  )
                : pick("কোনো সক্রিয় প্রতিষ্ঠান নেই। আগে প্রতিষ্ঠান সক্রিয় করুন।", "No active organisation. Activate one first.")}
            </p>
          ) : (
            <>
              <form
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const org = create.organizationId;
                  run(
                    pick(
                      "এই প্রতিষ্ঠানের জন্য পোর্টাল অ্যাকাউন্ট তৈরি হবে এবং সঙ্গে সঙ্গে সক্রিয় হবে।",
                      "A portal account will be created for this organisation and activated immediately.",
                    ),
                    async () => {
                      const result = await adminPost<IssuedCredentials & { userId: string }>(
                        `organizations/${org}/access/members`,
                        {
                          email: create.email,
                          orgRole: create.orgRole,
                          ...(create.password.trim() ? { password: create.password } : {}),
                          sendEmail: create.sendEmail,
                          reason: create.reason,
                        },
                      );
                      setCreated(result);
                      setCreate({ ...create, email: "", password: "", reason: "", sendEmail: false });
                      setNote(pick("অ্যাকাউন্ট তৈরি হয়েছে।", "Account created."));
                    },
                  );
                }}
              >
                <label className="text-sm">
                  {pick("প্রতিষ্ঠান", "Organisation")}
                  <select
                    required
                    value={create.organizationId}
                    onChange={(e) => setCreate({ ...create, organizationId: e.target.value })}
                    className={input}
                  >
                    {activeOrg.map((o) => (
                      <option key={o.id} value={o.id}>
                        {orgTypeLabel(o.type, lang)} — {orgName(o)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  {pick("ইমেইল", "Email")}
                  <input
                    type="email"
                    required
                    value={create.email}
                    onChange={(e) => setCreate({ ...create, email: e.target.value })}
                    className={input}
                  />
                </label>
                <label className="text-sm">
                  {pick("ভূমিকা", "Role")}
                  <select
                    value={create.orgRole}
                    onChange={(e) => setCreate({ ...create, orgRole: e.target.value })}
                    className={input}
                  >
                    {ROLES.map((v) => (
                      <option key={v} value={v}>
                        {orgRoleLabel(v, lang)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  {pick(
                    "পাসওয়ার্ড (খালি = সার্ভার তৈরি করবে)",
                    "Password (blank = the server generates one)",
                  )}
                  <input
                    type="text"
                    value={create.password}
                    autoComplete="new-password"
                    onChange={(e) => setCreate({ ...create, password: e.target.value })}
                    className={input}
                  />
                </label>
                <label className="text-sm">
                  {pick("কারণ (কমপক্ষে ১০ অক্ষর)", "Reason (at least 10 characters)")}
                  <input
                    type="text"
                    required
                    minLength={10}
                    value={create.reason}
                    onChange={(e) => setCreate({ ...create, reason: e.target.value })}
                    className={input}
                  />
                </label>
                <div className="flex flex-col justify-end gap-2 text-sm">
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={create.sendEmail}
                      onChange={(e) => setCreate({ ...create, sendEmail: e.target.checked })}
                    />
                    {pick("ইমেইলেও পাঠান", "Email it too")}
                  </label>
                  <AdminActionButton type="submit">{pick("অ্যাকাউন্ট তৈরি করুন", "Create account")}</AdminActionButton>
                </div>
              </form>
              {created ? <PasswordReveal credentials={created} onDismiss={() => setCreated(null)} /> : null}
            </>
          )}
        </AdminFormSection>
      ) : null}

      {manage ? (
        <AdminFormSection
          title={pick("সম্পর্কিত তালিকা", "Related lists")}
          description={pick(
            "অপেক্ষমাণ আমন্ত্রণ ও সব অ্যাডমিন কাজের অডিট — দুটোই সব ধরনের প্রতিষ্ঠানের জন্য।",
            "Pending invitations and the audit of every admin action — both across all organisation types.",
          )}
        >
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <li>
              <Link className="text-[#e65b21] underline" href="/admin/portal-invitations">
                {pick("অপেক্ষমাণ আমন্ত্রণ (আবার পাঠান / প্রত্যাহার)", "Pending invitations (resend / withdraw)")}
              </Link>
            </li>
            <li>
              <Link className="text-[#e65b21] underline" href="/admin/portal-audit">
                {pick("পোর্টাল ও অ্যাডমিন অডিট", "Portal and admin audit")}
              </Link>
            </li>
          </ul>
        </AdminFormSection>
      ) : null}

      {stepUp.dialog}
    </div>
  );
}

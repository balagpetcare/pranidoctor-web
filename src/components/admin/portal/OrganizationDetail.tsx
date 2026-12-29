"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { useAdminStepUp } from "@/components/admin-ui/AdminStepUpGate";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { AccessControl } from "./AccessControl";
import { adminGet, adminPost, fmt } from "./api";
import { datasetLabel, grantLevelLabel, orgStatusLabel, orgStatusVariant, orgTypeLabel } from "./portal-labels";

type Detail = {
  id: string;
  type: string;
  status: string;
  nameBn: string;
  nameEn: string;
  maxMembers: number;
  suspendReason: string | null;
  members: { id: string; orgRole: string; isActive: boolean; extraPermissions: string[]; deniedPermissions: string[]; lastLoginAt: string | null; user: { id: string; email: string; status: string } }[];
  invites: { id: string; email: string; orgRole: string; expiresAt: string }[];
  grants: { id: string; dataset: string; level: string; legalBasis: string; caseRef: string | null; validUntil: string | null; revokedAt: string | null; createdAt: string }[];
};

const DATASETS = ["MEDICINE_USAGE", "SEMEN_USAGE", "DOCTOR_REGISTRY", "COMPLIANCE", "CASE_REVIEW", "DISEASE_SURVEILLANCE"] as const;
const LEVELS = ["AGGREGATE", "DEIDENTIFIED", "IDENTIFIED"] as const;

const input =
  "mt-1 w-full rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm";

export function OrganizationDetail({ orgId }: Readonly<{ orgId: string }>) {
  const { lang, pick, n } = useAdminI18n();
  const [d, setD] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [grant, setGrant] = useState({ dataset: "MEDICINE_USAGE", level: "AGGREGATE", legalBasis: "", caseRef: "", validUntil: "" });
  const stepUp = useAdminStepUp();

  const load = useCallback(async () => {
    setError(null);
    try {
      setD(await adminGet<Detail>(`organizations/${orgId}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("লোড করা যায়নি", "Could not load."));
    }
  }, [orgId, pick]);
  useEffect(() => {
    void load();
  }, [load]);

  async function act(fn: () => Promise<unknown>) {
    setError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("কাজটি সম্পন্ন হয়নি", "The action did not complete."));
    }
  }

  /**
   * Suspending an organisation signs every one of its members out at once, so it asks for the admin's password again
   * before it runs; re-activating does not and takes the same path without the confirmation.
   */
  const setStatus = async (status: string) => {
    const reason =
      status === "SUSPENDED"
        ? await adminPrompt({
            message: pick("স্থগিত করার কারণ লিখুন", "Write the reason for suspending"),
            label: pick("কারণ", "Reason"),
            required: true,
            multiline: true,
          })
        : null;
    if (status === "SUSPENDED" && !reason) return;
    void (async () => {
      try {
        await stepUp.run(
          () => act(() => adminPost(`organizations/${orgId}/status`, { status, ...(reason ? { reason } : {}) })),
          pick(
            "প্রতিষ্ঠানটি স্থগিত করা হলে এর সব সদস্যের সেশন বন্ধ হয়ে যাবে।",
            "Suspending this organisation will end every member's session.",
          ),
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : pick("কাজটি সম্পন্ন হয়নি", "The action did not complete."));
      }
    })();
  };

  const header = (
    <AdminPageHeader
      title={pick("প্রতিষ্ঠানের বিস্তারিত", "Organisation details")}
      description={pick("অবস্থা, সদস্য ও ডেটা অনুমোদন।", "Status, members and data grants.")}
    />
  );

  if (!d) {
    return (
      <div className="space-y-5">
        {header}
        {error ? (
          <AdminErrorState message={error} onRetry={() => void load()} />
        ) : (
          <p className="text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>
        )}
      </div>
    );
  }

  const name = lang === "bn" ? d.nameBn : d.nameEn;
  const otherName = lang === "bn" ? d.nameEn : d.nameBn;

  return (
    <div className="space-y-6">
      {header}
      <AdminToastNotice message={error} kind="error" />

      <AdminFormSection title={name} description={`${otherName} · ${orgTypeLabel(d.type, lang)}`}>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <AdminBadge variant={orgStatusVariant(d.status)}>{orgStatusLabel(d.status, lang)}</AdminBadge>
          {d.status !== "ACTIVE" ? (
            <AdminActionButton type="button" onClick={() => void setStatus("ACTIVE")}>
              {pick("সক্রিয় করুন", "Activate")}
            </AdminActionButton>
          ) : null}
          {d.status === "ACTIVE" ? (
            <AdminActionButton type="button" variant="danger" onClick={() => void setStatus("SUSPENDED")}>
              {pick("স্থগিত করুন", "Suspend")}
            </AdminActionButton>
          ) : null}
          {d.suspendReason ? (
            <span className="text-[var(--pd-admin-muted)]">
              {pick("কারণ:", "Reason:")} {d.suspendReason}
            </span>
          ) : null}
          <span className="text-[var(--pd-admin-muted)]">
            {pick("সদস্যসীমা:", "Seat limit:")} {n(d.maxMembers)}
          </span>
        </div>
      </AdminFormSection>

      <AccessControl organizationId={orgId} />

      <AdminCard
        title={pick("ডেটা অ্যাক্সেস অনুমোদন", "Data access grants")}
        subtitle={pick(
          "অনুমোদন না থাকলে কোনো ডেটা দেখা যায় না। পরিচয়সহ অনুমোদনে কেস নম্বর ও সর্বোচ্চ ৯০ দিনের সময়সীমা বাধ্যতামূলক।",
          "Without a grant no data is visible. An identified grant requires a case number and at most 90 days.",
        )}
        flush
      >
        {d.grants.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={pick("কোনো অনুমোদন নেই", "No grants")}
              description={pick("নিচের ফর্ম থেকে ডেটা অ্যাক্সেস দিন।", "Grant data access with the form below.")}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("ডেটা অ্যাক্সেস অনুমোদন", "Data access grants")}
            headers={[
              pick("ডেটাসেট", "Dataset"),
              pick("স্তর", "Level"),
              pick("ভিত্তি", "Legal basis"),
              pick("মেয়াদ", "Validity"),
              pick("কাজ", "Actions"),
            ]}
            rows={d.grants.map((g) => [
              datasetLabel(g.dataset, lang),
              `${grantLevelLabel(g.level, lang)}${g.caseRef ? ` · ${g.caseRef}` : ""}`,
              g.legalBasis,
              g.revokedAt ? (
                <AdminBadge key="revoked" variant="danger">
                  {pick("প্রত্যাহার", "Revoked")}
                </AdminBadge>
              ) : g.validUntil ? (
                fmt(g.validUntil, lang)
              ) : (
                pick("সীমাহীন", "Unlimited")
              ),
              g.revokedAt ? null : (
                <button
                  key="revoke"
                  type="button"
                  className="text-[#dc2626] underline"
                  onClick={async () => {
                    const reason = await adminPrompt({
                      message: pick("প্রত্যাহারের কারণ", "Reason for revoking"),
                      label: pick("কারণ", "Reason"),
                      required: true,
                      multiline: true,
                    });
                    if (reason) void act(() => adminPost(`data-grants/${g.id}/revoke`, { reason }));
                  }}
                >
                  {pick("প্রত্যাহার", "Revoke")}
                </button>
              ),
            ])}
          />
        )}
      </AdminCard>

      <AdminFormSection
        title={pick("নতুন ডেটা অনুমোদন", "New data grant")}
        description={pick(
          "আইনি বা প্রশাসনিক ভিত্তি ছাড়া অনুমোদন দেওয়া যায় না; প্রতিটি অনুমোদন অডিটে যায়।",
          "A legal or administrative basis is required, and every grant is written to the audit log.",
        )}
      >
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void act(async () => {
              await adminPost(`organizations/${orgId}/grants`, {
                dataset: grant.dataset,
                level: grant.level,
                legalBasis: grant.legalBasis,
                ...(grant.caseRef ? { caseRef: grant.caseRef } : {}),
                ...(grant.validUntil ? { validUntil: new Date(grant.validUntil).toISOString() } : {}),
              });
              setGrant({ ...grant, legalBasis: "", caseRef: "", validUntil: "" });
            });
          }}
        >
          <label className="text-sm">
            {pick("ডেটাসেট", "Dataset")}
            <select value={grant.dataset} onChange={(e) => setGrant({ ...grant, dataset: e.target.value })} className={input}>
              {DATASETS.map((v) => (
                <option key={v} value={v}>
                  {datasetLabel(v, lang)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            {pick("স্তর", "Level")}
            <select value={grant.level} onChange={(e) => setGrant({ ...grant, level: e.target.value })} className={input}>
              {LEVELS.map((v) => (
                <option key={v} value={v}>
                  {grantLevelLabel(v, lang)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm sm:col-span-2">
            {pick("আইনি/প্রশাসনিক ভিত্তি", "Legal / administrative basis")}
            <input
              required
              minLength={5}
              value={grant.legalBasis}
              onChange={(e) => setGrant({ ...grant, legalBasis: e.target.value })}
              className={input}
            />
          </label>
          <label className="text-sm">
            {pick("কেস নম্বর (পরিচয়সহ হলে)", "Case number (for identified grants)")}
            <input value={grant.caseRef} onChange={(e) => setGrant({ ...grant, caseRef: e.target.value })} className={input} />
          </label>
          <label className="text-sm">
            {pick("মেয়াদ শেষ", "Valid until")}
            <input type="date" value={grant.validUntil} onChange={(e) => setGrant({ ...grant, validUntil: e.target.value })} className={input} />
          </label>
          <div>
            <AdminActionButton type="submit">{pick("অনুমোদন দিন", "Grant access")}</AdminActionButton>
          </div>
        </form>
      </AdminFormSection>

      {stepUp.dialog}
    </div>
  );
}

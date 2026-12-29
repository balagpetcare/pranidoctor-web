"use client";

import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { translateDoctorCopy } from "@/components/admin/doctors/doctor-copy";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, Suspense, useCallback, useEffect, useState } from "react";

import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { DoctorErrorState as AdminErrorState } from "@/components/admin/doctors/DoctorErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";

type Role = "DOCTOR" | "AI_TECHNICIAN" | "HEALTH_WORKER";
type Bucket = "PENDING" | "CORRECTION" | "ACTIVE" | "REJECTED" | "SUSPENDED";
type Action = "approve" | "reject" | "request_changes" | "suspend" | "reactivate";

type Row = {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string | null;
  bucket: Bucket;
  reviewNote: string | null;
  reviewedAt: string | null;
  submittedAt: string;
  details: { label: string; value: string }[];
};

type ListData = {
  rows: Row[];
  total: number;
  pendingCounts: Record<Role, number>;
};

const PAGE_SIZE = 20;

const ROLE_TABS: { key: Role | "ALL"; label: string }[] = [
  { key: "ALL", label: "সব" },
  { key: "DOCTOR", label: "ডাক্তার" },
  { key: "AI_TECHNICIAN", label: "এআই টেকনিশিয়ান" },
  { key: "HEALTH_WORKER", label: "প্রাণী স্বাস্থ্যকর্মী" },
];

const BUCKET_TABS: { key: Bucket | "ALL"; label: string }[] = [
  { key: "PENDING", label: "অপেক্ষমান" },
  { key: "CORRECTION", label: "সংশোধন চাওয়া হয়েছে" },
  { key: "ACTIVE", label: "অনুমোদিত" },
  { key: "REJECTED", label: "প্রত্যাখ্যাত" },
  { key: "SUSPENDED", label: "স্থগিত" },
  { key: "ALL", label: "সব" },
];

const ROLE_LABEL: Record<Role, string> = {
  DOCTOR: "ডাক্তার",
  AI_TECHNICIAN: "এআই টেকনিশিয়ান",
  HEALTH_WORKER: "প্রাণী স্বাস্থ্যকর্মী",
};

const BUCKET_LABEL: Record<Bucket, { label: string; variant: AdminBadgeVariant }> = {
  PENDING: { label: "অপেক্ষমান", variant: "warning" },
  CORRECTION: { label: "সংশোধন চাওয়া হয়েছে", variant: "info" },
  ACTIVE: { label: "অনুমোদিত", variant: "success" },
  REJECTED: { label: "প্রত্যাখ্যাত", variant: "danger" },
  SUSPENDED: { label: "স্থগিত", variant: "neutral" },
};

const ACTION_LABEL: Record<Action, string> = {
  approve: "অনুমোদন",
  reject: "প্রত্যাখ্যান",
  request_changes: "সংশোধন চাই",
  suspend: "স্থগিত",
  reactivate: "সক্রিয় করুন",
};

const NOTE_ACTIONS: Action[] = ["reject", "request_changes"];

function actionsFor(bucket: Bucket): Action[] {
  switch (bucket) {
    case "PENDING":
      return ["approve", "request_changes", "reject"];
    case "CORRECTION":
      return ["approve", "reject"];
    case "REJECTED":
      return ["approve"];
    case "ACTIVE":
      return ["suspend"];
    case "SUSPENDED":
      return ["reactivate"];
  }
}

const pill = (active: boolean) =>
  cn(
    "rounded-full px-3 py-1 text-xs font-medium ring-1 transition",
    active
      ? "bg-emerald-600 text-white ring-emerald-700"
      : "bg-zinc-100 text-zinc-800 ring-zinc-200 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-100 dark:ring-zinc-700",
  );

function Queue({ doctorOnly = false, healthWorkerOnly = false, aiTechnicianOnly = false }: {
  doctorOnly?: boolean; healthWorkerOnly?: boolean; aiTechnicianOnly?: boolean;
}) {
  const roleRestricted = healthWorkerOnly || aiTechnicianOnly;
  const { lang, n, pick } = useAdminI18n();
  const tr = useCallback((text: string) => translateDoctorCopy(text, lang), [lang]);
  const params = useSearchParams();
  const initialRole = params.get("role");
  const [role, setRole] = useState<Role | "ALL">(
    healthWorkerOnly ? "HEALTH_WORKER" : aiTechnicianOnly ? "AI_TECHNICIAN" : doctorOnly ? "DOCTOR" : initialRole === "DOCTOR" || initialRole === "AI_TECHNICIAN" || initialRole === "HEALTH_WORKER"
      ? initialRole
      : "ALL",
  );
  const [bucket, setBucket] = useState<Bucket | "ALL">("PENDING");
  const [petOnly, setPetOnly] = useState(false);
  const [baseOnly, setBaseOnly] = useState(false);
  const [workPending, setWorkPending] = useState(doctorOnly);
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<ListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{ row: Row; action: Action } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sp = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
      if (role !== "ALL") sp.set("role", role);
      if (workPending) sp.set("workPending", "1");
      if (bucket !== "ALL" && !petOnly && !baseOnly && !workPending) sp.set("bucket", bucket);
      if (petOnly) sp.set("petPending", "1");
      if (baseOnly) sp.set("basePending", "1");
      if (appliedQ.trim()) sp.set("q", appliedQ.trim());
      setData(await readAdminJson<ListData>(await adminFetch(`/api/admin/partner-verifications?${sp}`)));
    } catch (e) {
      setError(e instanceof Error ? e.message : tr("তালিকা লোড করা যায়নি"));
    } finally {
      setLoading(false);
    }
  }, [role, bucket, petOnly, baseOnly, workPending, appliedQ, offset, tr]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitDecision() {
    if (!pendingAction) return;
    const { row, action } = pendingAction;
    if (NOTE_ACTIONS.includes(action) && !note.trim()) {
      setActionError(tr("কারণ বা নির্দেশনা লিখুন। আবেদনকারী এটি দেখতে পাবেন।"));
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/partner-verifications/${row.role}/${row.id}/decision`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, ...(note.trim() ? { note: note.trim() } : {}) }),
        }),
      );
      setPendingAction(null);
      setNote("");
      await load();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : tr("কাজটি সম্পন্ন হয়নি"));
    } finally {
      setBusy(false);
    }
  }

  function choose(row: Row, action: Action) {
    setPendingAction({ row, action });
    setNote("");
    setActionError(null);
  }

  const counts = data?.pendingCounts;
  const total = data?.total ?? 0;
  const rows = data?.rows ?? [];

  return (
    <div className="space-y-6" lang={lang}>
      <AdminPageHeader
        title={healthWorkerOnly ? pick("স্বাস্থ্যকর্মীর আবেদন যাচাই", "Health worker verification")
          : aiTechnicianOnly ? pick("এআই টেকনিশিয়ান যাচাই", "AI technician verification")
          : doctorOnly ? pick("ডাক্তারের যাচাই তালিকা", "Doctor review inbox") : pick("পার্টনার যাচাই", "Partner verification")}
        description={roleRestricted
          ? pick("আবেদন ও নথি দেখুন। অনুমোদন, প্রত্যাখ্যান বা সংশোধনের নির্দেশনা দিন।", "Review applications and documents. Approve, reject or request changes.")
          : doctorOnly ? pick("অপেক্ষমান তালিকা থেকে ডাক্তারের প্রোফাইল খুলে পেশাগত অনুমোদন দিন।", "Open a doctor’s profile from Pending to review professional approval.") : tr("মোবাইল অ্যাপ থেকে আসা ডাক্তার, এআই টেকনিশিয়ান ও প্রাণী স্বাস্থ্যকর্মীর আবেদন যাচাই। অনুমোদন, প্রত্যাখ্যান বা সংশোধনের নির্দেশনা এখান থেকেই দিন।")}
      />

      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}

      <AdminFormSection
        title={tr("আবেদন তালিকা")}
        description={`${pick("মোট", "Total")} ${n(total)}${
          !doctorOnly && !roleRestricted && counts ? ` · ${pick("অপেক্ষমান: ডাক্তার", "Pending: doctors")} ${n(counts.DOCTOR)}, ${pick("এআই", "AI")} ${n(counts.AI_TECHNICIAN)}, ${pick("স্বাস্থ্যকর্মী", "health workers")} ${n(counts.HEALTH_WORKER)}` : ""
        }`}
      >
        <AdminTable
          className="[&>div.overflow-x-auto]:hidden md:[&>div.overflow-x-auto]:block"
          toolbar={
            <div className="flex flex-col gap-3">
              {!doctorOnly && !roleRestricted ? <div className="flex flex-wrap gap-2">
                {ROLE_TABS.filter((t) => !doctorOnly || t.key === "DOCTOR").map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={pill(role === t.key)}
                    onClick={() => {
                      setRole(t.key);
                      setOffset(0);
                    }}
                  >
                    {tr(t.label) }
                    {counts && t.key !== "ALL" && counts[t.key] > 0 ? ` (${counts[t.key]})` : ""}
                  </button>
                ))}
              </div> : null}
              <div className="flex flex-wrap gap-2">
                {doctorOnly ? <button type="button" className={pill(workPending)} onClick={() => { setWorkPending(true); setPetOnly(false); setBaseOnly(false); setOffset(0); }}>{tr("যাচাই বাকি")}</button> : null}
                {BUCKET_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={pill(!workPending && !petOnly && !baseOnly && bucket === t.key)}
                    onClick={() => {
                      setBucket(t.key);
                      setWorkPending(false);
                      setPetOnly(false);
                      setBaseOnly(false);
                      setOffset(0);
                    }}
                  >
                    {tr(t.label) }
                  </button>
                ))}
                {!roleRestricted && <><button
                  type="button"
                  className={pill(petOnly)}
                  onClick={() => {
                    setPetOnly(true);
                    setWorkPending(false);
                    setBaseOnly(false);
                    setRole("DOCTOR");
                    setOffset(0);
                  }}
                >
                  {tr("পোষা প্রাণী ট্র্যাক অপেক্ষমান")}
                </button>
                <button type="button" className={pill(baseOnly)} onClick={() => { setWorkPending(false); setBaseOnly(true); setPetOnly(false); setRole("DOCTOR"); setOffset(0); }}>
                  {tr("হোম ভিজিট লোকেশন অপেক্ষমান")}
                </button></>}
              </div>
              <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setAppliedQ(q);
                  setOffset(0);
                }}
              >
                <input
                  className="min-w-[220px] flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={tr("নাম, ইমেইল বা ফোন দিয়ে খুঁজুন")}
                />
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  {tr("খুঁজুন")}
                </button>
              </form>
              <div className="space-y-2 md:hidden">
                {rows.map((r) => <div key={r.role + r.id} className="rounded-lg border border-[var(--pd-admin-border)] p-3">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <strong>{r.name}</strong>
                    <AdminBadge variant={BUCKET_LABEL[r.bucket].variant}>{tr(BUCKET_LABEL[r.bucket].label) }</AdminBadge>
                  </div>
                  <div className="mt-2 break-words text-sm">{tr(ROLE_LABEL[r.role])} · {r.email}</div>
                  <div className="text-sm">{r.phone ?? "—"}</div>
                  <Link href={r.role === "DOCTOR" ? `/admin/doctors/${r.id}?section=verification` : `/admin/partner-verifications/${r.role}/${r.id}`} className="btn btn-light btn-sm mt-2">{r.role === "DOCTOR" ? pick("পেশাগত অনুমোদন", "Professional approval") : tr("বিস্তারিত ও ডকুমেন্ট")}</Link>
                </div>)}
              </div>
            </div>
          }
        >
          <thead className="bg-zinc-50 text-xs text-zinc-600 dark:bg-zinc-900/60 dark:text-zinc-400">
            <tr>
              <th className="px-4 py-2">{tr("আবেদনকারী")}</th>
              <th className="px-4 py-2">{tr("ভূমিকা")}</th>
              <th className="px-4 py-2">{tr("যোগাযোগ")}</th>
              <th className="px-4 py-2">{tr("অবস্থা")}</th>
              <th className="px-4 py-2">{tr("আবেদনের সময়")}</th>
              <th className="px-4 py-2 text-right">{tr("কাজ")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {rows.map((r) => {
              const open = openId === r.id;
              const b = BUCKET_LABEL[r.bucket];
              return (
                <Fragment key={`${r.role}-${r.id}`}>
                  <tr className="align-top hover:bg-zinc-50/80 dark:hover:bg-zinc-900/40">
                    <td className="px-4 py-2 font-medium">
                      <button
                        type="button"
                        className="text-left text-emerald-700 hover:underline dark:text-emerald-400"
                        onClick={() => setOpenId(open ? null : r.id)}
                      >
                        {r.name}
                      </button>
                    </td>
                    <td className="px-4 py-2">
                      <AdminBadge variant="neutral">{tr(ROLE_LABEL[r.role]) }</AdminBadge>
                    </td>
                    <td className="px-4 py-2 text-xs">
                      <div>{r.email}</div>
                      <div>{r.phone ?? "—"}</div>
                    </td>
                    <td className="px-4 py-2">
                      <AdminBadge variant={b.variant}>{tr(b.label) }</AdminBadge>
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {new Date(r.submittedAt).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {r.role === "DOCTOR" && <Link href={`/admin/doctors/${r.id}?section=verification`}
                          className="rounded-md border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700">
                          {pick("পেশাগত অনুমোদন", "Professional approval")}
                        </Link>}
                        <Link
                          href={`/admin/partner-verifications/${r.role}/${r.id}`}
                          className="rounded-md border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700"
                        >
                          {tr("বিস্তারিত ও ডকুমেন্ট")}
                        </Link>
                        {(!workPending ? actionsFor(r.bucket) : []).map((a) => (
                          <button
                            key={a}
                            type="button"
                            className={cn(
                              "rounded-md px-2 py-1 text-xs font-medium text-white",
                              a === "approve" || a === "reactivate"
                                ? "bg-emerald-600 hover:bg-emerald-700"
                                : a === "reject"
                                  ? "bg-red-600 hover:bg-red-700"
                                  : "bg-zinc-700 hover:bg-zinc-800",
                            )}
                            onClick={() => choose(r, a)}
                          >
                            {tr(ACTION_LABEL[a]) }
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                  {open ? (
                    <tr className="bg-zinc-50/60 dark:bg-zinc-900/30">
                      <td colSpan={6} className="px-4 py-3">
                        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                          {r.details.map((d) => (
                            <div key={d.label}>
                              <dt className="text-xs text-zinc-500">{d.label}</dt>
                              <dd className="whitespace-pre-wrap">{d.value}</dd>
                            </div>
                          ))}
                        </dl>
                        {r.reviewNote ? (
                          <p className="mt-3 rounded-md bg-amber-50 p-2 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
                            <span className="font-medium">{tr("সর্বশেষ মন্তব্য:")} </span>
                            {r.reviewNote}
                          </p>
                        ) : null}
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </AdminTable>

        {loading && rows.length === 0 ? <AdminLoadingState message={tr("আবেদন লোড হচ্ছে…")} /> : null}
        {!loading && !error && rows.length === 0 ? (
          <div className="pt-4">
            <AdminEmptyState
              title={tr("কোনো আবেদন নেই")}
              description={tr("এই ফিল্টারে কোনো আবেদন মেলেনি।")}
            />
          </div>
        ) : null}

        {total > PAGE_SIZE ? (
          <div className="mt-4 flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400">
            <span>
              {offset + 1}–{Math.min(offset + rows.length, total)} / {total}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={offset === 0 || loading}
                className="rounded-lg border border-zinc-300 px-3 py-1 disabled:opacity-40 dark:border-zinc-700"
                onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}
              >
                {tr("পূর্ববর্তী")}
              </button>
              <button
                type="button"
                disabled={offset + PAGE_SIZE >= total || loading}
                className="rounded-lg border border-zinc-300 px-3 py-1 disabled:opacity-40 dark:border-zinc-700"
                onClick={() => setOffset((o) => o + PAGE_SIZE)}
              >
                {tr("পরবর্তী")}
              </button>
            </div>
          </div>
        ) : null}
      </AdminFormSection>

      {pendingAction ? (
        <AdminModal
          title={`${ACTION_LABEL[pendingAction.action]} — ${pendingAction.row.name}`}
          description={`${ROLE_LABEL[pendingAction.row.role]}${
            NOTE_ACTIONS.includes(pendingAction.action)
              ? tr("। কারণ বা কী সংশোধন করতে হবে লিখুন; আবেদনকারী লগইন করে এটি দেখবেন।")
              : tr("। চাইলে মন্তব্য যোগ করতে পারেন।")
          }`}
          onClose={() => {
            if (!busy) setPendingAction(null);
          }}
          footer={
            <>
              <button
                type="button"
                disabled={busy}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
                onClick={() => setPendingAction(null)}
              >
                {tr("বাতিল")}
              </button>
              <button
                type="button"
                disabled={busy}
                className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                onClick={() => void submitDecision()}
              >
                {busy ? tr("অপেক্ষা করুন…") : tr("নিশ্চিত করুন")}
              </button>
            </>
          }
        >
          <textarea
            className="h-28 w-full rounded-lg border border-zinc-300 p-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={tr("মন্তব্য / প্রয়োজনীয় কাগজপত্র / কারণ")}
          />
          {actionError ? <AdminToastNotice message={actionError} kind="error" /> : null}
        </AdminModal>
      ) : null}
    </div>
  );
}

export function PartnerVerificationQueue({ doctorOnly = false, healthWorkerOnly = false, aiTechnicianOnly = false }: {
  doctorOnly?: boolean; healthWorkerOnly?: boolean; aiTechnicianOnly?: boolean;
}) {
  return (
    <Suspense fallback={<AdminLoadingState message="লোড হচ্ছে…" />}>
      <Queue doctorOnly={doctorOnly} healthWorkerOnly={healthWorkerOnly} aiTechnicianOnly={aiTechnicianOnly} />
    </Suspense>
  );
}

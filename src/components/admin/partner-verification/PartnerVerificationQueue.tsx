"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, Suspense, useCallback, useEffect, useState } from "react";

import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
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

function Queue() {
  const params = useSearchParams();
  const initialRole = params.get("role");
  const [role, setRole] = useState<Role | "ALL">(
    initialRole === "DOCTOR" || initialRole === "AI_TECHNICIAN" || initialRole === "HEALTH_WORKER"
      ? initialRole
      : "ALL",
  );
  const [bucket, setBucket] = useState<Bucket | "ALL">("PENDING");
  const [petOnly, setPetOnly] = useState(false);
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
      if (bucket !== "ALL" && !petOnly) sp.set("bucket", bucket);
      if (petOnly) sp.set("petPending", "1");
      if (appliedQ.trim()) sp.set("q", appliedQ.trim());
      setData(await readAdminJson<ListData>(await adminFetch(`/api/admin/partner-verifications?${sp}`)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "তালিকা লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  }, [role, bucket, petOnly, appliedQ, offset]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitDecision() {
    if (!pendingAction) return;
    const { row, action } = pendingAction;
    if (NOTE_ACTIONS.includes(action) && !note.trim()) {
      setActionError("কারণ বা নির্দেশনা লিখুন। আবেদনকারী এটি দেখতে পাবেন।");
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
      setActionError(e instanceof Error ? e.message : "কাজটি সম্পন্ন হয়নি");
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
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="মেডিকেল টিম ভেরিফিকেশন"
        description="মোবাইল অ্যাপ থেকে আসা ডাক্তার, এআই টেকনিশিয়ান ও প্রাণী স্বাস্থ্যকর্মীর আবেদন যাচাই। অনুমোদন, প্রত্যাখ্যান বা সংশোধনের নির্দেশনা এখান থেকেই দিন।"
      />

      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}

      <AdminFormSection
        title="আবেদন তালিকা"
        description={`মোট ${total}${
          counts
            ? ` · অপেক্ষমান: ডাক্তার ${counts.DOCTOR}, এআই ${counts.AI_TECHNICIAN}, স্বাস্থ্যকর্মী ${counts.HEALTH_WORKER}`
            : ""
        }`}
      >
        <AdminTable
          toolbar={
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {ROLE_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={pill(role === t.key)}
                    onClick={() => {
                      setRole(t.key);
                      setOffset(0);
                    }}
                  >
                    {t.label}
                    {counts && t.key !== "ALL" && counts[t.key] > 0 ? ` (${counts[t.key]})` : ""}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {BUCKET_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={pill(!petOnly && bucket === t.key)}
                    onClick={() => {
                      setBucket(t.key);
                      setPetOnly(false);
                      setOffset(0);
                    }}
                  >
                    {t.label}
                  </button>
                ))}
                <button
                  type="button"
                  className={pill(petOnly)}
                  onClick={() => {
                    setPetOnly(true);
                    setRole("DOCTOR");
                    setOffset(0);
                  }}
                >
                  পোষা প্রাণী ট্র্যাক অপেক্ষমান
                </button>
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
                  placeholder="নাম, ইমেইল বা ফোন দিয়ে খুঁজুন"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  খুঁজুন
                </button>
              </form>
            </div>
          }
        >
          <thead className="bg-zinc-50 text-xs text-zinc-600 dark:bg-zinc-900/60 dark:text-zinc-400">
            <tr>
              <th className="px-4 py-2">আবেদনকারী</th>
              <th className="px-4 py-2">ভূমিকা</th>
              <th className="px-4 py-2">যোগাযোগ</th>
              <th className="px-4 py-2">অবস্থা</th>
              <th className="px-4 py-2">আবেদনের সময়</th>
              <th className="px-4 py-2 text-right">কাজ</th>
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
                      <AdminBadge variant="neutral">{ROLE_LABEL[r.role]}</AdminBadge>
                    </td>
                    <td className="px-4 py-2 text-xs">
                      <div>{r.email}</div>
                      <div>{r.phone ?? "—"}</div>
                    </td>
                    <td className="px-4 py-2">
                      <AdminBadge variant={b.variant}>{b.label}</AdminBadge>
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {new Date(r.submittedAt).toLocaleString("bn-BD")}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link
                          href={`/admin/partner-verifications/${r.role}/${r.id}`}
                          className="rounded-md border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700"
                        >
                          বিস্তারিত ও ডকুমেন্ট
                        </Link>
                        {actionsFor(r.bucket).map((a) => (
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
                            {ACTION_LABEL[a]}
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
                            <span className="font-medium">সর্বশেষ মন্তব্য: </span>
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

        {loading && rows.length === 0 ? <AdminLoadingState message="আবেদন লোড হচ্ছে…" /> : null}
        {!loading && !error && rows.length === 0 ? (
          <div className="pt-4">
            <AdminEmptyState
              title="কোনো আবেদন নেই"
              description="এই ফিল্টারে কোনো আবেদন মেলেনি।"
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
                পূর্ববর্তী
              </button>
              <button
                type="button"
                disabled={offset + PAGE_SIZE >= total || loading}
                className="rounded-lg border border-zinc-300 px-3 py-1 disabled:opacity-40 dark:border-zinc-700"
                onClick={() => setOffset((o) => o + PAGE_SIZE)}
              >
                পরবর্তী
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
              ? "। কারণ বা কী সংশোধন করতে হবে লিখুন; আবেদনকারী লগইন করে এটি দেখবেন।"
              : "। চাইলে মন্তব্য যোগ করতে পারেন।"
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
                বাতিল
              </button>
              <button
                type="button"
                disabled={busy}
                className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                onClick={() => void submitDecision()}
              >
                {busy ? "অপেক্ষা করুন…" : "নিশ্চিত করুন"}
              </button>
            </>
          }
        >
          <textarea
            className="h-28 w-full rounded-lg border border-zinc-300 p-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="মন্তব্য / প্রয়োজনীয় কাগজপত্র / কারণ"
          />
          {actionError ? <p className="text-sm text-red-600">{actionError}</p> : null}
        </AdminModal>
      ) : null}
    </div>
  );
}

export function PartnerVerificationQueue() {
  return (
    <Suspense fallback={<AdminLoadingState message="লোড হচ্ছে…" />}>
      <Queue />
    </Suspense>
  );
}

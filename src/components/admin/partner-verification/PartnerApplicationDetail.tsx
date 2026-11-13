"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";

type Role = "DOCTOR" | "AI_TECHNICIAN" | "HEALTH_WORKER";
type Bucket = "PENDING" | "CORRECTION" | "ACTIVE" | "REJECTED" | "SUSPENDED";
type DocState = "MISSING" | "PENDING_REVIEW" | "APPROVED" | "REJECTED";
type Action = "approve" | "reject" | "request_changes" | "suspend" | "reactivate";

type Detail = {
  row: {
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
  checklist: { type: string; labelBn: string; hintBn: string; required: boolean; state: DocState; count: number }[];
  documents: {
    id: string;
    type: string;
    title: string | null;
    reviewStatus: Exclude<DocState, "MISSING">;
    reviewNote: string | null;
    createdAt: string;
    fileId: string;
    mimeType: string;
    sizeBytes: number;
    originalName: string;
  }[];
  legacyDocuments: { id: string; type: string; title: string; reviewStatus: string; fileId: string; mimeType: string | null }[];
  tracks: {
    kind: "CATTLE_GOAT" | "POULTRY_DUCK" | "PET";
    status: "PENDING_VERIFICATION" | "ACTIVE" | "SUSPENDED" | "REJECTED";
    reviewNote: string | null;
    needsCorrection: boolean;
    practiceName: string | null;
    practiceType: string | null;
    practiceAddress: string | null;
    practiceLicenseNo: string | null;
    petSpecies?: string[];
    yearsPracticing: number | null;
    monthlyCases: number | null;
  }[];
};

const PET_SPECIES_LABEL: Record<string, string> = { cat: "বিড়াল", dog: "কুকুর", bird: "পাখি", other_pet: "অন্যান্য পোষা প্রাণী" };

const TRACK_LABEL: Record<string, string> = {
  CATTLE_GOAT: "গরু-ছাগল",
  POULTRY_DUCK: "হাঁস-মুরগি",
  PET: "পোষা প্রাণী",
};
const PRACTICE_TYPE: Record<string, string> = {
  CLINIC: "ক্লিনিক",
  HOSPITAL: "পোষা প্রাণীর হাসপাতাল",
  HOME_BASED: "বাসা/চেম্বার",
  OTHER: "অন্যান্য",
};
const TRACK_STATUS: Record<string, { label: string; variant: AdminBadgeVariant }> = {
  PENDING_VERIFICATION: { label: "অপেক্ষমান", variant: "warning" },
  ACTIVE: { label: "অনুমোদিত", variant: "success" },
  SUSPENDED: { label: "স্থগিত", variant: "neutral" },
  REJECTED: { label: "প্রত্যাখ্যাত", variant: "danger" },
};

const ROLE_LABEL: Record<Role, string> = {
  DOCTOR: "ডাক্তার",
  AI_TECHNICIAN: "এআই টেকনিশিয়ান",
  HEALTH_WORKER: "প্রাণী স্বাস্থ্যকর্মী",
};
const BUCKET: Record<Bucket, { label: string; variant: AdminBadgeVariant }> = {
  PENDING: { label: "অপেক্ষমান", variant: "warning" },
  CORRECTION: { label: "সংশোধন চাওয়া হয়েছে", variant: "info" },
  ACTIVE: { label: "অনুমোদিত", variant: "success" },
  REJECTED: { label: "প্রত্যাখ্যাত", variant: "danger" },
  SUSPENDED: { label: "স্থগিত", variant: "neutral" },
};
const DOC_STATE: Record<DocState, { label: string; variant: AdminBadgeVariant }> = {
  MISSING: { label: "জমা হয়নি", variant: "danger" },
  PENDING_REVIEW: { label: "যাচাই বাকি", variant: "warning" },
  APPROVED: { label: "গৃহীত", variant: "success" },
  REJECTED: { label: "বাতিল", variant: "danger" },
};
const ACTION_LABEL: Record<Action, string> = {
  approve: "অনুমোদন দিন",
  request_changes: "সংশোধন/বাড়তি কাগজ চাই",
  reject: "প্রত্যাখ্যান",
  suspend: "স্থগিত করুন",
  reactivate: "সক্রিয় করুন",
};
const TYPE_LABEL: Record<string, string> = {
  NID_FRONT: "এনআইডি (সামনে)",
  NID_BACK: "এনআইডি (পিছনে)",
  SELFIE: "সেলফি",
  BVC_CERTIFICATE: "বিভিসি সনদ",
  DEGREE_CERTIFICATE: "ডিগ্রি সনদ",
  TRAINING_CERTIFICATE: "প্রশিক্ষণ সনদ",
  AI_CERTIFICATE: "এআই প্রশিক্ষণ সনদ",
  EXPERIENCE_PROOF: "অভিজ্ঞতার প্রমাণ",
  PET_EXPERIENCE_CERTIFICATE: "পোষা প্রাণীর অভিজ্ঞতার সনদ",
  PET_PRACTICE_PROOF: "প্র্যাকটিসের জায়গার প্রমাণ",
  PET_CLINIC_PHOTO: "ক্লিনিকের ছবি",
  SIGNATURE: "স্বাক্ষর",
  STAMP_SEAL: "সিল/স্ট্যাম্প",
  ORGANIZATION_ID: "প্রতিষ্ঠানের পরিচয়পত্র",
  OTHER: "অন্যান্য",
  PROFILE_PHOTO: "প্রোফাইল ছবি",
  COMPANY_ID: "প্রতিষ্ঠানের আইডি",
  COVER_IMAGE: "কভার ছবি",
};

function actionsFor(b: Bucket): Action[] {
  switch (b) {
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

const fileUrl = (id: string) => `/api/admin/uploads/${id}`;

function Preview({ fileId, mime, name }: { fileId: string; mime: string | null; name: string }) {
  const isImage = mime?.startsWith("image/");
  return (
    <a href={fileUrl(fileId)} target="_blank" rel="noreferrer" className="block">
      {isImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={fileUrl(fileId)}
          alt={name}
          className="h-40 w-full rounded-lg border border-zinc-200 object-cover dark:border-zinc-700"
        />
      ) : (
        <div className="flex h-40 w-full items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-sm text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900">
          {mime === "application/pdf" ? "PDF খুলুন" : "ফাইল খুলুন"}
        </div>
      )}
    </a>
  );
}

export function PartnerApplicationDetail({ role, id }: { role: string; id: string }) {
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [docNote, setDocNote] = useState<Record<string, string>>({});
  const [trackNote, setTrackNote] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await readAdminJson<Detail>(await adminFetch(`/api/admin/partner-verifications/${role}/${id}`)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "তথ্য লোড করা যায়নি");
    }
  }, [role, id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function post(url: string, body: unknown, after?: () => void) {
    setBusy(true);
    setMsg(null);
    try {
      await readAdminJson(
        await adminFetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      after?.();
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "কাজটি সম্পন্ন হয়নি");
    } finally {
      setBusy(false);
    }
  }

  const decide = (action: Action) => {
    if ((action === "reject" || action === "request_changes") && !note.trim()) {
      setMsg("কারণ বা কী কী কাগজ/সংশোধন লাগবে তা লিখুন। আবেদনকারী এটি দেখতে পাবেন।");
      return;
    }
    void post(
      `/api/admin/partner-verifications/${role}/${id}/decision`,
      { action, ...(note.trim() ? { note: note.trim() } : {}) },
      () => setNote(""),
    );
  };

  const decideDoc = (docId: string, action: "approve" | "reject") => {
    const n = docNote[docId]?.trim();
    if (action === "reject" && !n) {
      setMsg("ডকুমেন্ট বাতিলের কারণ লিখুন।");
      return;
    }
    void post(`/api/admin/partner-documents/${docId}/decision`, { action, ...(n ? { note: n } : {}) });
  };

  const decideTrack = (kind: string, action: Action) => {
    const n = trackNote[kind]?.trim();
    if ((action === "reject" || action === "request_changes") && !n) {
      setMsg("ট্র্যাকের সিদ্ধান্তে কারণ বা নির্দেশনা লিখুন।");
      return;
    }
    void post(`/api/admin/partner-verifications/${role}/${id}/tracks/${kind}/decision`, {
      action,
      ...(n ? { note: n } : {}),
    });
  };

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <AdminLoadingState message="আবেদন লোড হচ্ছে…" />;

  const { row } = data;
  const b = BUCKET[row.bucket];

  return (
    <div className="space-y-6" lang="bn">
      <Link
        href={`/admin/partner-verifications?role=${row.role}`}
        className="text-sm text-emerald-700 hover:underline dark:text-emerald-400"
      >
        ← ভেরিফিকেশন তালিকা
      </Link>
      <AdminPageHeader
        title={row.name}
        description={`${ROLE_LABEL[row.role]} · ${row.email}${row.phone ? ` · ${row.phone}` : ""} · আবেদন ${new Date(row.submittedAt).toLocaleString("bn-BD")}`}
        actions={<AdminBadge variant={b.variant}>{b.label}</AdminBadge>}
      />

      <AdminFormSection title="আবেদনের তথ্য" description="আবেদনকারীর দেওয়া পেশাগত তথ্য">
        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          {row.details.map((d) => (
            <div key={d.label}>
              <dt className="text-xs text-zinc-500">{d.label}</dt>
              <dd className="whitespace-pre-wrap">{d.value}</dd>
            </div>
          ))}
        </dl>
      </AdminFormSection>

      {data.tracks.length > 0 ? (
        <AdminFormSection
          title="প্র্যাকটিস ট্র্যাক"
          description="গরু-ছাগল ও হাঁস-মুরগি ডাক্তারের মূল অনুমোদনের সাথে সক্রিয় হয়। পোষা প্রাণীর জন্য আলাদা সিদ্ধান্ত লাগে।"
        >
          <div className="space-y-4">
            {data.tracks.map((t) => (
              <div key={t.kind} className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{TRACK_LABEL[t.kind]}</span>
                  <AdminBadge variant={TRACK_STATUS[t.status]?.variant ?? "neutral"}>
                    {t.needsCorrection ? "সংশোধন চাওয়া হয়েছে" : (TRACK_STATUS[t.status]?.label ?? t.status)}
                  </AdminBadge>
                </div>
                {t.kind === "PET" ? (
                  <dl className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                    {[
                      ["প্র্যাকটিসের নাম", t.practiceName],
                      ["ধরন", t.practiceType ? (PRACTICE_TYPE[t.practiceType] ?? t.practiceType) : null],
                      ["ঠিকানা", t.practiceAddress],
                      ["লাইসেন্স/নিবন্ধন নম্বর", t.practiceLicenseNo],
                      ["যে পোষা প্রাণীর চিকিৎসা করেন", (t.petSpecies ?? []).map((x) => PET_SPECIES_LABEL[x] ?? x).join(", ")],
                      ["কত বছর ধরে", t.yearsPracticing],
                      ["মাসে গড় কেস", t.monthlyCases],
                    ]
                      .filter(([, v]) => v !== null && v !== undefined && v !== "")
                      .map(([k, v]) => (
                        <div key={String(k)}>
                          <dt className="text-xs text-zinc-500">{k}</dt>
                          <dd>{String(v)}</dd>
                        </div>
                      ))}
                  </dl>
                ) : null}
                {t.reviewNote ? (
                  <p className="mt-2 text-sm text-amber-900 dark:text-amber-200">মন্তব্য: {t.reviewNote}</p>
                ) : null}
                <input
                  className="mt-2 w-full rounded-md border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                  placeholder="মন্তব্য (প্রত্যাখ্যান বা সংশোধনে বাধ্যতামূলক)"
                  value={trackNote[t.kind] ?? ""}
                  onChange={(e) => setTrackNote((m) => ({ ...m, [t.kind]: e.target.value }))}
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {(t.status === "PENDING_VERIFICATION"
                    ? (["approve", "request_changes", "reject"] as Action[])
                    : t.status === "ACTIVE"
                      ? (["suspend"] as Action[])
                      : t.status === "SUSPENDED"
                        ? (["reactivate"] as Action[])
                        : (["approve"] as Action[])
                  ).map((a) => (
                    <button
                      key={a}
                      type="button"
                      disabled={busy}
                      onClick={() => decideTrack(t.kind, a)}
                      className={cn(
                        "rounded-md px-3 py-1 text-xs font-medium text-white disabled:opacity-50",
                        a === "approve" || a === "reactivate"
                          ? "bg-emerald-600"
                          : a === "reject"
                            ? "bg-red-600"
                            : "bg-zinc-700",
                      )}
                    >
                      {ACTION_LABEL[a]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </AdminFormSection>
      ) : null}

      <AdminFormSection title="ডকুমেন্ট চেকলিস্ট" description="* চিহ্নিতগুলো বাধ্যতামূলক">
        <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {data.checklist.map((c) => (
            <li key={c.type} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <div>
                <span className="font-medium">
                  {c.labelBn}
                  {c.required ? " *" : ""}
                </span>
                <span className="ml-2 text-xs text-zinc-500">{c.hintBn}</span>
              </div>
              <AdminBadge variant={DOC_STATE[c.state].variant}>
                {DOC_STATE[c.state].label}
                {c.count > 1 ? ` (${c.count})` : ""}
              </AdminBadge>
            </li>
          ))}
        </ul>
      </AdminFormSection>

      <AdminFormSection title="জমা দেওয়া ডকুমেন্ট" description={`মোট ${data.documents.length}টি`}>
        {data.documents.length === 0 ? (
          <p className="text-sm text-zinc-500">এখনো কোনো ডকুমেন্ট জমা হয়নি।</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.documents.map((d) => (
              <div key={d.id} className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
                <Preview fileId={d.fileId} mime={d.mimeType} name={d.originalName} />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{TYPE_LABEL[d.type] ?? d.type}</span>
                  <AdminBadge variant={DOC_STATE[d.reviewStatus].variant}>{DOC_STATE[d.reviewStatus].label}</AdminBadge>
                </div>
                <p className="truncate text-xs text-zinc-500">
                  {d.originalName} · {new Date(d.createdAt).toLocaleDateString("bn-BD")}
                </p>
                {d.reviewNote ? <p className="text-xs text-red-700 dark:text-red-300">{d.reviewNote}</p> : null}
                <input
                  className="w-full rounded-md border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                  placeholder="বাতিলের কারণ (বাতিল করলে বাধ্যতামূলক)"
                  value={docNote[d.id] ?? ""}
                  onChange={(e) => setDocNote((m) => ({ ...m, [d.id]: e.target.value }))}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    className="rounded-md bg-emerald-600 px-2 py-1 text-xs font-medium text-white disabled:opacity-50"
                    onClick={() => decideDoc(d.id, "approve")}
                  >
                    গ্রহণ
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white disabled:opacity-50"
                    onClick={() => decideDoc(d.id, "reject")}
                  >
                    বাতিল
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminFormSection>

      {data.legacyDocuments.length > 0 ? (
        <AdminFormSection title="আগের আবেদন প্রক্রিয়ার ডকুমেন্ট" description="এআই টেকনিশিয়ানের আগের আবেদন থেকে (শুধু দেখার জন্য)">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.legacyDocuments.map((d) => (
              <div key={d.id} className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
                <Preview fileId={d.fileId} mime={d.mimeType} name={d.title} />
                <div className="text-sm font-medium">{TYPE_LABEL[d.type] ?? d.title}</div>
                <AdminBadge variant="neutral">{d.reviewStatus}</AdminBadge>
              </div>
            ))}
          </div>
        </AdminFormSection>
      ) : null}

      <AdminFormSection title="সিদ্ধান্ত" description="সংশোধন বা প্রত্যাখ্যানে লেখা মন্তব্য আবেদনকারী অ্যাপে লগইন করে দেখবেন।">
        {row.reviewNote ? (
          <p className="mb-3 rounded-md bg-amber-50 p-2 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
            <span className="font-medium">সর্বশেষ মন্তব্য: </span>
            {row.reviewNote}
          </p>
        ) : null}
        <textarea
          className="h-24 w-full rounded-lg border border-zinc-300 p-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="মন্তব্য — যেমন: এনআইডির পিছনের পাশ স্পষ্ট নয়, বিভিসি সনদ যোগ করুন"
        />
        {msg ? <p className="mt-2 text-sm text-red-600">{msg}</p> : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {actionsFor(row.bucket).map((a) => (
            <button
              key={a}
              type="button"
              disabled={busy}
              onClick={() => decide(a)}
              className={cn(
                "rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50",
                a === "approve" || a === "reactivate"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : a === "reject"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-zinc-700 hover:bg-zinc-800",
              )}
            >
              {ACTION_LABEL[a]}
            </button>
          ))}
        </div>
      </AdminFormSection>
    </div>
  );
}

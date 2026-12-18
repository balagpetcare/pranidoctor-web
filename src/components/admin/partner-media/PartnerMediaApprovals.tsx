"use client";

import { adminToast as toast } from "@/lib/admin/toast";
import { useCallback, useEffect, useState } from "react";

import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Slot = { current: string | null; pending: string | null };
type Row = {
  userId: string;
  name: string;
  phone: string | null;
  role: "DOCTOR" | "AI_TECHNICIAN" | "HEALTH_WORKER";
  submittedAt: string | null;
  photo: Slot;
  cover: Slot;
};
type Page = { rows: Row[]; total: number };
type Kind = "photo" | "cover";

type Addr = { districtName: string | null; upazilaName: string | null; text: string | null };
const LINK_LABEL: Record<string, string> = {
  facebook: "ফেসবুক", youtube: "ইউটিউব", instagram: "ইনস্টাগ্রাম", whatsapp: "হোয়াটসঅ্যাপ",
  tiktok: "টিকটক", linkedin: "লিংকডইন", telegram: "টেলিগ্রাম", website: "ওয়েবসাইট",
};
const addrText = (a: Addr) => [a.upazilaName, a.districtName].filter(Boolean).join(", ") + (a.text ? ` — ${a.text}` : "") || "—";

type Profile = {
  displayName: string | null;
  bio: string | null;
  experienceYears: number | null;
  workplaceName: string | null;
  workplaceAddress: string | null;
  permanentAddress: Addr;
  presentAddress: Addr;
  languages: string[];
  specialities: string[];
  experiences: { title: string; organization: string; from: string | null; to: string | null }[];
  education: { degree: string; institute: string; year: number | null }[];
  links: Record<string, string | null>;
  completeness: { percent: number; missing: string[] };
};

const ROLE_BN: Record<Row["role"], string> = {
  DOCTOR: "ডাক্তার",
  AI_TECHNICIAN: "এআই টেকনিশিয়ান",
  HEALTH_WORKER: "প্রাণী স্বাস্থ্যকর্মী",
};

const post = (url: string, body: unknown) =>
  adminFetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** Image paths come back relative to the API; the admin web proxies `/api/*` to it. */
const src = (u: string | null) => u;

export function PartnerMediaApprovals() {
  const [data, setData] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await readAdminJson<Page>(await adminFetch("/api/admin/partner-media?limit=50")));
    } catch (err) {
      setError(err instanceof Error ? err.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function decide(userId: string, kind: Kind, action: "approve" | "reject") {
    const key = `${userId}:${kind}`;
    const note = notes[key]?.trim();
    if (action === "reject" && !note) {
      toast.error("প্রত্যাখ্যানের কারণ লিখুন।");
      return;
    }
    setBusy(true);
    try {
      await readAdminJson(await post(`/api/admin/partner-media/${userId}`, { kind, action, ...(note ? { note } : {}) }));
      toast.success(action === "approve" ? "অনুমোদিত" : "প্রত্যাখ্যাত");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "কাজটি সম্পন্ন হয়নি");
    } finally {
      setBusy(false);
    }
  }

  async function toggleProfile(userId: string) {
    if (open === userId) {
      setOpen(null);
      return;
    }
    setOpen(userId);
    setProfile(null);
    try {
      setProfile(await readAdminJson<Profile>(await adminFetch(`/api/admin/partner-media/${userId}`)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "প্রোফাইল খোলা যায়নি");
    }
  }

  const slot = (r: Row, kind: Kind, label: string) => {
    const s = kind === "photo" ? r.photo : r.cover;
    if (!s.pending) return null;
    const key = `${r.userId}:${kind}`;
    return (
      <div key={kind} className="space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
        <p className="text-sm font-medium">{label}</p>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="mb-1 text-xs text-zinc-500">বর্তমান (গ্রাহকরা দেখছেন)</p>
            {s.current ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src(s.current) ?? ""} alt="বর্তমান" className="h-32 w-full rounded-md object-cover" />
            ) : (
              <div className="grid h-32 place-items-center rounded-md bg-zinc-100 text-xs text-zinc-500 dark:bg-zinc-900">নেই</div>
            )}
          </div>
          <div>
            <p className="mb-1 text-xs text-emerald-700 dark:text-emerald-300">নতুন (অপেক্ষমাণ)</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src(s.pending) ?? ""} alt="নতুন" className="h-32 w-full rounded-md object-cover" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            className="min-w-[160px] flex-1 rounded-md border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
            placeholder="প্রত্যাখ্যানের কারণ"
            value={notes[key] ?? ""}
            onChange={(e) => setNotes((m) => ({ ...m, [key]: e.target.value }))}
          />
          <button type="button" disabled={busy} className="pd-larkon-btn pd-larkon-btn--success pd-larkon-btn--sm" onClick={() => void decide(r.userId, kind, "approve")}>
            অনুমোদন
          </button>
          <button type="button" disabled={busy} className="pd-larkon-btn pd-larkon-btn--danger pd-larkon-btn--sm" onClick={() => void decide(r.userId, kind, "reject")}>
            প্রত্যাখ্যান
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="সেবাদাতার প্রোফাইল ছবি অনুমোদন"
        description="ডাক্তার, এআই টেকনিশিয়ান ও স্বাস্থ্যকর্মীর নতুন প্রোফাইল ও কভার ছবি অনুমোদনের আগে গ্রাহকরা পুরোনো ছবিই দেখেন।"
      />
      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {!data && !error ? <AdminLoadingState message="লোড হচ্ছে…" /> : null}
      {data ? (
        <AdminFormSection title="অপেক্ষমাণ ছবি" description={`মোট ${data.total} জন`}>
          {data.rows.length === 0 ? (
            <AdminEmptyState title="কোনো ছবি নেই" description="অপেক্ষমাণ কিছু নেই।" />
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {data.rows.map((r) => (
                <li key={r.userId} className="space-y-3 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {r.name} <span className="text-xs font-normal text-zinc-500">· {ROLE_BN[r.role]}{r.phone ? ` · ${r.phone}` : ""}</span>
                    </p>
                    <button type="button" className="pd-larkon-btn pd-larkon-btn--sm" onClick={() => void toggleProfile(r.userId)}>
                      {open === r.userId ? "প্রোফাইল বন্ধ করুন" : "পূর্ণ প্রোফাইল দেখুন"}
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {slot(r, "photo", "প্রোফাইল ছবি")}
                    {slot(r, "cover", "কভার ছবি")}
                  </div>
                  {open === r.userId ? (
                    profile ? (
                      <div className="space-y-1 rounded-lg bg-zinc-50 p-3 text-sm dark:bg-zinc-900">
                        <p className="font-medium">{profile.displayName ?? "—"} · সম্পূর্ণতা {profile.completeness.percent}%</p>
                        {profile.bio ? <p className="whitespace-pre-wrap">{profile.bio}</p> : null}
                        {profile.workplaceName ? <p>কর্মস্থল: {profile.workplaceName}{profile.workplaceAddress ? `, ${profile.workplaceAddress}` : ""}</p> : null}
                        {profile.experienceYears !== null ? <p>অভিজ্ঞতা: {profile.experienceYears} বছর</p> : null}
                        {profile.experiences.map((e, i) => (
                          <p key={i}>• {e.title} — {e.organization} ({e.from ?? ""} – {e.to ?? "বর্তমান"})</p>
                        ))}
                        {profile.education.map((e, i) => (
                          <p key={i}>🎓 {e.degree}, {e.institute}{e.year ? ` (${e.year})` : ""}</p>
                        ))}
                        {[...profile.specialities, ...profile.languages].length ? <p>{[...profile.specialities, ...profile.languages].join(" · ")}</p> : null}
                        <p>স্থায়ী ঠিকানা: {addrText(profile.permanentAddress)}</p>
                        <p>বর্তমান ঠিকানা: {addrText(profile.presentAddress)}</p>
                        <div className="mt-2 border-t border-zinc-200 pt-2 dark:border-zinc-800">
                          <p className="text-xs font-medium text-zinc-500">যাচাই লিংক (গ্রাহকরা দেখেন না)</p>
                          {Object.entries(profile.links).filter(([, v]) => v).length === 0 ? (
                            <p className="text-xs text-zinc-500">কোনো লিংক দেওয়া হয়নি</p>
                          ) : (
                            Object.entries(profile.links).filter(([, v]) => v).map(([k, v]) => (
                              <p key={k} className="text-xs">
                                {LINK_LABEL[k] ?? k}:{" "}
                                <a href={v as string} target="_blank" rel="noreferrer" className="text-sky-600 underline">{v}</a>
                              </p>
                            ))
                          )}
                        </div>
                      </div>
                    ) : (
                      <AdminLoadingState message="প্রোফাইল লোড হচ্ছে…" />
                    )
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </AdminFormSection>
      ) : null}
    </div>
  );
}

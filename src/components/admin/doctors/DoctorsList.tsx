"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { CheckCircle2, Eye, FileCheck, MoreHorizontal, Pencil, Plus, ShieldCheck, UserCheck, UserMinus, UserX } from "lucide-react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { DoctorErrorState as AdminErrorState } from "@/components/admin/doctors/DoctorErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminDoctorListRow } from "@/types/admin-doctors";
import { doctorStatusLabel, providerStatusBadgeVariant, userStatusBadgeVariant, verificationBadgeVariant } from "./doctor-labels";

const PAGE_SIZE = 20;

type Action = "approve" | "verify" | "activate" | "reject" | "suspend";

function DoctorActions({ doctor, busy, onAction }: {
  doctor: AdminDoctorListRow;
  busy: boolean;
  onAction: (action: Action) => void;
}) {
  const { pick } = useAdminI18n();
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!position) return;
    panel.current?.querySelector<HTMLElement>("a, button")?.focus();
    const close = (e: PointerEvent) => {
      if (!panel.current?.contains(e.target as Node) && !trigger.current?.contains(e.target as Node)) setPosition(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setPosition(null); trigger.current?.focus(); }
    };
    const dismiss = () => setPosition(null);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", key);
    window.addEventListener("resize", dismiss);
    window.addEventListener("scroll", dismiss, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", key);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("scroll", dismiss, true);
    };
  }, [position]);
  const actions = [
    { key: "approve", label: pick("অনুমোদন", "Approve"), icon: CheckCircle2 },
    { key: "verify", label: pick("যাচাই", "Verify"), icon: ShieldCheck },
    { key: "activate", label: pick("সক্রিয় করুন", "Activate"), icon: UserCheck },
    { key: "reject", label: pick("প্রত্যাখ্যান", "Reject"), icon: UserX },
    { key: "suspend", label: pick("স্থগিত করুন", "Suspend"), icon: UserMinus },
  ] as const;
  const availableActions = actions.filter(({ key }) => {
    if (key === "verify") return !doctor.verifiedAt && doctor.providerStatus !== "SUSPENDED";
    if (key === "approve") return doctor.providerStatus === "PENDING_VERIFICATION";
    if (key === "activate") return doctor.providerStatus === "SUSPENDED";
    if (key === "reject") return doctor.providerStatus === "PENDING_VERIFICATION";
    return doctor.providerStatus === "ACTIVE";
  });
  return <div className="flex items-center justify-end gap-2">
    <Link className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--pd-admin-border)] px-3 py-1.5 text-sm font-medium text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)] focus-visible:outline-2" href={`/admin/doctors/${doctor.id}`}>
      <Eye size={15} aria-hidden /> {pick("দেখুন", "View")}
    </Link>
    <button ref={trigger} type="button" className="inline-flex items-center justify-center rounded-lg border border-[var(--pd-admin-border)] px-2 py-1.5 text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)] focus-visible:outline-2 disabled:opacity-50" disabled={busy}
      aria-label={pick("ডাক্তারের আরও কাজ", "More doctor actions")} aria-expanded={!!position}
      onClick={() => {
        if (position) { setPosition(null); return; }
        const rect = trigger.current!.getBoundingClientRect();
        const height = 276;
        setPosition({ left: Math.max(8, Math.min(rect.right - 204, window.innerWidth - 212)),
          top: rect.bottom + height < window.innerHeight ? rect.bottom + 4 : Math.max(8, rect.top - height) });
      }}><MoreHorizontal size={18} aria-hidden /></button>
    {position && typeof document !== "undefined" ? createPortal(
      <div ref={panel} role="group" className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-1.5 shadow-lg" style={{ position: "fixed", ...position, width: 204, zIndex: 1050 }} aria-label={pick("ডাক্তারের কাজ", "Doctor actions")}
        onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node) && e.relatedTarget !== trigger.current) setPosition(null); }}>
        <Link href={`/admin/doctors/${doctor.id}/edit`} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)] focus-visible:outline-2" onClick={() => setPosition(null)}>
          <Pencil size={16} aria-hidden /> {pick("সম্পাদনা", "Edit")}
        </Link>
        <Link href={`/admin/partner-verifications/DOCTOR/${doctor.id}`} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)] focus-visible:outline-2" onClick={() => setPosition(null)}>
          <FileCheck size={16} aria-hidden /> {pick("নথি ও যাচাই", "Review documents")}
        </Link>
        {availableActions.map(({ key, label, icon: Icon }) => <div key={key}>
          {key === "reject" ? <div className="my-1 border-t border-[var(--pd-admin-border)]" /> : null}
          <button type="button" className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)] focus-visible:outline-2${key === "reject" || key === "suspend" ? " text-red-600 dark:text-red-400" : ""}`}
            onClick={() => { setPosition(null); trigger.current?.focus(); onAction(key); }}>
            <Icon size={16} aria-hidden /> {label}
          </button>
        </div>)}
      </div>, document.getElementById("pd-admin-root") ?? document.body) : null}
  </div>;
}

export function DoctorsList() {
  const { lang, pick, n, money } = useAdminI18n();
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [doctors, setDoctors] = useState<AdminDoctorListRow[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mutating, setMutating] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
      if (appliedQ.trim()) params.set("q", appliedQ.trim());
      const data = await readAdminJson<{ doctors: AdminDoctorListRow[]; meta: { total: number } }>(
        await adminFetch(`/api/admin/doctors?${params}`));
      setDoctors(data.doctors); setTotal(data.meta.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("তালিকা লোড করা যায়নি।", "Could not load doctors."));
      setDoctors([]); setTotal(0);
    } finally { setLoading(false); }
  }, [appliedQ, offset, pick]);

  useEffect(() => { void loadList(); }, [loadList]);

  async function postAction(id: string, action: Action) {
    const confirm = (message: string) => adminConfirm({ message, title: pick("নিশ্চিত করুন", "Confirm"),
      confirmLabel: pick("নিশ্চিত করুন", "Confirm"), cancelLabel: pick("বাতিল", "Cancel"), danger: true });
    if (action === "reject" && !await confirm(pick("এই ডাক্তারকে প্রত্যাখ্যান করবেন?", "Reject this doctor?"))) return;
    if (action === "suspend" && !await confirm(pick("এই ডাক্তারকে স্থগিত করবেন?", "Suspend this doctor?"))) return;
    setMutating(id); setError(null);
    try {
      await readAdminJson(await adminFetch(`/api/admin/doctors/${id}/${action}`, { method: "POST" }));
      await loadList();
    } catch (e) { setError(e instanceof Error ? e.message : pick("কাজটি সম্পন্ন হয়নি।", "Action failed.")); }
    finally { setMutating(null); }
  }
  const fee = (value: string | null) => value == null || value === "" ? "—" :
    Number.isFinite(Number(value)) ? money(Number(value)) : value;
  const bool = (v: boolean) => v ? pick("হ্যাঁ", "Yes") : pick("না", "No");
  const statuses = (d: AdminDoctorListRow) => <>
    <AdminBadge variant={verificationBadgeVariant(d.verificationSummary)}>{doctorStatusLabel(d.verificationSummary, lang)}</AdminBadge>
    {d.user.status !== "ACTIVE" ? <AdminBadge variant={userStatusBadgeVariant(d.user.status)}>{doctorStatusLabel(d.user.status, lang)}</AdminBadge> : null}
  </>;
  const actions = (d: AdminDoctorListRow) => <DoctorActions doctor={d} busy={mutating === d.id} onAction={(a) => void postAction(d.id, a)} />;
  return <div className="space-y-4" lang={lang}>
    <AdminPageHeader title={pick("ডাক্তার ব্যবস্থাপনা", "Doctor management")}
      description={pick("ডাক্তারের প্রোফাইল, যাচাই ও সেবার তথ্য পরিচালনা করুন।", "Manage doctor profiles, verification and service information.")}
      actions={<div className="flex flex-wrap gap-2"><Link href="/admin/doctors/new" className="pd-larkon-btn pd-larkon-btn--primary">
        <Plus size={16} aria-hidden /> {pick("নতুন ডাক্তার", "New doctor")}
      </Link><Link href="/admin/doctors/inbox" className="inline-flex items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] px-4 py-2 text-sm font-medium focus-visible:outline-2">
        <ShieldCheck size={16} aria-hidden /> {pick("আবেদন যাচাই", "Review applications")}
      </Link></div>} />
    <div className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] shadow-sm">
      <div className="p-4 sm:p-5">
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); setAppliedQ(q); setOffset(0); }}>
          <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-medium text-[var(--pd-admin-app-fg)]" style={{ minWidth: 200 }}>
            {pick("ডাক্তার খুঁজুন", "Search doctors")}
            <input type="search" className="w-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2.5 text-sm text-[var(--pd-admin-app-fg)] outline-none focus:ring-2 focus:ring-orange-400" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder={pick("নাম, ইমেইল, ফোন বা লাইসেন্স", "Name, email, phone or license")} />
          </label>
          <button className="rounded-lg bg-[#ff6c2f] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#ec5a1c]" type="submit">{pick("খুঁজুন", "Search")}</button>
          <button className="rounded-lg border border-[var(--pd-admin-border)] px-4 py-2.5 text-sm font-medium text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)]" type="button" onClick={() => { setQ(""); setAppliedQ(""); setOffset(0); }}>
            {pick("রিসেট", "Reset")}
          </button>
        </form>
      </div>
    </div>
    {error ? <AdminErrorState message={error} onRetry={() => void loadList()} /> : null}
    {loading && doctors.length === 0 ? <AdminLoadingState message={pick("তালিকা লোড হচ্ছে…", "Loading doctors…")} /> : null}
    {!loading && !error && doctors.length === 0 ? <AdminEmptyState title={pick("কোনো ডাক্তার নেই", "No doctors found")}
      description={pick("অন্য তথ্য দিয়ে অনুসন্ধান করুন।", "Try a different search.")} /> : null}
    {!error && doctors.length > 0 ? <div className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pd-admin-border)] px-4 py-3 sm:px-5">
        <div><h5 className="mb-1 text-base font-semibold text-[var(--pd-admin-app-fg)]">{pick("ডাক্তার তালিকা", "Doctor directory")}</h5>
          <span className="text-sm text-[var(--pd-admin-muted)]">{n(offset + 1)}–{n(Math.min(offset + doctors.length, total))} / {n(total)}</span></div>
        <div className="flex gap-2" aria-label={pick("পৃষ্ঠা পরিবর্তন", "Pagination")}>
          <button type="button" className="rounded-lg border border-[var(--pd-admin-border)] px-3 py-1.5 text-sm text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)] disabled:opacity-40" disabled={offset === 0 || loading}
            onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>{pick("পূর্ববর্তী", "Previous")}</button>
          <button type="button" className="rounded-lg border border-[var(--pd-admin-border)] px-3 py-1.5 text-sm text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)] disabled:opacity-40" disabled={offset + PAGE_SIZE >= total || loading}
            onClick={() => setOffset(offset + PAGE_SIZE)}>{pick("পরবর্তী", "Next")}</button>
        </div>
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm [&_th]:whitespace-nowrap [&_th]:px-4 [&_th]:py-3 [&_th]:font-semibold [&_td]:px-4 [&_td]:py-4 [&_td]:align-middle">
          <thead className="bg-[var(--pd-admin-app-bg)] text-[var(--pd-admin-muted)]"><tr>
            <th scope="col">{pick("ডাক্তার ও যোগাযোগ", "Doctor & contact")}</th>
            <th scope="col">{pick("পেশাগত তথ্য", "Credentials")}</th>
            <th scope="col">{pick("যাচাই", "Verification")}</th>
            <th scope="col">{pick("সেবা", "Services")}</th>
            <th scope="col">{pick("ভিজিট ফি", "Visit fee")}</th>
            <th scope="col" className="text-right">{pick("কাজ", "Actions")}</th>
          </tr></thead>
          <tbody className="divide-y divide-[var(--pd-admin-border)] text-[var(--pd-admin-app-fg)]">{doctors.map((d) => <tr key={d.id}>
            <td><Link className="font-semibold text-[#e65b21] hover:underline" href={`/admin/doctors/${d.id}`}>{d.displayName ?? "—"}</Link>
              <div className="text-sm text-[var(--pd-admin-muted)]">{d.user.email}</div><div className="text-sm text-[var(--pd-admin-muted)]">{d.user.phone ?? "—"}</div></td>
            <td><div>{d.degree ?? "—"}</div><div className="text-sm text-[var(--pd-admin-muted)]">{d.specialization ?? "—"}</div></td>
            <td><div className="flex flex-wrap gap-1">{statuses(d)}</div></td>
            <td><div className="text-sm">{pick("জরুরি", "Emergency")}: {bool(d.acceptsEmergency)}</div>
              <div className="text-sm">{pick("অনলাইন", "Online")}: {bool(d.acceptsOnlineConsultation)}</div></td>
            <td className="whitespace-nowrap">{fee(d.visitFeeBdt)}</td>
            <td>{actions(d)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="md:hidden">
        {doctors.map((d) => <div key={d.id} className="border-b border-[var(--pd-admin-border)] p-4 last:border-b-0">
          <div className="font-semibold text-[var(--pd-admin-app-fg)]">{d.displayName ?? "—"}</div>
          <div className="break-words text-sm text-[var(--pd-admin-muted)]">{d.user.email} · {d.user.phone ?? "—"}</div>
          <div className="my-2 text-sm">{[d.degree, d.specialization].filter(Boolean).join(" · ") || "—"}</div>
          <div className="mb-2 flex flex-wrap gap-1">{statuses(d)}</div>
          <div className="mb-2 text-sm">{pick("ভিজিট ফি", "Visit fee")}: {fee(d.visitFeeBdt)} · {pick("জরুরি", "Emergency")}: {bool(d.acceptsEmergency)} · {pick("অনলাইন", "Online")}: {bool(d.acceptsOnlineConsultation)}</div>
          {actions(d)}
        </div>)}
      </div>
    </div> : null}
  </div>;
}

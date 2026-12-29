"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import {
  BriefcaseMedical, ClipboardCheck, Clock, FileText, LayoutDashboard,
  FileCheck, GraduationCap, Mail, MapPin, MoreHorizontal, Pencil, Phone,
  ShieldCheck, Stethoscope, UserRound, Wallet,
} from "lucide-react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { DoctorErrorState } from "./DoctorErrorState";
import { doctorStatusLabel, providerStatusBadgeVariant, userStatusBadgeVariant, verificationBadgeVariant } from "./doctor-labels";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminDoctorDetail } from "@/types/admin-doctors";
import { PartnerApplicationDetail } from "@/components/admin/partner-verification/PartnerApplicationDetail";
import { ProviderPresenceControl } from "@/components/admin/partners/ProviderPresenceControl";
import { DoctorEmergencyReviewPanel } from "./DoctorEmergencyReviewPanel";

type Action = "approve" | "verify" | "activate" | "reject" | "suspend";

const profileSections = [
  { key: "overview", label: ["সারসংক্ষেপ", "Overview"], icon: LayoutDashboard },
  { key: "personal", label: ["ব্যক্তিগত তথ্য", "Personal information"], icon: UserRound },
  { key: "credentials", label: ["পেশাগত যোগ্যতা", "Credentials"], icon: GraduationCap },
  { key: "biography", label: ["পরিচিতি", "Biography"], icon: ClipboardCheck },
  { key: "application", label: ["আবেদনের তথ্য", "Application details"], icon: FileText },
  { key: "documents", label: ["ডকুমেন্ট যাচাই", "Document review"], icon: FileCheck },
  { key: "practice", label: ["কাজের ক্ষেত্র", "Practice areas"], icon: Stethoscope },
  { key: "services", label: ["সেবা ও ফি", "Services and fees"], icon: BriefcaseMedical },
  { key: "areas", label: ["সার্ভিস এলাকা", "Service areas"], icon: MapPin },
  { key: "locations", label: ["হোম ভিজিট লোকেশন", "Home visit locations"], icon: MapPin },
  { key: "verification", label: ["যাচাই ও সিদ্ধান্ত", "Verification and decisions"], icon: ShieldCheck },
  { key: "activity", label: ["কার্যক্রম", "Activity"], icon: Clock },
] as const;
type ProfileSection = typeof profileSections[number]["key"];
function validSection(value?: string): ProfileSection {
  return profileSections.find((section) => section.key === value)?.key ?? "overview";
}

const areaTypeLabels: Record<string, readonly [string, string]> = {
  DIVISION: ["বিভাগ", "Division"],
  DISTRICT: ["জেলা", "District"],
  UPAZILA: ["উপজেলা", "Upazila"],
  UNION: ["ইউনিয়ন", "Union"],
  VILLAGE: ["গ্রাম", "Village"],
  SERVICE_AREA: ["সেবা এলাকা", "Service area"],
};

function SectionTitle({ icon: Icon, children }: { icon: typeof Stethoscope; children: React.ReactNode }) {
  return <span className="flex items-center gap-2"><Icon size={19} className="text-[var(--pd-admin-primary)]" aria-hidden />{children}</span>;
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="min-w-0">
    <dt className="text-sm text-[var(--pd-admin-muted)]">{label}</dt>
    <dd className="mt-1 break-words font-medium text-[var(--pd-admin-app-fg)]">{children ?? "—"}</dd>
  </div>;
}

export function DoctorDetailPanel({ doctorId, initialSection }: { doctorId: string; initialSection?: string }) {
  const { pick, lang, money, n } = useAdminI18n();
  const router = useRouter();
  const [doctor, setDoctor] = useState<AdminDoctorDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mutating, setMutating] = useState<Action | null>(null);
  const [pendingDocuments, setPendingDocuments] = useState(0);
  const [section, setSection] = useState<ProfileSection>(() => validSection(initialSection));
  const menu = useRef<HTMLDetailsElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await readAdminJson<{ doctor: AdminDoctorDetail }>(await adminFetch(`/api/admin/doctors/${doctorId}`));
      setDoctor(data.doctor);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load doctor");
    } finally { setLoading(false); }
  }, [doctorId]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!doctor) return;
    let active = true;
    void (async () => {
      try {
        const result = await readAdminJson<{ documents: { reviewStatus: string; awaitingReupload?: boolean }[] }>(
          await adminFetch(`/api/admin/partner-verifications/DOCTOR/${doctorId}`),
        );
        if (active) setPendingDocuments(result.documents.filter(d => d.reviewStatus === "PENDING_REVIEW" && !d.awaitingReupload).length);
      } catch {
        if (active) setPendingDocuments(0);
      }
    })();
    return () => { active = false; };
  }, [doctor, doctorId]);
  useEffect(() => { setSection(validSection(initialSection)); }, [initialSection, doctorId]);
  useEffect(() => {
    if (doctor && section === "practice" && window.location.hash === "#emergency-review") {
      document.getElementById("emergency-review")?.scrollIntoView({ block: "start" });
    }
  }, [doctor, section]);
  useEffect(() => {
    const sync = () => setSection(validSection(new URLSearchParams(window.location.search).get("section") ?? undefined));
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  function selectSection(key: ProfileSection) {
    if (section !== key) window.history.pushState(null, "", "?section=" + key);
    setSection(key);
  }
  function reviewProfessionalApproval() {
    selectSection("verification");
    requestAnimationFrame(() => document.getElementById("doctor-profile-content")?.scrollIntoView({ block: "start" }));
  }
  function reviewDocuments() {
    selectSection("documents");
    requestAnimationFrame(() => document.getElementById("doctor-profile-content")?.scrollIntoView({ block: "start" }));
  }
  function followSection(event: MouseEvent<HTMLAnchorElement>, key: ProfileSection) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    event.currentTarget.closest("details")?.removeAttribute("open");
    selectSection(key);
  }
  useEffect(() => {
    const close = (e: PointerEvent) => { if (menu.current && !menu.current.contains(e.target as Node)) menu.current.open = false; };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape" && menu.current?.open) {
      menu.current.open = false; menu.current.querySelector("summary")?.focus();
    } };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", escape); };
  }, []);

  async function postAction(action: Action) {
    if (menu.current) menu.current.open = false;
    const message = action === "reject"
      ? pick("এই ডাক্তারকে প্রত্যাখ্যান করবেন?", "Reject this doctor?")
      : action === "suspend" ? pick("এই ডাক্তারকে স্থগিত করবেন?", "Suspend this doctor?") : null;
    if (message && !await adminConfirm({ message, title: pick("নিশ্চিত করুন", "Confirm"),
      confirmLabel: pick("নিশ্চিত করুন", "Confirm"), cancelLabel: pick("বাতিল", "Cancel"), danger: true })) return;
    setMutating(action); setError(null);
    try {
      await readAdminJson(await adminFetch(`/api/admin/doctors/${doctorId}/${action}`, { method: "POST" }));
      await load(); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : pick("কাজটি সম্পন্ন হয়নি।", "Action failed.")); }
    finally { setMutating(null); }
  }

  if (loading && !doctor) return <AdminLoadingState message={pick("ডাক্তারের প্রোফাইল লোড হচ্ছে…", "Loading doctor profile…")} />;
  if (!doctor) return <DoctorErrorState message={error ?? "—"} onRetry={() => void load()} />;

  const photo = doctor.profilePhotoUrl?.trim();
  const showPhoto = !!photo && /^(https?:\/\/|\/)/.test(photo);
  const fee = doctor.visitFeeBdt != null && Number.isFinite(Number(doctor.visitFeeBdt)) ? money(Number(doctor.visitFeeBdt)) : "—";
  const actions: { key: Action; label: string; danger?: boolean }[] = [
    { key: "approve", label: pick("অনুমোদন", "Approve") },
    { key: "verify", label: pick("যাচাই", "Verify") },
    { key: "activate", label: pick("সক্রিয় করুন", "Activate") },
    { key: "reject", label: pick("প্রত্যাখ্যান", "Reject"), danger: true },
    { key: "suspend", label: pick("স্থগিত করুন", "Suspend"), danger: true },
  ];
  const available = actions.filter(({ key }) => {
    if (key === "verify") return !doctor.verifiedAt && doctor.providerStatus !== "SUSPENDED";
    if (key === "approve" || key === "reject") return doctor.providerStatus === "PENDING_VERIFICATION";
    if (key === "activate") return doctor.providerStatus === "SUSPENDED";
    return doctor.providerStatus === "ACTIVE";
  });
  const currentSection = profileSections.find((item) => item.key === section)!;

  return <div className="w-full min-w-0 space-y-5" lang={lang} aria-busy={loading || !!mutating}>
    <AdminPageHeader className="mb-0" title={pick("ডাক্তার প্রোফাইল", "Doctor profile")}
      description={pick("পরিচয়, যোগ্যতা ও সেবার তথ্য পরিচালনা করুন।", "Manage identity, credentials and service information.")}
      actions={<>
        <AdminActionButton onClick={reviewProfessionalApproval} variant={doctor.providerStatus === "PENDING_VERIFICATION" ? "primary" : "secondary"}>
          <ShieldCheck size={16} aria-hidden />{pick("পেশাগত অনুমোদন", "Professional approval")}
        </AdminActionButton>
        <AdminActionButton onClick={reviewDocuments} variant="secondary">
          <FileCheck size={16} aria-hidden />{pick("নথি যাচাই", "Review documents")}
        </AdminActionButton>
        <AdminActionButton href={`/admin/doctors/${doctorId}/edit`} variant="primary">
          <Pencil size={16} aria-hidden />{pick("সম্পাদনা", "Edit profile")}
        </AdminActionButton>
        {available.length > 0 && <details ref={menu} className="relative">
          <summary className="flex cursor-pointer list-none items-center justify-center rounded-lg border border-[var(--pd-admin-border)] px-3 py-2 text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)] [&::-webkit-details-marker]:hidden"
            aria-label={pick("আরও কাজ", "More actions")}><MoreHorizontal size={19} aria-hidden /></summary>
          <div className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-1.5 shadow-lg">
            {available.map(({ key, label, danger }) => <button key={key} type="button" disabled={!!mutating}
              className={`block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-[var(--pd-admin-app-bg)] ${danger ? "text-red-600 dark:text-red-400" : "text-[var(--pd-admin-app-fg)]"}`}
              onClick={() => void postAction(key)}>{label}</button>)}
          </div>
        </details>}
      </>} />
    {error && <DoctorErrorState message={error} onRetry={() => void load()} />}

    <section className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-start gap-4 sm:items-center">
          {showPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element -- stored profile URL
            <img src={photo} alt="" className="h-20 w-20 shrink-0 rounded-xl border border-[var(--pd-admin-border)] object-cover sm:h-24 sm:w-24" />
          ) : <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[var(--pd-admin-primary-soft)] text-[var(--pd-admin-primary)] sm:h-24 sm:w-24">
            <UserRound size={36} strokeWidth={1.5} aria-hidden />
          </div>}
          <div className="min-w-0 space-y-2">
            <h2 className="break-words text-xl font-semibold text-[var(--pd-admin-app-fg)] sm:text-2xl">{doctor.displayName ?? pick("নাম নেই", "Unnamed doctor")}</h2>
            <p className="text-sm text-[var(--pd-admin-muted)]">{[doctor.degree, doctor.specialization].filter(Boolean).join(" · ") || "—"}</p>
            <div className="flex flex-wrap gap-1.5">
              <AdminBadge variant={verificationBadgeVariant(doctor.verificationSummary)}>{doctorStatusLabel(doctor.verificationSummary, lang)}</AdminBadge>
              <AdminBadge variant={userStatusBadgeVariant(doctor.user.status)}>{pick("অ্যাকাউন্ট", "Account")}: {doctorStatusLabel(doctor.user.status, lang)}</AdminBadge>
            </div>
          </div>
        </div>
        <div className="min-w-0 space-y-2 text-sm text-[var(--pd-admin-muted)]">
          <a href={`mailto:${doctor.user.email}`} className="flex items-center gap-2 break-all hover:underline"><Mail size={16} className="shrink-0" aria-hidden />{doctor.user.email}</a>
          {doctor.user.phone && <a href={`tel:${doctor.user.phone}`} className="flex items-center gap-2 hover:underline"><Phone size={16} aria-hidden />{doctor.user.phone}</a>}
        </div>
      </div>
      {pendingDocuments > 0 && <div className="mt-4 border-t border-[var(--pd-admin-border)] pt-4">
        <AdminActionButton variant="warning" onClick={reviewDocuments}>
          <FileCheck size={16} aria-hidden />
          {pick("নতুন নথি যাচাই", "Review new documents")} ({n(pendingDocuments)})
        </AdminActionButton>
      </div>}
    </section>

    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <nav aria-label={pick("প্রোফাইল বিভাগ", "Profile sections")}
        className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-2 shadow-sm lg:sticky lg:top-24">
        <p className="px-3 pb-2 pt-2 text-xs font-semibold text-[var(--pd-admin-muted)]">{pick("প্রোফাইল মেনু", "Profile menu")}</p>
        <details className="lg:hidden">
          <summary className="cursor-pointer rounded-lg border border-[var(--pd-admin-border)] px-3 py-2 text-sm font-medium">
            {pick(currentSection.label[0], currentSection.label[1])}
          </summary>
          <div className="mt-2 space-y-1">
            {profileSections.map(({ key, label, icon: Icon }) => <Link key={key} href={"?section=" + key} scroll={false} prefetch={false}
              aria-current={section === key ? "page" : undefined} onClick={(event) => followSection(event, key)}
              className={"flex items-center gap-2 rounded-lg px-3 py-2 text-sm " + (section === key ? "bg-[var(--pd-admin-primary-soft)] text-[var(--pd-admin-primary)]" : "hover:bg-[var(--pd-admin-app-bg)]")}>
              <Icon size={18} aria-hidden />{pick(label[0], label[1])}
            </Link>)}
          </div>
        </details>
        <div className="hidden gap-1 lg:grid lg:grid-cols-1">
          {profileSections.map(({ key, label, icon: Icon }) => <Link key={key} href={"?section=" + key} scroll={false} prefetch={false}
            aria-current={section === key ? "page" : undefined}
            onClick={(event) => followSection(event, key)}
            className={"flex min-w-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors " +
              (section === key ? "bg-[var(--pd-admin-primary-soft)] text-[var(--pd-admin-primary)]" :
                "text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)]")}>
            <Icon size={18} className="shrink-0" aria-hidden /><span className="break-words">{pick(label[0], label[1])}</span>
          </Link>)}
        </div>
      </nav>
      <div id="doctor-profile-content" className="min-w-0 scroll-mt-24 space-y-5" aria-label={pick("নির্বাচিত প্রোফাইল বিভাগ", "Selected profile section")}>
        <ProviderPresenceControl kind="DOCTOR" id={doctorId} />
        {section === "overview" && <>
          <AdminFormSection title={<SectionTitle icon={LayoutDashboard}>{pick("প্রোফাইল সারসংক্ষেপ", "Profile overview")}</SectionTitle>}
            description={pick("ডাক্তারের বর্তমান অবস্থা ও মূল তথ্য", "Current status and key information")}>
            <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
              <Fact label={pick("লাইসেন্স নম্বর", "License number")}>{doctor.licenseNumber}</Fact>
              <Fact label={pick("বিশেষতা", "Specialty")}>{doctor.specialization}</Fact>
              <Fact label={pick("সেবাদাতার অবস্থা", "Provider status")}><AdminBadge variant={providerStatusBadgeVariant(doctor.providerStatus)}>{doctorStatusLabel(doctor.providerStatus, lang)}</AdminBadge></Fact>
              <Fact label={pick("সেবা বিভাগ", "Service categories")}>{n(doctor.serviceCategories.length)}</Fact>
              <Fact label={pick("সার্ভিস এলাকা", "Service areas")}>{n(doctor.workingAreas.length)}</Fact>
              <Fact label={pick("ভিজিট ফি", "Visit fee")}>{fee}</Fact>
            </dl>
          </AdminFormSection>
          <AdminFormSection title={<SectionTitle icon={ClipboardCheck}>{pick("পরিচিতি", "Biography")}</SectionTitle>}>
            <p className="whitespace-pre-wrap break-words text-sm leading-6">{doctor.bio || pick("পরিচিতি যোগ করা হয়নি।", "No biography provided.")}</p>
          </AdminFormSection>
        </>}
        {section === "personal" && <AdminFormSection title={<SectionTitle icon={UserRound}>{pick("ব্যক্তিগত তথ্য", "Personal information")}</SectionTitle>}>
          <dl className="grid gap-5 sm:grid-cols-2">
            <Fact label={pick("নাম", "Name")}>{doctor.displayName}</Fact>
            <Fact label={pick("ইমেইল", "Email")}>{doctor.user.email}</Fact>
            <Fact label={pick("ফোন", "Phone")}>{doctor.user.phone}</Fact>
            <Fact label={pick("অ্যাকাউন্টের অবস্থা", "Account status")}>{doctorStatusLabel(doctor.user.status, lang)}</Fact>
          </dl>
        </AdminFormSection>}
        {section === "credentials" && <AdminFormSection title={<SectionTitle icon={GraduationCap}>{pick("পেশাগত যোগ্যতা", "Credentials")}</SectionTitle>}
          description={pick("যোগ্যতা ও নিবন্ধনের বিবরণ", "Credentials and registration details")}>
          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
            <Fact label={pick("ডিগ্রি", "Degree")}>{doctor.degree}</Fact>
            <Fact label={pick("লাইসেন্স নম্বর", "License number")}>{doctor.licenseNumber}</Fact>
            <Fact label={pick("বিশেষতা", "Specialty")}>{doctor.specialization}</Fact>
            <Fact label={pick("অভিজ্ঞতা", "Experience")}>{doctor.experienceYears == null ? "—" : pick(n(doctor.experienceYears) + " বছর", n(doctor.experienceYears) + " years")}</Fact>
          </dl>
        </AdminFormSection>}
        {section === "biography" && <AdminFormSection title={<SectionTitle icon={ClipboardCheck}>{pick("পরিচিতি", "Biography")}</SectionTitle>}>
          <p className="whitespace-pre-wrap break-words text-sm leading-6">{doctor.bio || pick("পরিচিতি যোগ করা হয়নি।", "No biography provided.")}</p>
        </AdminFormSection>}
        {section === "services" && <>
          <AdminFormSection title={<SectionTitle icon={BriefcaseMedical}>{pick("সেবা ও ফি", "Services and fees")}</SectionTitle>}>
            <dl className="grid gap-5 sm:grid-cols-2">
              <Fact label={pick("ভিজিট ফি", "Visit fee")}>{fee}</Fact>
              <Fact label={pick("জরুরি সেবা", "Emergency visits")}>{doctor.acceptsEmergency ? pick("হ্যাঁ", "Yes") : pick("না", "No")}</Fact>
              <Fact label={pick("অনলাইন পরামর্শ", "Online consultation")}>{doctor.acceptsOnlineConsultation ? pick("হ্যাঁ", "Yes") : pick("না", "No")}</Fact>
            </dl>
          </AdminFormSection>
          <AdminFormSection title={pick("সেবা বিভাগ", "Service categories")}>
            {doctor.serviceCategories.length ? <ul className="divide-y divide-[var(--pd-admin-border)]">
              {doctor.serviceCategories.map((c) => <li key={c.id} className="py-3 text-sm font-medium">{c.serviceCategory.name}</li>)}
            </ul> : <p className="text-sm text-[var(--pd-admin-muted)]">{pick("কোনো বিভাগ নেই।", "No categories assigned.")}</p>}
            <AdminActionButton href="/admin/services" variant="secondary">{pick("সব সেবা পরিচালনা", "Manage all services")}</AdminActionButton>
            <AdminActionButton href="/admin/doctors/service-review" variant="secondary">{pick("সেবা যাচাই তালিকা", "Service review queue")}</AdminActionButton>
          </AdminFormSection>
        </>}
        {section === "areas" && <><AdminFormSection title={<SectionTitle icon={MapPin}>{pick("সার্ভিস এলাকা", "Service areas")}</SectionTitle>}>
          {doctor.workingAreas.length ? <ul className="divide-y divide-[var(--pd-admin-border)]">
            {doctor.workingAreas.map((w) => <li key={w.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span className="font-medium">{lang === "bn" ? w.area.nameBn ?? w.area.name : w.area.name}</span>
              <span className="text-[var(--pd-admin-muted)]">{areaTypeLabels[w.area.type]?.[lang === "bn" ? 0 : 1] ?? w.area.type.replace(/_/g, " ")}</span>
            </li>)}
          </ul> : <p className="text-sm text-[var(--pd-admin-muted)]">{pick("কোনো এলাকা বরাদ্দ নেই।", "No areas assigned.")}</p>}
        </AdminFormSection>
          <PartnerApplicationDetail role="DOCTOR" id={doctorId} section="coverage" onUpdated={() => void load()} />
        </>}
        {(section === "application" || section === "documents" || section === "practice" || section === "locations" || section === "verification") &&
          <PartnerApplicationDetail key={section} role="DOCTOR" id={doctorId}
            section={section === "verification" ? "decision" : section} onUpdated={() => void load()} />}
        {section === "practice" && <div id="emergency-review" className="scroll-mt-24">
          <DoctorEmergencyReviewPanel key={doctorId} doctorId={doctorId} />
        </div>}
        {section === "activity" && <>
          <AdminFormSection title={<SectionTitle icon={Clock}>{pick("প্রোফাইলের কার্যক্রম", "Profile activity")}</SectionTitle>}
          description={pick("প্রোফাইলে সংরক্ষিত সময়সমূহ", "Timestamps recorded on the profile")}>
          <dl className="grid gap-5 sm:grid-cols-2">
            {[
              [pick("প্রোফাইল তৈরি", "Profile created"), doctor.createdAt],
              [pick("সর্বশেষ আপডেট", "Last updated"), doctor.updatedAt],
              [pick("যাচাইয়ের সময়", "Verified at"), doctor.verifiedAt],
            ].map(([label, date]) => <Fact key={label ?? ""} label={label ?? ""}>{date ? new Date(date).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB") : "—"}</Fact>)}
          </dl>
          <AdminActionButton href="/admin/doctors/activity" variant="secondary">{pick("সব ডাক্তার যাচাইয়ের কার্যক্রম", "All doctor review activity")}</AdminActionButton>
          </AdminFormSection>
          <PartnerApplicationDetail role="DOCTOR" id={doctorId} section="activity" />
        </>}
      </div>
    </div>
  </div>;
}

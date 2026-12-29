"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Dna,
  GraduationCap,
  Loader2,
  MapPin,
  Save,
  ShieldCheck,
  Siren,
  Stethoscope,
  Syringe,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { followsUnionRule, UnionCoveragePicker } from "@/components/admin/coverage/UnionCoveragePicker";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { adminToast } from "@/lib/admin/toast";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";
import type { AdminTechnicianDetail } from "@/types/admin-ai-technicians";
import type { AdminServiceCategoryOption } from "@/types/admin-doctors";

import { technicianStatusLabel } from "./technician-labels";
import { useAdminList } from "./technician-ui";

const API = "/api/admin/ai-technicians";
const USER_STATUSES = ["ACTIVE", "SUSPENDED", "PENDING_VERIFICATION", "INVITED"] as const;
const EMERGENCY = "emergency";

/** What an AI technician may offer, by service category slug. */
const SERVICES: { slug: string; bn: string; en: string; hintBn: string; hintEn: string; icon: LucideIcon }[] = [
  { slug: "ai-service", bn: "এআই সার্ভিস", en: "AI service", hintBn: "কৃত্রিম প্রজনন", hintEn: "Artificial insemination", icon: Dna },
  { slug: EMERGENCY, bn: "ইমার্জেন্সি", en: "Emergency", hintBn: "জরুরি ডাকে মাঠে যান", hintEn: "Goes to the field for urgent calls", icon: Siren },
  { slug: "vaccination", bn: "ভ্যাকসিনেশন", en: "Vaccination", hintBn: "টিকা দেওয়া", hintEn: "Giving vaccines", icon: Syringe },
  { slug: "livestock-health-check", bn: "হেলথ চেকআপ ও ডায়াগনস্টিক", en: "Health check-up and diagnostics", hintBn: "প্রাণীর স্বাস্থ্য পরীক্ষা", hintEn: "Checking animal health", icon: Stethoscope },
];

type SectionKey = "identity" | "professional" | "areas" | "services" | "status";
const SECTIONS: { key: SectionKey; bn: string; en: string; hintBn: string; hintEn: string; icon: LucideIcon }[] = [
  { key: "identity", bn: "পরিচয় ও যোগাযোগ", en: "Identity and contact", hintBn: "এই ইমেইল ও ফোন দিয়ে টেকনিশিয়ান অ্যাকাউন্টে ঢোকেন।", hintEn: "The technician signs in with this email and phone.", icon: UserRound },
  { key: "professional", bn: "পেশাগত তথ্য", en: "Professional details", hintBn: "সার্টিফিকেট, ফি ও পরিচিতি।", hintEn: "Certificate, fee and introduction.", icon: GraduationCap },
  { key: "areas", bn: "কাজের এলাকা", en: "Working areas", hintBn: "একটি উপজেলা, আর তার ভেতরের ইউনিয়ন।", hintEn: "One upazila, and unions inside it.", icon: MapPin },
  { key: "services", bn: "সেবাসমূহ", en: "Services", hintBn: "টেকনিশিয়ান যেসব কাজ করবেন।", hintEn: "The work this technician does.", icon: Wrench },
  { key: "status", bn: "অ্যাকাউন্টের অবস্থা", en: "Account status", hintBn: "স্থগিত করলে টেকনিশিয়ান কাজ করতে পারবেন না।", hintEn: "A suspended technician cannot work.", icon: ShieldCheck },
];

type Props = { mode: "create"; technicianId?: undefined } | { mode: "edit"; technicianId: string };
type Categories = { categories: AdminServiceCategoryOption[] };

export function TechnicianProfileForm({ mode, technicianId }: Props) {
  return mode === "edit" ? <EditTechnician id={technicianId} /> : <LoadCategories technician={null} />;
}

function EditTechnician({ id }: Readonly<{ id: string }>) {
  const { lang, pick } = useAdminI18n();
  const { data, error, reload } = useAdminList<{ technician: AdminTechnicianDetail }>(`${API}/${id}`);
  if (error) {
    return (
      <AdminErrorState
        message={adminErrorText(error, lang, pick("টেকনিশিয়ানের তথ্য লোড করা যায়নি।", "Could not load the technician."))}
        onRetry={() => void reload()}
      />
    );
  }
  if (!data) return <AdminLoadingState message={pick("ফর্ম লোড হচ্ছে…", "Loading the form…")} />;
  return <LoadCategories technician={data.technician} />;
}

function LoadCategories({ technician }: Readonly<{ technician: AdminTechnicianDetail | null }>) {
  const { lang, pick } = useAdminI18n();
  const { data, error, reload } = useAdminList<Categories>("/api/admin/service-categories");
  if (error) {
    return (
      <AdminErrorState
        message={adminErrorText(error, lang, pick("সেবার তালিকা লোড করা যায়নি।", "Could not load the services."))}
        onRetry={() => void reload()}
      />
    );
  }
  if (!data) return <AdminLoadingState message={pick("ফর্ম লোড হচ্ছে…", "Loading the form…")} />;
  return <TechnicianForm technician={technician} categories={data.categories} />;
}

function initialValues(technician: AdminTechnicianDetail | null) {
  return {
    displayName: technician?.displayName ?? "",
    email: technician?.user.email ?? "",
    phone: technician?.user.phone ?? "",
    password: "",
    certification: technician?.certification ?? "",
    bio: technician?.bio ?? "",
    fee: technician?.serviceFeeBdt ?? "",
    userStatus: technician?.user.status ?? "ACTIVE",
  };
}

function TechnicianForm({
  technician,
  categories,
}: Readonly<{ technician: AdminTechnicianDetail | null; categories: AdminServiceCategoryOption[] }>) {
  const router = useRouter();
  const { lang, pick, n } = useAdminI18n();
  const creating = technician === null;
  const savedAreas = technician?.workingAreas.map((link) => link.area) ?? [];

  const [section, setSection] = useState<SectionKey>("identity");
  const [values, setValues] = useState(() => initialValues(technician));
  const [areaIds, setAreaIds] = useState<string[]>(() => savedAreas.map((area) => area.id));
  const [slugs, setSlugs] = useState<string[]>(() => {
    if (!technician) return ["ai-service"];
    const saved = technician.serviceCategories.map((link) => link.serviceCategory.slug);
    // "Takes emergencies" and the emergency service are one switch here; either one stored counts as on.
    return technician.acceptsEmergency && !saved.includes(EMERGENCY) ? [...saved, EMERGENCY] : saved;
  });
  const [problem, setProblem] = useState<{ section: SectionKey; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof values) => (value: string) => setValues((old) => ({ ...old, [key]: value }));
  const toggle = (slug: string) =>
    setSlugs((old) => (old.includes(slug) ? old.filter((item) => item !== slug) : [...old, slug]));

  const sections = SECTIONS.filter((item) => !creating || item.key !== "status");
  const index = sections.findIndex((item) => item.key === section);
  const current = sections[index]!;
  const previous = sections[index - 1];
  const next = sections[index + 1];
  const others = categories.filter(
    (category) => slugs.includes(category.slug) && !SERVICES.some((service) => service.slug === category.slug),
  );

  const chosenSaved = savedAreas.filter((area) => areaIds.includes(area.id));
  const complete: Record<SectionKey, boolean | null> = {
    identity: Boolean(values.displayName.trim() && values.phone.trim() && values.email.trim() && (!creating || values.password.length >= 8)),
    professional: Boolean(values.certification.trim()),
    areas: areaIds.length > 0 && followsUnionRule(chosenSaved),
    services: slugs.length > 0,
    status: null,
  };

  function firstProblem(): { section: SectionKey; message: string } | null {
    const identity = (bn: string, en: string) => ({ section: "identity" as const, message: pick(bn, en) });
    if (!values.displayName.trim()) return identity("নাম লিখুন।", "Enter the name.");
    if (values.phone.trim().length < 10) return identity("অন্তত ১০ সংখ্যার ফোন নম্বর দিন।", "Enter a phone number of at least 10 digits.");
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) return identity("সঠিক ইমেইল দিন।", "Enter a valid email.");
    if (creating && values.password.length < 8) return identity("পাসওয়ার্ডে অন্তত ৮টি অক্ষর দিন।", "The password needs at least 8 characters.");
    if (creating && !values.certification.trim())
      return { section: "professional", message: pick("সার্টিফিকেট বা নিবন্ধন লিখুন।", "Enter the certificate or registration.") };
    if (values.fee.trim() && !(Number(values.fee) >= 0))
      return { section: "professional", message: pick("সেবা ফি শূন্য বা তার বেশি সংখ্যা হতে হবে।", "The service fee must be zero or more.") };
    return null;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = firstProblem();
    setProblem(found);
    if (found) {
      setSection(found.section);
      return;
    }
    setSaving(true);
    const send = async (url: string, method: string, body: unknown) =>
      readAdminJson<{ technician: AdminTechnicianDetail }>(
        await adminFetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      );
    const fee = values.fee.trim() ? Number(values.fee) : null;
    const categoryIds = categories.filter((category) => slugs.includes(category.slug)).map((category) => category.id);
    const shared = {
      email: values.email.trim(),
      phone: values.phone.trim(),
      acceptsEmergency: slugs.includes(EMERGENCY),
    };
    let step: SectionKey = "identity";
    try {
      let id = technician?.id;
      if (!id) {
        const created = await send(API, "POST", {
          ...shared,
          password: values.password,
          displayName: values.displayName.trim(),
          certification: values.certification.trim(),
          bio: values.bio.trim() || undefined,
          serviceFeeBdt: fee ?? undefined,
          initialAreaIds: areaIds,
          initialServiceCategoryIds: categoryIds,
        });
        id = created.technician.id;
      } else {
        await send(`${API}/${id}`, "PATCH", {
          ...shared,
          displayName: values.displayName.trim(),
          certification: values.certification.trim() || null,
          bio: values.bio.trim() || null,
          serviceFeeBdt: fee,
          ...(USER_STATUSES.some((status) => status === values.userStatus) ? { userStatus: values.userStatus } : {}),
        });
        step = "areas";
        await send(`${API}/${id}/working-areas`, "PUT", { areaIds });
        step = "services";
        await send(`${API}/${id}/service-categories`, "PUT", { serviceCategoryIds: categoryIds });
      }
      adminToast.success(pick("টেকনিশিয়ানের তথ্য সংরক্ষিত হয়েছে।", "Technician saved."));
      router.push(`${API.replace("/api", "")}/${id}`);
      router.refresh();
    } catch (e) {
      setProblem({ section: step, message: adminErrorText(e, lang, pick("সংরক্ষণ করা যায়নি।", "Could not save.")) });
      setSection(step);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      noValidate
      lang={lang}
      className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]"
    >
      <div className="min-w-0 space-y-5 lg:sticky lg:top-[calc(var(--bs-topbar-height)+0.5rem)]">
        <nav
          aria-label={pick("ফর্মের অংশ", "Form sections")}
          className="flex gap-1 overflow-x-auto rounded-[var(--pd-admin-radius)] bg-[var(--pd-admin-surface)] p-2 shadow-[var(--pd-admin-card-shadow)] lg:flex-col"
        >
          {sections.map(({ key, bn, en, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-current={key === section ? "step" : undefined}
              onClick={() => setSection(key)}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-start text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#ff6c2f]",
                key === section
                  ? "bg-[#ff6c2f]/10 text-[#ff6c2f]"
                  : "text-[var(--pd-admin-muted)] hover:bg-[var(--pd-admin-app-bg)] hover:text-[var(--pd-admin-app-fg)]",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              <span className="flex-1 whitespace-nowrap">{pick(bn, en)}</span>
              {complete[key] === true ? (
                <Check className="size-4 shrink-0 text-green-600 dark:text-green-400" aria-label={pick("সম্পন্ন", "Done")} />
              ) : complete[key] === false ? (
                <span role="img" aria-label={pick("বাকি", "To do")} className="mx-1 size-2 shrink-0 rounded-full bg-amber-500" />
              ) : null}
            </button>
          ))}
        </nav>
        <AdminCard>
          <div className="space-y-2">
            <AdminActionButton type="submit" disabled={saving} className="w-full">
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
              {saving
                ? pick("সংরক্ষণ হচ্ছে…", "Saving…")
                : creating
                  ? pick("টেকনিশিয়ান তৈরি", "Create technician")
                  : pick("সব সংরক্ষণ", "Save all")}
            </AdminActionButton>
            <AdminActionButton
              variant="secondary"
              className="w-full"
              href={technician ? `/admin/ai-technicians/${technician.id}` : "/admin/ai-technicians"}
            >
              {pick("বাতিল", "Cancel")}
            </AdminActionButton>
          </div>
        </AdminCard>
      </div>

      <AdminCard title={pick(current.bn, current.en)} subtitle={pick(current.hintBn, current.hintEn)} className="min-w-0">
        <div className="space-y-5">
          {problem?.section === section ? (
            <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {problem.message}
            </p>
          ) : null}

          {section === "identity" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Text label={pick("নাম", "Name")} required value={values.displayName} onChange={set("displayName")} />
              <Text label={pick("ফোন", "Phone")} required type="tel" value={values.phone} onChange={set("phone")} />
              <Text label={pick("ইমেইল", "Email")} required type="email" value={values.email} onChange={set("email")} />
              {creating ? (
                <Text
                  label={pick("পাসওয়ার্ড", "Password")}
                  required
                  type="password"
                  autoComplete="new-password"
                  hint={pick("অন্তত ৮টি অক্ষর", "At least 8 characters")}
                  value={values.password}
                  onChange={set("password")}
                />
              ) : null}
            </div>
          ) : null}

          {section === "professional" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Text
                label={pick("সার্টিফিকেট বা নিবন্ধন", "Certificate or registration")}
                required={creating}
                value={values.certification}
                onChange={set("certification")}
              />
              <Text
                label={pick("সেবা ফি (টাকা)", "Service fee (BDT)")}
                inputMode="decimal"
                placeholder="250"
                hint={pick("ইংরেজি সংখ্যায় লিখুন।", "Numbers only.")}
                value={values.fee}
                onChange={set("fee")}
              />
              <label className="sm:col-span-2">
                <span className={adminLabelClass("mb-1.5")}>{pick("পরিচিতি", "About")}</span>
                <textarea rows={5} value={values.bio} onChange={(event) => set("bio")(event.target.value)} className={adminInputClass()} />
              </label>
            </div>
          ) : null}

          {/* Kept mounted so the chosen district and upazila survive a visit to another section. */}
          <div hidden={section !== "areas"}>
            <UnionCoveragePicker role="AI_TECHNICIAN" saved={savedAreas} selected={areaIds} onChange={setAreaIds} />
          </div>

          {section === "services" ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {SERVICES.map(({ slug, bn, en, hintBn, hintEn, icon: Icon }) => (
                  <label
                    key={slug}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-[var(--pd-admin-border)] p-4 hover:bg-[var(--pd-admin-app-bg)] has-[:checked]:border-[#ff6c2f] has-[:checked]:bg-[#ff6c2f]/10"
                  >
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#ff6c2f]/15 text-[#ff6c2f]">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={adminLabelClass()}>{pick(bn, en)}</span>
                      <span className={cn(adminHintClass, "mt-0")}>{pick(hintBn, hintEn)}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={slugs.includes(slug)}
                      onChange={() => toggle(slug)}
                      className="size-5 shrink-0 accent-[#ff6c2f]"
                    />
                  </label>
                ))}
              </div>
              {others.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm text-[var(--pd-admin-muted)]">
                    {pick(
                      `আগে দেওয়া আরও ${n(others.length)}টি বিভাগ। টেকনিশিয়ানের কাজ না হলে সরিয়ে দিন।`,
                      `${n(others.length)} more categories from before. Remove any that is not technician work.`,
                    )}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {others.map((category) => (
                      <AdminActionButton
                        key={category.id}
                        variant="secondary"
                        aria-label={`${pick("সরান", "Remove")} ${category.name}`}
                        onClick={() => toggle(category.slug)}
                      >
                        {category.name} ×
                      </AdminActionButton>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {section === "status" ? (
            <label className="block sm:max-w-sm">
              <span className={adminLabelClass("mb-1.5")}>{pick("অবস্থা", "Status")}</span>
              <select value={values.userStatus} onChange={(event) => set("userStatus")(event.target.value)} className={adminInputClass()}>
                {USER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {technicianStatusLabel(status, lang)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <div className="flex items-center justify-between gap-3 border-t border-[var(--pd-admin-border)] pt-5">
            {previous ? (
              <AdminActionButton variant="secondary" onClick={() => setSection(previous.key)}>
                <ChevronLeft className="size-4" aria-hidden />
                {pick("আগের অংশ", "Previous")}
              </AdminActionButton>
            ) : (
              <span />
            )}
            {next ? (
              <AdminActionButton key="next" variant="secondary" onClick={() => setSection(next.key)}>
                {pick("পরের অংশ", "Next")}
                <ChevronRight className="size-4" aria-hidden />
              </AdminActionButton>
            ) : null}
          </div>
        </div>
      </AdminCard>
    </form>
  );
}

function Text({
  label,
  hint,
  required,
  onChange,
  ...input
}: Readonly<
  { label: ReactNode; hint?: string; onChange: (value: string) => void } & Omit<React.ComponentProps<"input">, "onChange" | "className">
>) {
  return (
    <label>
      <span className={adminLabelClass("mb-1.5")}>
        {label} {required ? <span className="text-red-600">*</span> : null}
      </span>
      <input {...input} required={required} onChange={(event) => onChange(event.target.value)} className={adminInputClass()} />
      {hint ? <span className={adminHintClass}>{hint}</span> : null}
    </label>
  );
}

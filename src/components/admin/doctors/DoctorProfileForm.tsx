"use client";

import { useRouter } from "next/navigation";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { DoctorErrorState as AdminErrorState } from "@/components/admin/doctors/DoctorErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";
import { loadDoctorFormReferences } from "./doctor-form-references";
import type { AdminAreaRow } from "@/types/admin-areas";
import type {
  AdminDoctorDetail,
  AdminServiceCategoryOption,
} from "@/types/admin-doctors";

function inputClassName(): string {
  return cn(
    "mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm",
    "outline-none ring-emerald-600 focus:border-emerald-600 focus:ring-2",
    "dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100",
  );
}

export type DoctorProfileFormProps = {
  mode: "create" | "edit";
  doctorId?: string;
};

export function DoctorProfileForm({ mode, doctorId }: DoctorProfileFormProps) {
  const { pick, lang } = useAdminI18n();
  const router = useRouter();
  const [loadingRefs, setLoadingRefs] = useState(true);
  const [refsError, setRefsError] = useState<string | null>(null);
  const [refsRetry, setRefsRetry] = useState(0);
  const [loadingDoctor, setLoadingDoctor] = useState(mode === "edit");
  const [loadDoctorError, setLoadDoctorError] = useState<string | null>(null);
  const [loadRetryKey, setLoadRetryKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [areas, setAreas] = useState<AdminAreaRow[]>([]);
  const [categories, setCategories] = useState<AdminServiceCategoryOption[]>(
    [],
  );

  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [degree, setDegree] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [bio, setBio] = useState("");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [visitFeeBdt, setVisitFeeBdt] = useState("");
  const [onlineFeeBdt, setOnlineFeeBdt] = useState("");
  const [emergencyFeeBdt, setEmergencyFeeBdt] = useState("");
  const [baseSpecies, setBaseSpecies] = useState<string[]>([]);
  const [acceptsEmergency, setAcceptsEmergency] = useState(false);
  const [acceptsOnlineConsultation, setAcceptsOnlineConsultation] =
    useState(false);

  const [selectedAreaIds, setSelectedAreaIds] = useState<string[]>([]);
  const [originalAreaIds, setOriginalAreaIds] = useState<string[]>([]);
  const [legacyAreas, setLegacyAreas] = useState<AdminDoctorDetail["workingAreas"][number]["area"][]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function loadRefs() {
      setLoadingRefs(true);
      setRefsError(null);
      try {
        const references = await loadDoctorFormReferences({
          areas: pick("এলাকা", "Areas"),
          categories: pick("সেবা বিভাগ", "Service categories"),
          invalid: pick("এলাকা বা বিভাগের তথ্য সঠিক নয়।", "Invalid areas or categories response."),
        });
        if (!cancelled) {
          setRefsError(null);
          setAreas(references.areas);
          setCategories(references.categories);
        }
      } catch (error) {
        if (!cancelled) {
          setRefsError(error instanceof Error ? error.message : pick("এলাকা বা বিভাগ লোড করা যায়নি।", "Could not load areas or categories."));
        }
      } finally {
        if (!cancelled) setLoadingRefs(false);
      }
    }
    void loadRefs();
    return () => {
      cancelled = true;
    };
  }, [pick, refsRetry]);

  useEffect(() => {
    if (mode !== "edit" || !doctorId) return;
    let cancelled = false;
    async function loadDoctor() {
      setLoadingDoctor(true);
      setLoadDoctorError(null);
      try {
        const data = await readAdminJson<{ doctor: AdminDoctorDetail }>(
          await adminFetch(`/api/admin/doctors/${doctorId}`),
        );
        if (cancelled) return;
        const d = data.doctor;
        setDisplayName(d.displayName ?? "");
        setEmail(d.user.email ?? "");
        setPhone(d.user.phone ?? "");
        setDegree(d.degree ?? "");
        setLicenseNumber(d.licenseNumber);
        setSpecialization(d.specialization ?? "");
        setExperienceYears(
          d.experienceYears != null ? String(d.experienceYears) : "",
        );
        setBio(d.bio ?? "");
        setProfilePhotoUrl(d.profilePhotoUrl ?? "");
        setVisitFeeBdt(d.visitFeeBdt ?? "");
        setOnlineFeeBdt(d.onlineFeeBdt ?? "");
        setEmergencyFeeBdt(d.emergencyFeeBdt ?? "");
        setAcceptsEmergency(d.acceptsEmergency);
        setAcceptsOnlineConsultation(d.acceptsOnlineConsultation);
        setSelectedAreaIds(d.workingAreas.map((w) => w.area.id));
        setOriginalAreaIds(d.workingAreas.map((w) => w.area.id));
        setLegacyAreas(d.workingAreas.map((w) => w.area).filter((a) => a.type !== "DISTRICT" || !a.isActive));
        setSelectedCategoryIds(
          d.serviceCategories.map((c) => c.serviceCategory.id),
        );
      } catch (e) {
        if (!cancelled) {
          setLoadDoctorError(
            e instanceof Error ? e.message : "Could not load doctor",
          );
        }
      } finally {
        if (!cancelled) setLoadingDoctor(false);
      }
    }
    void loadDoctor();
    return () => {
      cancelled = true;
    };
  }, [mode, doctorId, loadRetryKey]);

  function toggleArea(id: string) {
    setSelectedAreaIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function toggleCategory(id: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    const expNum = experienceYears.trim()
      ? Number.parseInt(experienceYears, 10)
      : undefined;
    if (
      experienceYears.trim() !== "" &&
      (expNum === undefined || Number.isNaN(expNum) || expNum < 0)
    ) {
      setFormError(pick("অভিজ্ঞতার বছর শূন্য বা ধনাত্মক পূর্ণসংখ্যা দিন।", "Experience years must be a valid non-negative integer."));
      setSaving(false);
      return;
    }

    const feeNum = visitFeeBdt.trim()
      ? Number(visitFeeBdt)
      : undefined;
    if (
      visitFeeBdt.trim() !== "" &&
      (feeNum === undefined || !Number.isFinite(feeNum) || feeNum < 0)
    ) {
      setFormError(pick("সঠিক ভিজিট ফি দিন।", "Visit fee must be a valid non-negative number."));
      setSaving(false);
      return;
    }
    const extraFees = [onlineFeeBdt, emergencyFeeBdt];
    if (extraFees.some(v => v.trim() && (!Number.isFinite(Number(v)) || Number(v) < 0))) {
      setFormError(pick("অনলাইন ও জরুরি ফি সঠিকভাবে দিন।", "Enter valid non-negative online and emergency fees."));
      setSaving(false);
      return;
    }
    const onlineFee = onlineFeeBdt.trim() ? Number(onlineFeeBdt) : undefined;
    const emergencyFee = emergencyFeeBdt.trim() ? Number(emergencyFeeBdt) : undefined;

    try {
      if (mode === "create") {
        if (password.length < 8) {
          setFormError(pick("পাসওয়ার্ডে অন্তত ৮টি অক্ষর দিন।", "Password must be at least 8 characters."));
          setSaving(false);
          return;
        }

        const created = await readAdminJson<{ doctor: AdminDoctorDetail }>(
          await adminFetch("/api/admin/doctors", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: email.trim() || undefined,
              phone: phone.trim(),
              password,
              displayName: displayName.trim(),
              licenseNumber: licenseNumber.trim(),
              degree: degree.trim() || undefined,
              specialization: specialization.trim() || undefined,
              experienceYears: expNum,
              bio: bio.trim() || undefined,
              profilePhotoUrl: profilePhotoUrl.trim() || undefined,
              visitFeeBdt: feeNum,
              onlineFeeBdt: onlineFee,
              emergencyFeeBdt: emergencyFee,
              initialAreaIds: selectedAreaIds,
              initialServiceCategoryIds: selectedCategoryIds,
              baseSpecies,
              acceptsEmergency,
              acceptsOnlineConsultation,
            }),
          }),
        );

        const id = created.doctor.id;

        router.push(`/admin/doctors/${id}?section=documents`);
        router.refresh();
        return;
      }

      if (!doctorId) {
        setFormError(pick("ডাক্তারের আইডি নেই।", "Missing doctor id."));
        setSaving(false);
        return;
      }

      await readAdminJson(
        await adminFetch(`/api/admin/doctors/${doctorId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim() || null,
            phone: phone.trim(),
            displayName: displayName.trim() || null,
            licenseNumber: licenseNumber.trim(),
            degree: degree.trim() || null,
            specialization: specialization.trim() || null,
            experienceYears:
              experienceYears.trim() === ""
                ? null
                : expNum ?? null,
            bio: bio.trim() || null,
            profilePhotoUrl: profilePhotoUrl.trim() || null,
            visitFeeBdt:
              visitFeeBdt.trim() === "" ? null : (feeNum ?? null),
            onlineFeeBdt: onlineFee ?? null,
            emergencyFeeBdt: emergencyFee ?? null,
            initialAreaIds: selectedAreaIds.length === originalAreaIds.length &&
              selectedAreaIds.every(id => originalAreaIds.includes(id)) ? undefined : selectedAreaIds,
            initialServiceCategoryIds: selectedCategoryIds,
            acceptsEmergency,
            acceptsOnlineConsultation,
          }),
        }),
      );

      router.push(`/admin/doctors/${doctorId}`);
      router.refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (loadingRefs || (mode === "edit" && loadingDoctor)) {
    return <AdminLoadingState message={pick("ফর্ম লোড হচ্ছে…", "Loading form…")} />;
  }

  if (refsError) return <AdminErrorState message={refsError}
    onRetry={() => setRefsRetry(k => k + 1)} />;

  if (mode === "edit" && loadDoctorError) {
    return (
      <div className="space-y-4">
        <AdminErrorState
          message={loadDoctorError}
          onRetry={() => setLoadRetryKey((k) => k + 1)}
        />
      </div>
    );
  }

  const sortedAreas = areas.filter((a) => a.type === "DISTRICT" && a.isActive).sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return (
    <form onSubmit={(ev) => void handleSubmit(ev)} className="space-y-6" lang={lang}>
      {formError ? (
        <AdminErrorState title={pick("সংরক্ষণ বা ডেটা ত্রুটি", "Save or data error")} message={formError} />
      ) : null}

      <AdminFormSection
        title={pick("পরিচয় ও যোগাযোগ", "Identity and contact")}
        description={
          mode === "create"
            ? pick("নতুন অ্যাকাউন্টের জন্য পাসওয়ার্ড বাধ্যতামূলক।", "A password is required for a new account.")
            : pick("ইমেইল ও ফোন আপডেট করুন।", "Update email and phone.")
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {mode === "create" ? (
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {pick("পাসওয়ার্ড *", "Password *")}
              <input
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(ev) => setPassword(ev.target.value)}
                className={inputClassName()}
              />
            </label>
          ) : null}
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {pick("নাম *", "Name *")}
            <input
              required
              value={displayName}
              onChange={(ev) => setDisplayName(ev.target.value)}
              className={inputClassName()}
            />
          </label>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {pick("ইমেইল (ঐচ্ছিক)", "Email (optional)")}
            <input
              type="email"
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              className={inputClassName()}
            />
          </label>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {pick("ফোন *", "Phone *")}
            <input
              required
              value={phone}
              onChange={(ev) => setPhone(ev.target.value)}
              className={inputClassName()}
            />
          </label>
        </div>
      </AdminFormSection>

      <AdminFormSection title={pick("পেশাগত তথ্য", "Professional information")} description={pick("লাইসেন্স, ডিগ্রি, ভিজিট ফি।", "License, degree and visit fee.")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {pick("ডিগ্রি", "Degree")}
            <input
              value={degree}
              onChange={(ev) => setDegree(ev.target.value)}
              className={inputClassName()}
            />
          </label>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {pick("লাইসেন্স / নিবন্ধন নম্বর *", "License / registration number *")}
            <input
              required
              value={licenseNumber}
              onChange={(ev) => setLicenseNumber(ev.target.value)}
              className={inputClassName()}
            />
          </label>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {pick("বিশেষতা", "Specialty")}
            <input
              value={specialization}
              onChange={(ev) => setSpecialization(ev.target.value)}
              className={inputClassName()}
            />
          </label>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {pick("অভিজ্ঞতা (বছর)", "Experience (years)")}
            <input
              inputMode="numeric"
              value={experienceYears}
              onChange={(ev) => setExperienceYears(ev.target.value)}
              placeholder={pick("যেমন ৫", "e.g. 5")}
              className={inputClassName()}
            />
          </label>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {pick("ভিজিট ফি (BDT)", "Visit fee (BDT)")}
            <input
              inputMode="decimal"
              value={visitFeeBdt}
              onChange={(ev) => setVisitFeeBdt(ev.target.value)}
              placeholder={pick("যেমন ৫০০", "e.g. 500")}
              className={inputClassName()}
            />
          </label>
          {([
            [pick("অনলাইন ফি (BDT)", "Online fee (BDT)"), onlineFeeBdt, setOnlineFeeBdt],
            [pick("জরুরি ফি (BDT)", "Emergency fee (BDT)"), emergencyFeeBdt, setEmergencyFeeBdt],
          ] as const).map(([label, value, update]) => <label key={label} className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {label}<input type="number" min="0" step="0.01" value={value} onChange={e => update(e.target.value)} className={inputClassName()} />
          </label>)}
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 sm:col-span-2">
            {pick("প্রোফাইল ছবির URL", "Profile photo URL")}
            <input
              value={profilePhotoUrl}
              onChange={(ev) => setProfilePhotoUrl(ev.target.value)}
              placeholder="https://…"
              className={inputClassName()}
            />
          </label>
        </div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          {pick("পরিচিতি", "Bio")}
          <textarea
            rows={4}
            value={bio}
            onChange={(ev) => setBio(ev.target.value)}
            className={cn(inputClassName(), "font-normal")}
          />
        </label>
      </AdminFormSection>

      <AdminFormSection title={pick("জরুরি ও অনলাইন", "Emergency and online")} description={pick("সেবার ধরন অনুযায় চেকবক্স।", "Select available service types.")}>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">
            <input
              type="checkbox"
              checked={acceptsEmergency}
              onChange={(ev) => setAcceptsEmergency(ev.target.checked)}
              className="h-4 w-4 rounded border-zinc-400 text-emerald-700"
            />
            {pick("জরুরি সেবা গ্রহণ", "Accepts emergency visits")}
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">
            <input
              type="checkbox"
              checked={acceptsOnlineConsultation}
              onChange={(ev) => setAcceptsOnlineConsultation(ev.target.checked)}
              className="h-4 w-4 rounded border-zinc-400 text-emerald-700"
            />
            {pick("অনলাইন পরামর্শ", "Online consultations")}
          </label>
        </div>
      </AdminFormSection>

      {mode === "create" && <AdminFormSection title={pick("প্রাথমিক কাজের ক্ষেত্র", "Initial practice areas")}
        description={pick("পোষা প্রাণীর তথ্য তৈরি করার পর আলাদাভাবে যোগ করুন।", "Add pet practice details after creating the profile.")}>
        <div className="flex flex-wrap gap-4">
          {([["cattle_goat", pick("গরু-ছাগল", "Cattle and goats")],
            ["poultry_duck", pick("হাঁস-মুরগি", "Poultry and ducks")]] as const).map(([value, label]) =>
            <label key={value} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={baseSpecies.includes(value)} onChange={() =>
                setBaseSpecies(prev => prev.includes(value) ? prev.filter(x => x !== value) : [...prev, value])} />
              {label}
            </label>)}
        </div>
      </AdminFormSection>}

      <AdminFormSection
        title={pick("সার্ভিস এলাকা", "Service areas")}
        description={pick("এক বা একাধিক জেলা বাছুন। জেলার সব এলাকা অন্তর্ভুক্ত হবে।", "Select districts to cover all their subareas.")}
      >
        {legacyAreas.filter((a) => selectedAreaIds.includes(a.id)).map((a) => <div key={a.id}
          className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--pd-admin-border)] p-3 text-sm">
          <span>{lang === "bn" ? a.nameBn ?? a.name : a.name} · {pick("পুরোনো নির্বাচন", "Legacy selection")}</span>
          <AdminActionButton variant="secondary" onClick={() => toggleArea(a.id)}>{pick("সরান", "Remove")}</AdminActionButton>
        </div>)}
        <div className="max-h-52 overflow-y-auto rounded-lg border border-zinc-200 p-2 dark:border-zinc-700">
          {sortedAreas.length === 0 ? (
            <p className="text-sm text-zinc-500">{pick("কোনো এলাকা লোড হয়নি।", "No areas loaded.")}</p>
          ) : (
            <ul className="space-y-1">
              {sortedAreas.map((a) => (
                <li key={a.id}>
                  <label className="flex cursor-pointer items-start gap-2 text-sm text-zinc-800 dark:text-zinc-200">
                    <input
                      type="checkbox"
                      checked={selectedAreaIds.includes(a.id)}
                      onChange={() => toggleArea(a.id)}
                      className="mt-0.5 h-4 w-4 rounded border-zinc-400 text-emerald-700"
                    />
                    <span>
                      {lang === "bn" ? (a.nameBn ?? a.name) : a.name}{" "}
                      <span className="text-xs text-zinc-400">· {a.type}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      </AdminFormSection>

      <AdminFormSection title={pick("সেবা বিভাগ", "Service categories")} description={pick("ক্যাটালগ থেকে বিভাগ বাছাই।", "Select categories from the catalog.")}>
        <div className="max-h-52 overflow-y-auto rounded-lg border border-zinc-200 p-2 dark:border-zinc-700">
          {categories.length === 0 ? (
            <p className="text-sm text-zinc-500">{pick("ক্যাটালগে কোনো বিভাগ নেই।", "No categories in the catalog.")}</p>
          ) : (
            <ul className="space-y-1">
              {categories.map((c) => (
                <li key={c.id}>
                  <label className="flex cursor-pointer items-start gap-2 text-sm text-zinc-800 dark:text-zinc-200">
                    <input
                      type="checkbox"
                      checked={selectedCategoryIds.includes(c.id)}
                      onChange={() => toggleCategory(c.id)}
                      className="mt-0.5 h-4 w-4 rounded border-zinc-400 text-emerald-700"
                    />
                    <span>{c.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      </AdminFormSection>

      <div className="flex flex-wrap gap-3">
        <AdminActionButton type="submit" variant="primary" disabled={saving}>
          {saving ? pick("সংরক্ষণ…", "Saving…") : mode === "create" ? pick("ডাক্তার তৈরি", "Create doctor") : pick("পরিবর্তন সংরক্ষণ", "Save changes")}
        </AdminActionButton>
        <AdminActionButton
          href={
            mode === "edit" && doctorId
              ? `/admin/doctors/${doctorId}`
              : "/admin/doctors"
          }
          variant="secondary"
        >
          {pick("বাতিল", "Cancel")}
        </AdminActionButton>
      </div>
    </form>
  );
}

"use client";

import { Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { Field } from "./Field";
import { PageModal } from "./PageModal";
import { numberOrNull, PACKAGES_URL, useSave, type PackageInput, type PartnerPackage } from "./shared";

export function PackagesTab({ packages, onChanged }: Readonly<{ packages: PartnerPackage[]; onChanged: () => Promise<void> }>) {
  const { pick, n } = useAdminI18n();
  const [editing, setEditing] = useState<PartnerPackage | "NEW" | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-[var(--pd-admin-muted)]">
          {pick(
            "এগুলো ডাক্তারের প্যাকেজ। এআই টেকনিশিয়ানের মাসিক ফি ‘এআই ফি নীতি’ পাতায় বদলানো যায়।",
            "These packages are for doctors. The AI technician monthly fee is set on the AI fee policy page.",
          )}
        </p>
        <AdminActionButton onClick={() => setEditing("NEW")}>
          <Plus className="size-4" aria-hidden />
          {pick("নতুন প্যাকেজ", "New package")}
        </AdminActionButton>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {packages.map((p) => (
          <AdminCard
            key={p.id}
            title={pick(p.nameBn, p.nameEn)}
            action={<AdminBadge variant={p.isActive ? "success" : "neutral"}>{p.isActive ? pick("চালু", "On") : pick("বন্ধ", "Off")}</AdminBadge>}
          >
            <p className="text-2xl font-semibold tabular-nums">
              ৳ {n(p.priceBdt)}{" "}
              <span className="text-sm font-normal text-[var(--pd-admin-muted)]">
                {pick(`/ ${n(p.durationMonths)} মাস`, `/ ${n(p.durationMonths)} month${p.durationMonths > 1 ? "s" : ""}`)}
              </span>
            </p>
            <ul className="mt-3 space-y-1 text-sm text-[var(--pd-admin-muted)]">
              {p.contactsMin ? (
                <li>
                  {pick(
                    `সপ্তাহে সম্ভাব্য যোগাযোগ ${n(p.contactsMin)}${p.contactsMax ? `–${n(p.contactsMax)}` : ""}`,
                    `Expected contacts a week: ${n(p.contactsMin)}${p.contactsMax ? `–${n(p.contactsMax)}` : ""}`,
                  )}
                </li>
              ) : null}
              <li>{p.maxDistricts ? pick(`সর্বোচ্চ ${n(p.maxDistricts)} জেলা`, `Up to ${n(p.maxDistricts)} districts`) : pick("জেলার আলাদা সীমা নেই", "No separate district limit")}</li>
              {pick(p.descriptionBn ?? "", p.descriptionEn ?? "") ? <li>{pick(p.descriptionBn ?? "", p.descriptionEn ?? "")}</li> : null}
            </ul>
            <AdminActionButton variant="secondary" className="mt-4" onClick={() => setEditing(p)}>
              <Pencil className="size-4" aria-hidden />
              {pick("বদলান", "Edit")}
            </AdminActionButton>
          </AdminCard>
        ))}
      </div>
      {editing ? (
        <PackageModal
          current={editing === "NEW" ? null : editing}
          onClose={() => setEditing(null)}
          onDone={async () => {
            setEditing(null);
            await onChanged();
          }}
        />
      ) : null}
    </div>
  );
}

function PackageModal({
  current,
  onClose,
  onDone,
}: Readonly<{ current: PartnerPackage | null; onClose: () => void; onDone: () => Promise<void> }>) {
  const { pick } = useAdminI18n();
  const { busy, save } = useSave();
  const [form, setForm] = useState({
    nameBn: current?.nameBn ?? "",
    nameEn: current?.nameEn ?? "",
    descriptionBn: current?.descriptionBn ?? "",
    descriptionEn: current?.descriptionEn ?? "",
    priceBdt: String(current?.priceBdt ?? ""),
    durationMonths: String(current?.durationMonths ?? 1),
    contactsMin: String(current?.contactsMin ?? ""),
    contactsMax: String(current?.contactsMax ?? ""),
    maxDistricts: String(current?.maxDistricts ?? ""),
    sortOrder: String(current?.sortOrder ?? 0),
  });
  const [isActive, setIsActive] = useState(current?.isActive ?? true);
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (event: { target: { value: string } }) => setForm((old) => ({ ...old, [key]: event.target.value })),
  });
  const number = { type: "number", step: 1, min: 1 } as const;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const body: PackageInput = {
      nameBn: form.nameBn.trim(),
      nameEn: form.nameEn.trim(),
      descriptionBn: form.descriptionBn.trim() || null,
      descriptionEn: form.descriptionEn.trim() || null,
      priceBdt: Number(form.priceBdt),
      durationMonths: Number(form.durationMonths),
      contactsMin: numberOrNull(form.contactsMin),
      contactsMax: numberOrNull(form.contactsMax),
      maxDistricts: numberOrNull(form.maxDistricts),
      sortOrder: Number(form.sortOrder),
      isActive,
    };
    const url = current ? `${PACKAGES_URL}/packages/${current.id}` : `${PACKAGES_URL}/packages`;
    if (await save(url, current ? "PUT" : "POST", body, pick("প্যাকেজ সংরক্ষিত হয়েছে।", "Package saved."))) await onDone();
  }

  return (
    <PageModal
      title={current ? pick("প্যাকেজ বদলান", "Edit package") : pick("নতুন প্যাকেজ", "New package")}
      description={pick("দাম বদলালে আগের পরিশোধিত মেয়াদ বদলাবে না।", "A new price does not change periods already paid.")}
      size="lg"
      onClose={onClose}
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => void submit(event)}>
        <Field label={pick("নাম (বাংলা)", "Name (Bangla)")} required minLength={2} maxLength={80} {...bind("nameBn")} />
        <Field label={pick("নাম (ইংরেজি)", "Name (English)")} required minLength={2} maxLength={80} {...bind("nameEn")} />
        <Field label={pick("দাম (টাকা)", "Price (BDT)")} required type="number" min={1} max={1000000} step="any" {...bind("priceBdt")} />
        <Field label={pick("মেয়াদ (মাস)", "Length (months)")} required {...number} max={12} {...bind("durationMonths")} />
        <Field label={pick("সপ্তাহে যোগাযোগ, কমপক্ষে", "Contacts a week, from")} {...number} max={1000} {...bind("contactsMin")} />
        <Field
          label={pick("সপ্তাহে যোগাযোগ, সর্বোচ্চ", "Contacts a week, to")}
          {...number}
          min={form.contactsMin || 1}
          max={1000}
          hint={pick("এটি সম্ভাব্য সংখ্যা, নিশ্চয়তা নয়।", "An expectation, not a promise.")}
          {...bind("contactsMax")}
        />
        <Field label={pick("সর্বোচ্চ জেলা", "Most districts")} {...number} max={5} hint={pick("খালি রাখলে সাধারণ সীমা ৫।", "Empty keeps the general limit of 5.")} {...bind("maxDistricts")} />
        <Field label={pick("দেখানোর ক্রম", "Display order")} required type="number" min={0} max={1000} step={1} {...bind("sortOrder")} />
        <Field className="sm:col-span-2" label={pick("বিবরণ (বাংলা)", "Description (Bangla)")} maxLength={400} {...bind("descriptionBn")} />
        <Field className="sm:col-span-2" label={pick("বিবরণ (ইংরেজি)", "Description (English)")} maxLength={400} {...bind("descriptionEn")} />
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" className="size-4 accent-[#ff6c2f]" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
          {pick("ডাক্তাররা এই প্যাকেজ নিতে পারবেন", "Doctors can buy this package")}
        </label>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <AdminActionButton type="button" variant="secondary" onClick={onClose}>
            {pick("বাতিল", "Cancel")}
          </AdminActionButton>
          <AdminActionButton type="submit" disabled={busy}>
            {pick("সংরক্ষণ", "Save")}
          </AdminActionButton>
        </div>
      </form>
    </PageModal>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { errorText, useCustomerFormat } from "@/components/admin/customers/customer-ui";
import { LoadingRows } from "@/components/admin/customers/CustomerRecords";
import { adminGet, adminPatch } from "@/components/admin/portal/api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { showToast } from "@/lib/admin/toast";

import { animalName, labelOf, SEXES, type AnimalCatalog, type AnimalDetail } from "./animal-api";
import { useAnimalDetail } from "./AnimalDetailView";

export function AnimalEditForm({ animalId }: Readonly<{ animalId: string }>) {
  const { pick } = useAdminI18n();
  const { detail, error, reload } = useAnimalDetail(animalId);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <AdminPageHeader title={pick("প্রাণীর তথ্য সম্পাদনা", "Edit animal details")} description={detail ? animalName(detail, pick) : undefined} />
      {detail ? (
        detail.can.edit ? (
          <Form animal={detail} />
        ) : (
          <AdminCard>
            <p className="text-sm">{pick("এই প্রাণীর তথ্য বদলানোর অনুমতি আপনার নেই, অথবা প্রাণীটি মুছে ফেলা হয়েছে।", "You may not edit this animal, or it has been deleted.")}</p>
          </AdminCard>
        )
      ) : (
        <AdminCard flush>
          {error ? <div className="space-y-3 p-5"><p role="alert" className="text-sm">{error}</p><AdminErrorState message={error} onRetry={reload} /></div> : <LoadingRows />}
        </AdminCard>
      )}
    </div>
  );
}

function Form({ animal: a }: Readonly<{ animal: AnimalDetail }>) {
  const { pick, n } = useAdminI18n();
  const f = useCustomerFormat();
  const router = useRouter();
  const start = { name: a.name ?? "", tagNumber: a.tag ?? "", breedCode: a.breed?.code ?? "", breedNote: a.breedNote ?? "", sex: a.sex as string, dateOfBirth: a.bornAt?.slice(0, 10) ?? "", color: a.color ?? "", notes: a.notes ?? "" };
  type Key = keyof typeof start;
  const [v, setV] = useState(start);
  const [breeds, setBreeds] = useState(a.breed ? [a.breed] : []);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const changed = (Object.keys(start) as Key[]).filter((k) => v[k].trim() !== start[k]);
  // A birth date can be corrected but not removed.
  const dateCleared = changed.includes("dateOfBirth") && !v.dateOfBirth;
  const set = (k: Key) => (e: { target: { value: string } }) => setV((old) => ({ ...old, [k]: e.target.value }));

  const speciesCode = a.species.code;
  useEffect(() => {
    let live = true;
    adminGet<AnimalCatalog>("animals/catalog")
      .then((c) => {
        const all = c.find((s) => s.code === speciesCode)?.breeds ?? [];
        // A breed that is no longer offered stays selectable for the animal that has it.
        if (live) setBreeds((now) => [...all, ...now.filter((b) => !all.some((x) => x.code === b.code))]);
      })
      .catch((e: unknown) => live && setError(errorText(e)));
    return () => {
      live = false;
    };
  }, [speciesCode]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // Only what was changed is sent, so an untouched field can never be overwritten by an older copy.
      const r = await adminPatch<{ stageCleared: boolean }>(`animals/${a.id}`, { ...Object.fromEntries(changed.map((k) => [k, v[k].trim()])), reason: reason.trim() });
      showToast(r.stageCleared ? pick("সংরক্ষণ হয়েছে। নতুন তথ্যের সঙ্গে আগের শ্রেণি মেলে না, তাই শ্রেণি মুছে গেছে।", "Saved. The old stage does not fit the new details, so it was cleared.") : pick("তথ্য সংরক্ষণ হয়েছে", "Details saved"), "success");
      router.push(`/admin/animals/${a.id}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  const input = (k: Key, label: string, max: number, hint?: string) => (
    <label className={adminLabelClass("space-y-1.5")}>
      <span className="block">{label}</span>
      <input className={adminInputClass()} value={v[k]} onChange={set(k)} maxLength={max} />
      {hint ? <span className={adminHintClass}>{hint}</span> : null}
    </label>
  );

  return (
    <form onSubmit={save}>
      <AdminCard>
        <div className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            {input("name", pick("নাম", "Name"), 120)}
            {input("tagNumber", pick("ট্যাগ নম্বর", "Tag number"), 120, pick("একই মালিকের দুটি প্রাণীতে এক ট্যাগ চলবে না", "One owner cannot use a tag twice"))}
            <label className={adminLabelClass("space-y-1.5")}>
              <span className="block">{pick("জাত", "Breed")}</span>
              <select className={adminInputClass()} value={v.breedCode} onChange={set("breedCode")}>
                <option value="">{pick("জাত দেওয়া হয়নি", "No breed given")}</option>
                {breeds.map((b) => <option key={b.code} value={b.code}>{labelOf(b, pick)}</option>)}
              </select>
            </label>
            {input("breedNote", pick("জাতের বাড়তি তথ্য", "Breed note"), 200, pick("যেমন: ৭৫% ফ্রিজিয়ান সংকর", "For example: 75% Friesian cross"))}
            <label className={adminLabelClass("space-y-1.5")}>
              <span className="block">{pick("লিঙ্গ", "Sex")}</span>
              <select className={adminInputClass()} value={v.sex} onChange={set("sex")}>
                {SEXES.map((s) => <option key={s} value={s}>{f.code(s)}</option>)}
              </select>
            </label>
            <label className={adminLabelClass("space-y-1.5")}>
              <span className="block">{pick("জন্মতারিখ", "Birth date")}</span>
              <input type="date" className={adminInputClass()} value={v.dateOfBirth} max={new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })} onChange={set("dateOfBirth")} />
              <span className={adminHintClass}>{dateCleared ? pick("জন্মতারিখ বদলানো যায়, মুছে ফেলা যায় না", "The birth date can be changed, not removed") : a.bornApprox ? pick("এখনকার তারিখটি আনুমানিক", "The current date is approximate") : ""}</span>
            </label>
            {input("color", pick("রং", "Colour"), 80)}
          </div>
          <label className={adminLabelClass("space-y-1.5")}>
            <span className="block">{pick("নোট", "Notes")}</span>
            <textarea rows={4} className={adminInputClass()} value={v.notes} onChange={set("notes")} maxLength={4000} />
            <span className={adminHintClass}>{pick("খামারিও এই নোট দেখেন", "The farmer sees these notes too")}</span>
          </label>
          {changed.includes("sex") || changed.includes("dateOfBirth") ? (
            <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              {pick("লিঙ্গ বা বয়স বদলালে টিকা, রেশন ও শ্রেণির হিসাব বদলে যেতে পারে। আগে খামারির কাছে নিশ্চিত হোন।", "Sex and age drive the vaccine, ration and stage rules. Confirm with the farmer first.")}
            </p>
          ) : null}
          <label className={adminLabelClass("space-y-1.5")}>
            <span className="block">{pick("বদলের কারণ", "Reason for the change")}</span>
            <textarea rows={3} className={adminInputClass()} value={reason} onChange={(e) => setReason(e.target.value)} minLength={10} maxLength={500} required />
            <span className={adminHintClass}>{pick(`কমপক্ষে ${n(10)} অক্ষর। অ্যাডমিন লগে থাকবে।`, "At least 10 characters. Kept in the admin log.")}</span>
          </label>
          {error ? <p role="alert" className="rounded-lg bg-[#ef5f5f]/10 px-4 py-3 text-sm text-[#b91c1c] dark:text-red-200">{error}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <AdminActionButton href={`/admin/animals/${a.id}`} variant="secondary">{pick("ফিরে যান", "Back")}</AdminActionButton>
            <AdminActionButton type="submit" disabled={busy || dateCleared || changed.length === 0 || reason.trim().length < 10}>{busy ? pick("সংরক্ষণ হচ্ছে…", "Saving…") : pick("সংরক্ষণ করুন", "Save")}</AdminActionButton>
          </div>
        </div>
      </AdminCard>
    </form>
  );
}

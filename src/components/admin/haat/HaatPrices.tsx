"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { haatApi, type HaatPrice } from "@/lib/admin/haat-api";

import { useHaatAction, useHaatLoad, useHaatText } from "./haat-shared";

type Form = { id?: string; species: string; breed: string; sex: string; basis: HaatPrice["basis"]; minBdt: string; maxBdt: string; minMonths: string; maxMonths: string; source: string; effectiveDate: string };

const DAYS = 30.4;
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
const blank = (): Form => ({ species: "COW", breed: "", sex: "", basis: "PER_KG_LIVE", minBdt: "", maxBdt: "", minMonths: "", maxMonths: "", source: "", effectiveDate: today() });
const toForm = (r: HaatPrice): Form => ({
  id: r.id,
  species: r.species,
  breed: r.breed ?? "",
  sex: r.sex ?? "",
  basis: r.basis,
  minBdt: String(r.minBdt),
  maxBdt: String(r.maxBdt),
  minMonths: r.minAgeDays === null ? "" : String(Math.round(r.minAgeDays / DAYS)),
  maxMonths: r.maxAgeDays === null ? "" : String(Math.round(r.maxAgeDays / DAYS)),
  source: r.source ?? "",
  effectiveDate: r.effectiveDate,
});

export function HaatPrices() {
  const { pick, n, money, label, date } = useHaatText();
  const { data, error, reload } = useHaatLoad(haatApi.prices);
  const { busy, run } = useHaatAction();
  const [form, setForm] = useState<Form | null>(null);
  const set = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));
  const species = data?.species ?? [];
  const breeds = species.find((s) => s.code === form?.species)?.breeds ?? [];

  const save = async (f: Form) => {
    const days = (months: string) => (months === "" ? null : Math.round(Number(months) * DAYS));
    const row = {
      ...(f.id ? { id: f.id } : {}),
      species: f.species,
      breed: f.breed || null,
      sex: (f.sex || null) as HaatPrice["sex"],
      basis: f.basis,
      minBdt: Number(f.minBdt),
      maxBdt: Number(f.maxBdt),
      minAgeDays: days(f.minMonths),
      maxAgeDays: days(f.maxMonths),
      source: f.source.trim(),
      effectiveDate: f.effectiveDate,
    };
    if (await run(() => haatApi.savePrice(row), pick("দর সংরক্ষণ হয়েছে", "Price saved"))) {
      setForm(null);
      await reload();
    }
  };
  const remove = async (row: HaatPrice) => {
    if (!(await adminConfirm(pick("এই দরটি মুছে ফেলবেন?", "Delete this price?")))) return;
    if (await run(() => haatApi.deletePrice(row.id), pick("দর মুছে ফেলা হয়েছে", "Price deleted"))) await reload();
  };
  const ready = form !== null && Number(form.minBdt) > 0 && Number(form.maxBdt) >= Number(form.minBdt) && form.source.trim() !== "" && form.effectiveDate !== "";
  const add = <AdminActionButton onClick={() => setForm(blank())}>{pick("দর যোগ করুন", "Add a price")}</AdminActionButton>;

  return (
    <div className="space-y-6">
      <AdminPageHeader title={pick("রেফারেন্স দর", "Reference prices")} description={pick("বিক্রেতার দাম সহায়ক শুধু এই দর থেকে হিসাব হয়", "The seller's price guide is worked out from these")} actions={add} />
      {error ? <AdminErrorState message={error} onRetry={() => void reload()} /> : null}
      {!data ? (
        error ? null : <AdminLoadingState />
      ) : data.rows.length === 0 ? (
        <AdminEmptyState title={pick("এখনো কোনো দর দেওয়া হয়নি", "No prices yet")} description={pick("দর না থাকলে অ্যাপে দাম সহায়ক দেখাবে না। বাজারের যাচাই করা দর দিন।", "Without prices the app shows no price guide. Enter checked market prices.")} action={add} />
      ) : (
        <AdminCard flush>
          <AdminTable
            headers={[pick("প্রাণী", "Animal"), pick("বয়স", "Age"), pick("ভিত্তি", "Basis"), pick("দর", "Price"), pick("উৎস", "Source"), pick("কার্যকর", "From"), pick("কাজ", "Actions")]}
            rows={data.rows.map((r) => {
              const sp = species.find((s) => s.code === r.species);
              const age = [r.minAgeDays, r.maxAgeDays].map((d) => (d === null ? "" : n(Math.round(d / DAYS))));
              return [
                [sp ? label(sp) : r.species, r.breed ? label(sp?.breeds.find((b) => b.code === r.breed)) || r.breed : pick("সব জাত", "all breeds"), r.sex === "MALE" ? pick("পুরুষ", "male") : r.sex === "FEMALE" ? pick("স্ত্রী", "female") : ""].filter(Boolean).join(" • "),
                r.minAgeDays === null && r.maxAgeDays === null ? pick("সব বয়স", "Any") : `${age[0]}–${age[1]} ${pick("মাস", "months")}`,
                r.basis === "PER_KG_LIVE" ? pick("জীবন্ত ওজনের প্রতি কেজি", "Per kg live weight") : pick("প্রতি প্রাণী", "Per animal"),
                `${money(r.minBdt)} – ${money(r.maxBdt)}`,
                r.source ?? "—",
                date(r.effectiveDate),
                <div key="a" className="flex flex-wrap gap-2">
                  <AdminActionButton variant="secondary" disabled={busy} onClick={() => setForm(toForm(r))}>{pick("সম্পাদনা", "Edit")}</AdminActionButton>
                  <AdminActionButton variant="ghost" disabled={busy} onClick={() => void remove(r)}>{pick("মুছুন", "Delete")}</AdminActionButton>
                </div>,
              ];
            })}
          />
        </AdminCard>
      )}
      {form ? (
        <AdminModal
          title={form.id ? pick("দর সম্পাদনা", "Edit price") : pick("নতুন দর", "New price")}
          size="lg"
          closeLabel={pick("বন্ধ", "Close")}
          onClose={() => setForm(null)}
          footer={<AdminActionButton disabled={busy || !ready} onClick={() => void save(form)}>{pick("সংরক্ষণ", "Save")}</AdminActionButton>}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={adminLabelClass()}>{pick("প্রজাতি", "Species")}<select className={adminInputClass("mt-1")} value={form.species} onChange={(e) => set({ species: e.target.value, breed: "" })}>{species.map((s) => <option key={s.code} value={s.code}>{label(s)}</option>)}</select></label>
            <label className={adminLabelClass()}>{pick("জাত", "Breed")}<select className={adminInputClass("mt-1")} value={form.breed} onChange={(e) => set({ breed: e.target.value })}><option value="">{pick("সব জাত", "All breeds")}</option>{breeds.map((b) => <option key={b.code} value={b.code}>{label(b)}</option>)}</select></label>
            <label className={adminLabelClass()}>{pick("লিঙ্গ", "Sex")}<select className={adminInputClass("mt-1")} value={form.sex} onChange={(e) => set({ sex: e.target.value })}><option value="">{pick("দুটোই", "Both")}</option><option value="MALE">{pick("পুরুষ", "Male")}</option><option value="FEMALE">{pick("স্ত্রী", "Female")}</option></select></label>
            <label className={adminLabelClass()}>{pick("ভিত্তি", "Basis")}<select className={adminInputClass("mt-1")} value={form.basis} onChange={(e) => set({ basis: e.target.value as HaatPrice["basis"] })}><option value="PER_KG_LIVE">{pick("জীবন্ত ওজনের প্রতি কেজি", "Per kg live weight")}</option><option value="PER_HEAD">{pick("প্রতি প্রাণী", "Per animal")}</option></select></label>
            <label className={adminLabelClass()}>{pick("সর্বনিম্ন (৳)", "Lowest (৳)")}<input className={adminInputClass("mt-1")} type="number" min="1" value={form.minBdt} onChange={(e) => set({ minBdt: e.target.value })} /></label>
            <label className={adminLabelClass()}>{pick("সর্বোচ্চ (৳)", "Highest (৳)")}<input className={adminInputClass("mt-1")} type="number" min="1" value={form.maxBdt} onChange={(e) => set({ maxBdt: e.target.value })} /></label>
            <label className={adminLabelClass()}>{pick("বয়স, কত মাস থেকে", "Age from (months)")}<input className={adminInputClass("mt-1")} type="number" min="0" value={form.minMonths} onChange={(e) => set({ minMonths: e.target.value })} /></label>
            <label className={adminLabelClass()}>{pick("বয়স, কত মাস পর্যন্ত", "Age to (months)")}<input className={adminInputClass("mt-1")} type="number" min="0" value={form.maxMonths} onChange={(e) => set({ maxMonths: e.target.value })} /></label>
            <label className={adminLabelClass("sm:col-span-2")}>{pick("উৎস", "Source")}<input className={adminInputClass("mt-1")} maxLength={300} value={form.source} onChange={(e) => set({ source: e.target.value })} placeholder={pick("যেমন: গোপালগঞ্জ হাট, ২০ ডিসেম্বর", "e.g. Gopalganj market, 20 December")} /><span className={adminHintClass}>{pick("আন্দাজের দর দেবেন না। কোথা থেকে নেওয়া, তা লিখুন।", "No guessed prices. Say where it came from.")}</span></label>
            <label className={adminLabelClass()}>{pick("কার্যকর তারিখ", "Effective from")}<input className={adminInputClass("mt-1")} type="date" value={form.effectiveDate} onChange={(e) => set({ effectiveDate: e.target.value })} /></label>
          </div>
        </AdminModal>
      ) : null}
    </div>
  );
}

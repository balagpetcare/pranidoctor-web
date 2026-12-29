"use client";

import { Baby, Bug, Camera, ClipboardList, HeartPulse, Milk, MoveRight, Pill, Stethoscope, Syringe, Tags, Tractor, UserCog, Video, Weight, Wheat } from "lucide-react";
import { useState } from "react";

import { AdminCard } from "@/components/admin-ui/AdminCard";
import { ChipGroup, Timeline, type TimelineSource } from "@/components/admin/customers/CustomerActivity";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

/** What happened, and which cells say it best. */
const SOURCES: Record<string, TimelineSource> = {
  movements: { icon: MoveRight, label: ["খামার বা অবস্থা বদল", "Move or status change"], code: ["event"], text: ["from", "to"] },
  stages: { icon: Tractor, label: ["শ্রেণি বদল", "Stage changed"], code: ["stage"] },
  identifiers: { icon: Tags, label: ["পরিচয় নম্বর যোগ", "ID number added"], code: ["kind"], text: ["value"] },
  batches: { icon: Tractor, label: ["মোটাতাজাকরণ ব্যাচে যোগ", "Joined a fattening batch"], text: ["name"] },
  photos: { icon: Camera, label: ["ছবি যোগ", "Photo added"], code: ["angle"] },
  weights: { icon: Weight, label: ["ওজন মাপা", "Weighed"], text: ["kg"], unit: ["কেজি", "kg"], code: ["source"] },
  batchWeights: { icon: Weight, label: ["ব্যাচে ওজন মাপা", "Weighed in batch"], text: ["kg"], unit: ["কেজি", "kg"] },
  milk: { icon: Milk, label: ["দুধ দোহন", "Milked"], text: ["litres"], unit: ["লিটার", "litres"], code: ["session"] },
  rations: { icon: Wheat, label: ["রেশন তৈরি", "Ration made"], code: ["tier"] },
  rationEvents: { icon: Wheat, label: ["রেশনের তদারকি", "Ration oversight"], code: ["action", "by"], text: ["note"] },
  reproduction: { icon: Baby, label: ["প্রজননের ঘটনা", "Breeding event"], code: ["event"], text: ["note"] },
  inseminations: { icon: Baby, label: ["কৃত্রিম প্রজনন", "Inseminated"], text: ["semen", "provider"] },
  vaccinations: { icon: Syringe, label: ["টিকা দেওয়া", "Vaccinated"], text: ["name"], dayOnly: true },
  dewormings: { icon: Bug, label: ["কৃমিনাশক দেওয়া", "Dewormed"], text: ["name", "product"], dayOnly: true },
  checkins: { icon: HeartPulse, label: ["দৈনিক অবস্থা", "Daily check-in"], code: ["condition"], text: ["note"] },
  health: { icon: HeartPulse, label: ["স্বাস্থ্য রেকর্ড", "Health record"], code: ["type"], text: ["title"] },
  treatments: { icon: Pill, label: ["খামারে চিকিৎসা", "Treated on the farm"], text: ["title", "diagnosis"] },
  cases: { icon: Stethoscope, label: ["ডাক্তার দেখেছেন", "Seen by a vet"], text: ["provider", "diagnosis"] },
  prescriptions: { icon: Pill, label: ["প্রেসক্রিপশন", "Prescription"], text: ["provider"] },
  serviceRequests: { icon: ClipboardList, label: ["সেবা চাওয়া", "Service requested"], text: ["title", "provider"] },
  aiRequests: { icon: ClipboardList, label: ["প্রজনন সেবা চাওয়া", "Insemination requested"], text: ["provider"] },
  consultations: { icon: Video, label: ["অনলাইন পরামর্শ", "Online consultation"], text: ["provider"] },
  adminLog: { icon: UserCog, label: ["স্টাফের কাজ", "Staff action"], code: ["action"], text: ["actor", "reason"] },
};

const GROUPS = [
  { key: "", label: ["সব", "All"] },
  { key: "herd", label: ["খামার ও পরিচয়", "Farm and identity"] },
  { key: "production", label: ["উৎপাদন", "Production"] },
  { key: "breeding", label: ["প্রজনন", "Breeding"] },
  { key: "health", label: ["স্বাস্থ্য", "Health"] },
  { key: "service", label: ["সেবা", "Services"] },
  { key: "admin", label: ["অ্যাডমিন", "Admin"] },
] as const;

export function AnimalActivity({ animalId, seePrivate, limit, compact = false }: Readonly<{ animalId: string; seePrivate: boolean; limit?: number; compact?: boolean }>) {
  const { pick } = useAdminI18n();
  const [group, setGroup] = useState("");
  const query = new URLSearchParams({ ...(group ? { group } : {}), ...(limit ? { limit: String(limit) } : {}) }).toString();
  return (
    <AdminCard
      flush
      title={compact ? pick("সাম্প্রতিক ঘটনা", "Recent history") : pick("সব ঘটনা", "Full history")}
      subtitle={compact ? undefined : pick("ওজন, দুধ, টিকা, চিকিৎসা, প্রজনন, সেবা ও স্টাফের কাজ, নতুন থেকে পুরোনো।", "Weight, milk, vaccines, treatment, breeding, services and staff actions, newest first.")}
    >
      {compact ? null : (
        <ChipGroup label={pick("ঘটনার ধরন", "Kind of event")} items={GROUPS.filter((g) => seePrivate || g.key !== "admin")} value={group} onChange={setGroup} />
      )}
      <Timeline key={query} path={`animals/${animalId}/activity${query ? `?${query}` : ""}`} sources={SOURCES} compact={compact} />
    </AdminCard>
  );
}

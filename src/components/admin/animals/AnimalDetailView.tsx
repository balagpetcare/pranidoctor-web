"use client";

import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { statusVariant } from "@/components/admin/customers/customer-api";
import { visibleSections, type Section } from "@/components/admin/customers/customer-sections";
import { errorText, CustomerAvatar, Facts, useCustomerFormat } from "@/components/admin/customers/customer-ui";
import { SectionMenu } from "@/components/admin/customers/CustomerDetailView";
import { LoadingRows, RecordTable } from "@/components/admin/customers/CustomerRecords";
import { adminGet } from "@/components/admin/portal/api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { ageText, animalName, labelOf, type AnimalDetail } from "./animal-api";
import { ANIMAL_SECTIONS } from "./animal-sections";
import { AnimalStatusButton } from "./AnimalActions";
import { AnimalActivity } from "./AnimalActivity";
import { AnimalPhotos, PhotoTile } from "./AnimalPhotos";

const linkClass = "text-[#c2410c] underline-offset-4 hover:underline dark:text-[#ff6c2f]";

export function useAnimalDetail(animalId: string) {
  const [detail, setDetail] = useState<AnimalDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    adminGet<AnimalDetail>(`animals/${animalId}`)
      .then((d) => {
        if (!live) return;
        setDetail(d);
        setError(null);
      })
      .catch((e: unknown) => live && setError(errorText(e)));
    return () => {
      live = false;
    };
  }, [animalId, attempt]);
  const reload = useCallback(() => setAttempt((a) => a + 1), []);
  return { detail, error, reload };
}

/** One animal: identity on top, every kind of record behind a menu on the left. The open section is in the address. */
export function AnimalDetailView({ animalId }: Readonly<{ animalId: string }>) {
  const { pick } = useAdminI18n();
  const { detail, error, reload } = useAnimalDetail(animalId);
  const pathname = usePathname();
  const wanted = useSearchParams().get("section");

  if (!detail) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title={pick("প্রাণীর বিস্তারিত", "Animal details")} />
        <AdminCard flush>
          {error ? (
            <div className="space-y-3 p-5">
              <p role="alert" className="text-sm">{error}</p>
              <AdminErrorState message={error} onRetry={reload} />
            </div>
          ) : (
            <LoadingRows />
          )}
        </AdminCard>
      </div>
    );
  }

  const sections = visibleSections(ANIMAL_SECTIONS, detail);
  const section = sections.find((s) => s.id === wanted) ?? sections[0]!;
  // Next.js follows native history calls, so a section change does not reload the animal.
  const open = (id: string) => window.history.pushState(null, "", id === "overview" ? pathname : `${pathname}?section=${id}`);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={animalName(detail, pick)}
        actions={
          <>
            <AdminActionButton href="/admin/animals" variant="secondary">
              <ArrowLeft className="size-4" aria-hidden />
              {pick("তালিকা", "List")}
            </AdminActionButton>
            {detail.can.edit ? (
              <AdminActionButton href={`/admin/animals/${detail.id}/edit`}>
                <Pencil className="size-4" aria-hidden />
                {pick("সম্পাদনা", "Edit")}
              </AdminActionButton>
            ) : null}
          </>
        }
      />
      <IdentityCard animal={detail} />
      <div className="grid items-start gap-6 lg:grid-cols-[16.5rem_minmax(0,1fr)]">
        <SectionMenu sections={sections} detail={detail} active={section.id} label={pick("প্রাণীর তথ্যের মেনু", "Animal record menu")} onOpen={open} />
        <div key={section.id} className="min-w-0 space-y-6">
          <SectionBody section={section} animal={detail} onOpen={open} onChanged={reload} />
        </div>
      </div>
    </div>
  );
}

function IdentityCard({ animal: a }: Readonly<{ animal: AnimalDetail }>) {
  const { pick, n } = useAdminI18n();
  const f = useCustomerFormat();
  const left = a.left;
  return (
    <AdminCard>
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <CustomerAvatar name={animalName(a, pick)} src={a.photos[0]?.url ?? null} large square />
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <AdminBadge variant={statusVariant(a.status)}>{f.code(a.status)}</AdminBadge>
              {a.stage ? <AdminBadge variant={a.stage === "SICK_ISOLATED" ? "danger" : "info"}>{f.code(a.stage)}</AdminBadge> : null}
              {a.status === "ACTIVE" && a.reproduction?.pregnant ? <AdminBadge variant="info">{pick("গর্ভবতী", "Pregnant")}</AdminBadge> : null}
            </div>
            <p className="text-sm text-[var(--pd-admin-app-fg)]">
              {[labelOf(a.species, pick), a.breed ? labelOf(a.breed, pick) : a.breedNote, f.code(a.sex), ageText(a.bornAt, a.bornApprox, pick, n)].filter((x) => x && x !== "—").join(" · ")}
            </p>
            <p className="text-xs text-[var(--pd-admin-muted)]">{a.tag ? `${pick("ট্যাগ", "Tag")} ${a.tag} · ` : ""}{pick("নিবন্ধন", "Registered")} {f.date(a.createdAt)}</p>
          </div>
        </div>
        <div className="min-w-0 text-sm md:text-end">
          <p className="text-xs text-[var(--pd-admin-muted)]">{pick("মালিক", "Owner")}</p>
          <Link href={`/admin/customers/${a.owner.userId}`} className={`font-medium ${linkClass}`}>{a.owner.name ?? pick("নাম দেওয়া হয়নি", "No name given")}</Link>
          <p className="text-[var(--pd-admin-app-fg)]">{a.owner.phone ?? pick("ফোন নেই", "No phone")}</p>
        </div>
      </div>
      {a.deleted ? (
        <Notice>{pick("মালিক এই প্রাণীটি মুছে ফেলেছেন। তথ্য শুধু দেখা যাবে।", "The owner deleted this animal. It can only be viewed.")}</Notice>
      ) : left ? (
        <Notice>
          {[f.code(a.status), f.date(left.date), left.priceTk ? `${pick("দাম", "Price")} ${f.taka(left.priceTk)}` : null, left.buyer ? `${pick("ক্রেতা", "Buyer")} ${left.buyer}` : null, left.note].filter(Boolean).join(" · ")}
        </Notice>
      ) : null}
    </AdminCard>
  );
}

const Notice = ({ children }: Readonly<{ children: ReactNode }>) => <p className="mt-4 rounded-lg bg-[var(--pd-admin-app-bg)] px-4 py-3 text-sm text-[var(--pd-admin-app-fg)]">{children}</p>;

function SectionBody({ section, animal: a, onOpen, onChanged }: Readonly<{ section: Section<AnimalDetail>; animal: AnimalDetail; onOpen: (id: string) => void; onChanged: () => void }>) {
  const { pick } = useAdminI18n();
  switch (section.id) {
    case "overview":
      return <Overview animal={a} onOpen={onOpen} />;
    case "activity":
      return <AnimalActivity animalId={a.id} seePrivate={a.can.seePrivate} />;
    case "photos":
      return <AnimalPhotos animalId={a.id} />;
    case "manage":
      return <Manage animal={a} onChanged={onChanged} />;
    default:
      return (
        <>
          {section.id === "breeding" ? <Breeding animal={a} /> : null}
          {section.id === "feed" ? (
            <AdminCard title={pick("রেশন তদারকি", "Ration oversight")} action={<AdminActionButton variant="secondary" href={`/admin/feed-engine/oversight/animals/${a.id}`}>{pick("তদারকি পেজ খুলুন", "Open oversight page")}</AdminActionButton>}>
              <p className="text-sm text-[var(--pd-admin-muted)]">{pick("চালু রেশনের খাদ্যতালিকা, লক ও খামারির বদল ওই পেজে দেখা ও নিয়ন্ত্রণ করা যায়।", "The running ration's feed list, its lock and the farmer's changes are shown and controlled there.")}</p>
            </AdminCard>
          ) : null}
          {section.datasets?.map((view) => <RecordTable key={view.key} path={`animals/${a.id}/records/${view.key}`} view={view} />)}
        </>
      );
  }
}

function Overview({ animal: a, onOpen }: Readonly<{ animal: AnimalDetail; onOpen: (id: string) => void }>) {
  const { pick, n } = useAdminI18n();
  const f = useCustomerFormat();
  const none = pick("নেই", "None");
  const kg = (v: string) => `${n(Number(v))} ${pick("কেজি", "kg")}`;
  const due = (p: AnimalDetail["care"]["nextVaccine"]) => (p ? { value: f.date(p.on), hint: pick(p.bn, p.en) } : { value: none, hint: pick("অনুমোদিত পরিকল্পনায় বাকি নেই", "Nothing due in an authorised plan") });
  const { care } = a;
  const milks = a.kind === "LARGE" && a.sex !== "MALE";
  const tiles: { id: string; label: string; value: string; hint?: string }[] = [
    { id: "weight", label: pick("শেষ ওজন", "Last weight"), value: a.weight ? kg(a.weight.kg) : pick("মাপা হয়নি", "Not weighed"), hint: a.weight ? `${f.date(a.weight.at)}, ${f.code(a.weight.source)}` : undefined },
    { id: "vaccine", label: pick("পরের টিকা", "Next vaccine"), ...due(care.nextVaccine) },
    { id: "deworm", label: pick("পরের কৃমিনাশক", "Next deworming"), ...due(care.nextDeworm) },
    ...(a.kind === "LARGE" ? [{ id: "feed", label: pick("চালু রেশন", "Running ration"), value: care.ration ? `${f.taka(care.ration.costPerDay)}` : none, hint: care.ration ? `${pick("প্রতিদিন", "per day")}, ${f.code(care.ration.tier)}` : undefined }] : []),
    ...(milks ? [{ id: "milk", label: pick("৩০ দিনের দুধ", "Milk in 30 days"), value: care.milk30Days ? `${n(Number(care.milk30Days))} ${pick("লিটার", "litres")}` : none, hint: care.lastMilkOn ? `${pick("শেষ হিসাব", "Last record")} ${f.date(care.lastMilkOn)}` : undefined }] : []),
    { id: "services", label: pick("ডাক্তার ও সেবা", "Vet and services"), value: n(a.counts.services) },
    ...(a.can.seePrivate ? [{ id: "health", label: pick("চলমান চিকিৎসা", "Treatments running"), value: n(a.counts.treatments) }] : []),
    { id: a.can.seePrivate ? "health" : "activity", label: pick("শেষ দৈনিক অবস্থা", "Last check-in"), value: care.checkin ? f.code(care.checkin.status) : pick("জানানো হয়নি", "None yet"), hint: care.checkin ? [f.date(care.checkin.day), ...care.checkin.signs.map(f.code)].join(", ") : undefined },
  ];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <button key={t.label} type="button" onClick={() => onOpen(t.id)} className="rounded-[var(--pd-admin-radius)] bg-[var(--pd-admin-surface)] p-4 text-start shadow-[var(--pd-admin-card-shadow)] transition-colors hover:bg-[#ff6c2f]/5 focus-visible:outline-2 focus-visible:outline-[#ff6c2f]">
            <span className="block text-xs text-[var(--pd-admin-muted)]">{t.label}</span>
            <span className="mt-1 block text-lg font-semibold tabular-nums text-[var(--pd-admin-app-fg)]">{t.value}</span>
            {t.hint ? <span className="mt-0.5 block text-xs text-[var(--pd-admin-muted)]">{t.hint}</span> : null}
          </button>
        ))}
      </div>
      <AdminCard title={pick("পরিচয়", "Identity")}>
        <Facts
          items={[
            [pick("নাম", "Name"), a.name],
            [pick("ট্যাগ", "Tag"), a.tag],
            [pick("প্রজাতি", "Species"), labelOf(a.species, pick)],
            [pick("জাত", "Breed"), [a.breed ? labelOf(a.breed, pick) : null, a.breedNote].filter(Boolean).join(", ") || null],
            [pick("লিঙ্গ", "Sex"), f.code(a.sex)],
            [pick("জন্ম", "Born"), a.bornAt ? `${f.date(a.bornAt)} (${ageText(a.bornAt, a.bornApprox, pick, n)})` : null],
            [pick("রং", "Colour"), a.color],
            [pick("শ্রেণি", "Stage"), a.stage ? `${f.code(a.stage)}${a.stageSince ? `, ${pick("শুরু", "since")} ${f.date(a.stageSince)}` : ""}` : null],
            [pick("খামার", "Farm"), a.farm ? [a.farm.name, a.farm.shed, a.farm.place].filter(Boolean).join(", ") : pick("খামারে যোগ করা হয়নি", "Not in a farm")],
            [pick("মাপ", "Measurements"), a.weight?.girthCm ? pick(`বুকের ঘের ${n(Number(a.weight.girthCm))} সেমি${a.weight.lengthCm ? `, দৈর্ঘ্য ${n(Number(a.weight.lengthCm))} সেমি` : ""}`, `Chest girth ${a.weight.girthCm} cm${a.weight.lengthCm ? `, length ${a.weight.lengthCm} cm` : ""}`) : null],
            [pick("মালিকের অন্য প্রাণী", "Owner's other animals"), <Link key="more" className={linkClass} href={`/admin/animals?owner=${a.owner.userId}`}>{pick("তালিকা দেখুন", "Show list")}</Link>],
            [pick("প্রাণীর আইডি", "Animal ID"), <code key="id" className="text-xs">{a.id}</code>],
          ]}
        />
        {a.notes ? <p className="mt-5 whitespace-pre-wrap break-words border-t border-[var(--pd-admin-border)] pt-4 text-sm">{a.notes}</p> : null}
      </AdminCard>
      {a.photos.length ? (
        <AdminCard title={pick("এখনকার ছবি", "Current photos")} action={a.counts.photos > a.photos.length ? <AdminActionButton type="button" variant="secondary" onClick={() => onOpen("photos")}>{pick("সব ছবি", "All photos")} ({n(a.counts.photos)})</AdminActionButton> : null}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {a.photos.map((p) => <PhotoTile key={p.id} url={p.url} angle={p.angle} at={p.at} />)}
          </div>
        </AdminCard>
      ) : null}
      {a.family.length ? (
        <AdminCard flush title={pick("মা ও বাচ্চা", "Mother and calves")}>
          <ul className="divide-y divide-[var(--pd-admin-border)]">
            {a.family.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-sm">
                <span>
                  <span className="text-[var(--pd-admin-muted)]">{f.code(r.relation)}: </span>
                  <Link href={`/admin/animals/${r.id}`} className={`font-medium ${linkClass}`}>{r.name ?? pick("নামহীন", "Unnamed")}</Link>
                  <span className="text-[var(--pd-admin-muted)]"> · {f.code(r.sex)} · {ageText(r.bornAt, false, pick, n)}</span>
                </span>
                <AdminBadge variant={statusVariant(r.status)}>{f.code(r.status)}</AdminBadge>
              </li>
            ))}
          </ul>
        </AdminCard>
      ) : null}
      <AnimalActivity animalId={a.id} seePrivate={a.can.seePrivate} limit={8} compact />
    </>
  );
}

function Breeding({ animal: a }: Readonly<{ animal: AnimalDetail }>) {
  const { pick } = useAdminI18n();
  const f = useCustomerFormat();
  const r = a.reproduction;
  const yesNo = (v: boolean | null | undefined) => (v == null ? pick("জানা নেই", "Not known") : v ? pick("হ্যাঁ", "Yes") : pick("না", "No"));
  return (
    <AdminCard title={pick("এখনকার অবস্থা", "Current state")} subtitle={pick("খামারি যা জানিয়েছেন তার ভিত্তিতে। প্রজনন করালেই গর্ভবতী ধরা হয় না।", "From what the farmer recorded. An insemination alone does not count as pregnant.")}>
      <Facts
        items={[
          [pick("গর্ভবতী", "Pregnant"), yesNo(r?.pregnant)],
          [pick("গর্ভধারণের তারিখ", "Conceived on"), r?.conceivedOn ? f.date(r.conceivedOn) : null],
          [pick("দুধ দিচ্ছে", "In milk"), yesNo(r?.lactating)],
        ]}
      />
    </AdminCard>
  );
}

function Manage({ animal: a, onChanged }: Readonly<{ animal: AnimalDetail; onChanged: () => void }>) {
  const { pick } = useAdminI18n();
  const f = useCustomerFormat();
  return (
    <AdminCard title={pick("প্রাণী নিয়ন্ত্রণ", "Manage animal")} subtitle={pick("প্রতিটি কাজের কারণ লিখতে হয় এবং কে কখন করেছেন তা অ্যাডমিন লগে থাকে।", "Every action needs a reason, and the admin log keeps who did it and when.")}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-[var(--pd-admin-muted)]">{pick("এখনকার অবস্থা", "Current status")}</span>
          <AdminBadge variant={statusVariant(a.status)}>{f.code(a.status)}</AdminBadge>
        </div>
        {a.can.edit ? (
          <div className="flex flex-wrap gap-2">
            <AdminActionButton href={`/admin/animals/${a.id}/edit`}><Pencil className="size-4" aria-hidden />{pick("তথ্য সম্পাদনা", "Edit details")}</AdminActionButton>
            <AnimalStatusButton animal={a} onChanged={onChanged} />
          </div>
        ) : (
          <p className="text-sm">{pick("এই প্রাণীতে আপনার করার মতো কোনো কাজ নেই।", "There is nothing you can change on this animal.")}</p>
        )}
      </div>
    </AdminCard>
  );
}

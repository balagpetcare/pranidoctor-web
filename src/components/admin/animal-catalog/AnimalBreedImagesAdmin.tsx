"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { uploadAdminSemenFileWithProgress } from "@/lib/admin-semen/semen-media-upload";
import { cn } from "@/lib/cn";

type Breed = {
  id: string;
  code: string;
  labelBn: string;
  labelEn: string;
  isActive: boolean;
  imageUrl: string | null;
};
type Species = {
  code: string;
  kind: string;
  labelBn: string;
  labelEn: string;
  isActive: boolean;
  breeds: Breed[];
};

const JSON_HEADERS = { "Content-Type": "application/json" };
const btn =
  "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:hover:bg-zinc-900";
const btnDanger =
  "rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/40";
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = /^image\/(jpeg|png|webp)$/;

function BreedRow({ breed, onChanged }: { breed: Breed; onChanged: (b: Breed) => void }) {
  const { lang, pick } = useAdminI18n();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function setImage(fileId: string | null): Promise<Breed> {
    const r = await readAdminJson<{ breed: { id: string; imageUrl: string | null } }>(
      await adminFetch(`/api/admin/animal-catalog/breeds/${breed.id}`, {
        method: "PUT",
        headers: JSON_HEADERS,
        body: JSON.stringify({ fileId }),
      }),
    );
    return { ...breed, imageUrl: r.breed.imageUrl };
  }

  async function onPick(file: File | undefined) {
    if (!file) return;
    setErr(null);
    if (!ACCEPTED.test(file.type)) {
      setErr(pick("শুধু JPG, PNG বা WebP ছবি দিন", "Only JPG, PNG or WebP images are accepted."));
      return;
    }
    if (file.size > MAX_BYTES) {
      setErr(pick("ছবি ৫ MB এর বেশি হতে পারবে না", "The image cannot exceed 5 MB."));
      return;
    }
    setBusy(true);
    setProgress(0);
    try {
      const up = await uploadAdminSemenFileWithProgress({
        file,
        fileName: file.name,
        purpose: "ADMIN_ANIMAL_BREED_IMAGE",
        onProgress: setProgress,
      });
      onChanged(await setImage(up.fileId));
    } catch (e) {
      setErr(e instanceof Error ? e.message : pick("আপলোড ব্যর্থ", "Upload failed."));
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  async function onRemove() {
    setBusy(true);
    setErr(null);
    try {
      onChanged(await setImage(null));
    } catch (e) {
      setErr(e instanceof Error ? e.message : pick("মোছা যায়নি", "Could not remove."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 text-xs text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900">
        {breed.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin secure preview
          <img src={breed.imageUrl} alt={pick(breed.labelBn, breed.labelEn)} className="h-full w-full object-cover" />
        ) : (
          pick("ছবি নেই", "No image")
        )}
      </div>
      <div className="min-w-40 flex-1">
        <p className="flex items-center gap-2 font-medium">
          {pick(breed.labelBn, breed.labelEn)}
          {!breed.isActive ? (
            <AdminBadge variant="neutral">{pick("বন্ধ", "Off")}</AdminBadge>
          ) : null}
        </p>
        <p className="text-xs text-[var(--pd-admin-muted)]">
          {pick(breed.labelEn, breed.labelBn)} · {breed.code}
        </p>
        <AdminToastNotice message={err} kind="error" />
        {progress !== null ? (
          <p className="mt-1 text-xs text-[var(--pd-admin-muted)]">
            {pick(`আপলোড হচ্ছে… ${progress}%`, `Uploading… ${progress}%`)}
          </p>
        ) : null}
      </div>
      <div className="flex gap-2">
        <label className={cn(btn, "cursor-pointer", busy && "pointer-events-none opacity-50")}>
          {breed.imageUrl ? pick("ছবি বদলান", "Replace image") : pick("ছবি আপলোড", "Upload image")}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              void onPick(f);
            }}
          />
        </label>
        {breed.imageUrl ? (
          <button type="button" className={btnDanger} disabled={busy} onClick={() => void onRemove()}>
            {pick("ছবি মুছুন", "Remove image")}
          </button>
        ) : null}
      </div>
    </li>
  );
}

export function AnimalBreedImagesAdmin() {
  const { pick } = useAdminI18n();
  const [species, setSpecies] = useState<Species[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadKey, setLoadKey] = useState(0);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await readAdminJson<{ species: Species[] }>(await adminFetch("/api/admin/animal-catalog"));
      setSpecies(r.species);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("লোড করা যায়নি", "Could not load."));
    }
  }, [pick]);

  useEffect(() => {
    void load();
  }, [load, loadKey]);

  function replaceBreed(b: Breed) {
    setSpecies(
      (cur) => cur && cur.map((s) => ({ ...s, breeds: s.breeds.map((x) => (x.id === b.id ? b : x)) })),
    );
  }

  const header = (
    <AdminPageHeader
      title={pick("প্রাণীর জাতের ছবি", "Animal breed photos")}
      description={pick(
        "গরু, মহিষ, ছাগল, ভেড়া, কুকুর, বিড়ালসহ সব প্রজাতির প্রতিটি জাতের ছবি এখান থেকে দিন। কৃষক ও ব্যবহারকারী জাত বাছাইয়ের সময় — প্রাণী নিবন্ধন, খাবার-রেশন, কোরবানি প্রকল্প, সব জায়গায় — এই একই ছবি দেখবেন।",
        "Set the photo for every breed of every species — cattle, buffalo, goat, sheep, dog, cat. Farmers and users see these same photos wherever they pick a breed: animal registration, feed ration, Qurbani projects.",
      )}
      actions={
        <AdminActionButton variant="secondary" href="/admin/livestock-breeds">
          {pick("জাতের তালিকা", "Breed list")}
        </AdminActionButton>
      }
    />
  );

  if (error) {
    return (
      <div className="space-y-5">
        {header}
        <AdminErrorState message={error} onRetry={() => setLoadKey((k) => k + 1)} />
      </div>
    );
  }

  if (!species) {
    return (
      <div className="space-y-5">
        {header}
        <AdminLoadingState message={pick("লোড হচ্ছে…", "Loading…")} />
      </div>
    );
  }

  const empty = species.every((s) => s.breeds.length === 0);

  return (
    <div className="space-y-5">
      {header}

      <AdminFormSection
        title={pick("ছবি দেওয়ার নিয়ম", "How the photo is used")}
        description={pick(
          "ছবি আড়াআড়ি (৪:৩) হলে ভালো দেখায়। JPG, PNG বা WebP, সর্বোচ্চ ৫ MB।",
          "A landscape (4:3) photo reads best. JPG, PNG or WebP, 5 MB maximum.",
        )}
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          {pick(
            "ছবির জাতটি যেন আলাদা করে চেনা যায় — পাশ থেকে পুরো প্রাণীর ছবি দিন।",
            "The breed must be recognisable on its own — shoot the whole animal from the side.",
          )}
        </p>
      </AdminFormSection>

      {empty ? (
        <AdminEmptyState
          title={pick("কোনো জাত নেই", "No breeds yet")}
          description={pick(
            "আগে জাতের তালিকায় জাত যোগ করুন, তারপর এখানে ছবি দিন।",
            "Add breeds on the breed list first, then set their photos here.",
          )}
          action={
            <AdminActionButton href="/admin/livestock-breeds/new" variant="primary">
              {pick("নতুন জাত", "New breed")}
            </AdminActionButton>
          }
        />
      ) : null}

      {species.map((s) => (
        <AdminFormSection
          key={s.code}
          title={`${pick(s.labelBn, s.labelEn)} (${pick(s.labelEn, s.labelBn)})`}
          description={s.isActive ? undefined : pick("এই প্রজাতি এখন বন্ধ আছে", "This species is currently off.")}
        >
          {s.breeds.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {pick("এই প্রজাতিতে কোনো জাত নেই।", "This species has no breeds.")}
            </p>
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-700">
              {s.breeds.map((b) => (
                <BreedRow key={b.id} breed={b} onChanged={replaceBreed} />
              ))}
            </ul>
          )}
        </AdminFormSection>
      ))}
    </div>
  );
}

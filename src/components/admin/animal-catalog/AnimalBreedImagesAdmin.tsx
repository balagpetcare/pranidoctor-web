"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { uploadAdminSemenFileWithProgress } from "@/lib/admin-semen/semen-media-upload";

type Breed = { id: string; code: string; labelBn: string; labelEn: string; isActive: boolean; imageUrl: string | null };
type Species = { code: string; kind: string; labelBn: string; labelEn: string; isActive: boolean; breeds: Breed[] };

const JSON_HEADERS = { "Content-Type": "application/json" };
const btn =
  "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:hover:bg-zinc-900";
const btnDanger = "rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50";
const MAX_BYTES = 5 * 1024 * 1024;

function BreedRow({ breed, onChanged }: { breed: Breed; onChanged: (b: Breed) => void }) {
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
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setErr("শুধু JPG, PNG বা WebP ছবি দিন");
      return;
    }
    if (file.size > MAX_BYTES) {
      setErr("ছবি ৫ MB এর বেশি হতে পারবে না");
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
      setErr(e instanceof Error ? e.message : "আপলোড ব্যর্থ");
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
      setErr(e instanceof Error ? e.message : "মোছা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 text-xs text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900">
        {breed.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={breed.imageUrl} alt={breed.labelBn} className="h-full w-full object-cover" />
        ) : (
          "ছবি নেই"
        )}
      </div>
      <div className="min-w-40 flex-1">
        <p className="font-medium">
          {breed.labelBn}
          {!breed.isActive ? <span className="ml-2 rounded bg-zinc-200 px-1.5 py-0.5 text-xs text-zinc-700">বন্ধ</span> : null}
        </p>
        <p className="text-xs text-zinc-500">
          {breed.labelEn} · {breed.code}
        </p>
        <AdminToastNotice message={err} kind="error" />
        {progress !== null ? <p className="mt-1 text-xs text-zinc-500">আপলোড হচ্ছে… {progress}%</p> : null}
      </div>
      <div className="flex gap-2">
        <label className={`${btn} cursor-pointer ${busy ? "pointer-events-none opacity-50" : ""}`}>
          {breed.imageUrl ? "ছবি বদলান" : "ছবি আপলোড"}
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
            ছবি মুছুন
          </button>
        ) : null}
      </div>
    </li>
  );
}

export function AnimalBreedImagesAdmin() {
  const [species, setSpecies] = useState<Species[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await readAdminJson<{ species: Species[] }>(await adminFetch("/api/admin/animal-catalog"));
      setSpecies(r.species);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  function replaceBreed(b: Breed) {
    setSpecies((cur) => cur && cur.map((s) => ({ ...s, breeds: s.breeds.map((x) => (x.id === b.id ? b : x)) })));
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!species) return <AdminLoadingState message="লোড হচ্ছে…" />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="প্রাণীর জাতের ছবি"
        description="গরু, মহিষ, ছাগল, ভেড়া, কুকুর, বিড়ালসহ সব প্রজাতির প্রতিটি জাতের ছবি এখান থেকে দিন। কৃষক ও ব্যবহারকারী জাত বাছাইয়ের সময় — প্রাণী নিবন্ধন, খাবার-রেশন, কোরবানি প্রকল্প, সব জায়গায় — এই একই ছবি দেখবেন।"
      />
      <p className="text-xs text-zinc-500">ছবি আড়াআড়ি (৪:৩) হলে ভালো দেখায়। JPG, PNG বা WebP, সর্বোচ্চ ৫ MB। ছবির জাতটি যেন আলাদা করে চেনা যায় — পাশ থেকে পুরো প্রাণীর ছবি দিন।</p>
      {species.map((s) => (
        <AdminFormSection key={s.code} title={`${s.labelBn} (${s.labelEn})`} description={s.isActive ? undefined : "এই প্রজাতি এখন বন্ধ আছে"}>
          {s.breeds.length === 0 ? (
            <p className="text-sm text-zinc-500">এই প্রজাতিতে কোনো জাত নেই।</p>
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

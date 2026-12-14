"use client";

import { useEffect, useState } from "react";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export type CatalogBreed = { id: string; code: string; labelBn: string; labelEn: string | null; isActive: boolean; imageUrl: string | null };
type Catalog = { species: { code: string; breeds: CatalogBreed[] }[] };

/** Cattle breeds of the animal catalogue: the exact breeds the farmer can pick in the app. */
export function useCattleBreeds() {
  const [breeds, setBreeds] = useState<CatalogBreed[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const r = await readAdminJson<Catalog>(await adminFetch("/api/admin/animal-catalog"));
        if (live) setBreeds(r.species.find((s) => s.code === "COW")?.breeds ?? []);
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : "জাতের তালিকা লোড করা যায়নি");
      }
    })();
    return () => {
      live = false;
    };
  }, []);
  return { breeds, error };
}

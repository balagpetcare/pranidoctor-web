"use client";

import { toast } from "sonner";
import { useCallback, useEffect, useState } from "react";

import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Text = { title: string; description: string | null; includes: string[] };
type EditRow = { id: string; kind: string; providerName: string; live: Text; proposed: Text; submittedAt: string | null };
type ImageRow = { id: string; url: string; serviceTitle: string; providerName: string; createdAt: string };
type VideoRow = { id: string; serviceTitle: string; providerName: string; createdAt: string; video: { assetId: string; status: string; error: string | null; progress: number; durationSec: number | null } };
type Page<T> = { rows: T[]; total: number };

const post = (url: string, body: unknown) =>
  adminFetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

function Diff({ label, from, to }: { label: string; from: string; to: string }) {
  if (from === to) return null;
  return (
    <div className="grid gap-1 text-sm sm:grid-cols-2">
      <div className="rounded-md bg-zinc-50 p-2 dark:bg-zinc-900">
        <p className="text-xs text-zinc-500">বর্তমান {label}</p>
        <p className="whitespace-pre-wrap">{from || "—"}</p>
      </div>
      <div className="rounded-md bg-emerald-50 p-2 dark:bg-emerald-950/40">
        <p className="text-xs text-emerald-700 dark:text-emerald-300">প্রস্তাবিত {label}</p>
        <p className="whitespace-pre-wrap">{to || "—"}</p>
      </div>
    </div>
  );
}

export function ServiceMediaApprovals() {
  const [edits, setEdits] = useState<Page<EditRow> | null>(null);
  const [images, setImages] = useState<Page<ImageRow> | null>(null);
  const [videos, setVideos] = useState<Page<VideoRow> | null>(null);
  const [playing, setPlaying] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const setMsg = (m: string | null) => { if (m) toast.error(m); };
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [e, i, v] = await Promise.all([
        readAdminJson<Page<EditRow>>(await adminFetch("/api/admin/service-media/pending-edits?limit=50")),
        readAdminJson<Page<ImageRow>>(await adminFetch("/api/admin/service-media/pending-images?limit=50")),
        readAdminJson<Page<VideoRow>>(await adminFetch("/api/admin/service-media/pending-videos?limit=50")),
      ]);
      setVideos(v);
      setEdits(e);
      setImages(i);
    } catch (err) {
      setError(err instanceof Error ? err.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function decide(kind: "edits" | "images" | "videos", id: string, action: "approve" | "reject") {
    const note = notes[id]?.trim();
    if (action === "reject" && !note) {
      setMsg("প্রত্যাখ্যানের কারণ লিখুন।");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await readAdminJson(await post(`/api/admin/service-media/${kind}/${id}/decision`, { action, ...(note ? { note } : {}) }));
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "কাজটি সম্পন্ন হয়নি");
    } finally {
      setBusy(false);
    }
  }

  async function play(assetId: string) {
    try {
      const r = await readAdminJson<{ url: string }>(await adminFetch(`/api/admin/catalog/video-preview/${assetId}`));
      setPlaying((m) => ({ ...m, [assetId]: r.url }));
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "ভিডিও খোলা যায়নি");
    }
  }

  const actions = (kind: "edits" | "images" | "videos", id: string) => (
    <div className="flex flex-wrap items-center gap-2">
      <input
        className="min-w-[200px] flex-1 rounded-md border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
        placeholder="প্রত্যাখ্যানের কারণ"
        value={notes[id] ?? ""}
        onChange={(e) => setNotes((m) => ({ ...m, [id]: e.target.value }))}
      />
      <button type="button" disabled={busy} className="pd-larkon-btn pd-larkon-btn--success pd-larkon-btn--sm" onClick={() => void decide(kind, id, "approve")}>
        অনুমোদন
      </button>
      <button type="button" disabled={busy} className="pd-larkon-btn pd-larkon-btn--danger pd-larkon-btn--sm" onClick={() => void decide(kind, id, "reject")}>
        প্রত্যাখ্যান
      </button>
    </div>
  );

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="সেবার বিবরণ ও ছবি অনুমোদন"
        description="সেবাদাতারা বিবরণ বা ছবি বদলালে এখানে অনুমোদনের অপেক্ষায় থাকে। অনুমোদনের আগে পুরোনো বিবরণই গ্রাহকরা দেখেন।"
      />
      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {!edits && !error ? <AdminLoadingState message="লোড হচ্ছে…" /> : null}

      {edits ? (
        <AdminFormSection title="বিবরণ পরিবর্তনের অনুরোধ" description={`মোট ${edits.total}`}>
          {edits.rows.length === 0 ? (
            <AdminEmptyState title="কোনো অনুরোধ নেই" description="অপেক্ষমাণ কিছু নেই।" />
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {edits.rows.map((r) => (
                <li key={r.id} className="space-y-2 py-3">
                  <p className="text-sm font-medium">
                    {r.live.title} <span className="text-xs font-normal text-zinc-500">· {r.providerName}</span>
                  </p>
                  <Diff label="শিরোনাম" from={r.live.title} to={r.proposed.title} />
                  <Diff label="বিবরণ" from={r.live.description ?? ""} to={r.proposed.description ?? ""} />
                  <Diff label="যা যা থাকছে" from={r.live.includes.join("\n")} to={r.proposed.includes.join("\n")} />
                  {actions("edits", r.id)}
                </li>
              ))}
            </ul>
          )}
        </AdminFormSection>
      ) : null}

      {images ? (
        <AdminFormSection title="নতুন ছবি" description={`মোট ${images.total}`}>
          {images.rows.length === 0 ? (
            <AdminEmptyState title="কোনো ছবি নেই" description="অপেক্ষমাণ কিছু নেই।" />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {images.rows.map((r) => (
                <li key={r.id} className="space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.url} alt={r.serviceTitle} className="h-48 w-full rounded-md object-cover" />
                  <p className="text-sm font-medium">
                    {r.serviceTitle} <span className="text-xs font-normal text-zinc-500">· {r.providerName}</span>
                  </p>
                  {actions("images", r.id)}
                </li>
              ))}
            </ul>
          )}
        </AdminFormSection>
      ) : null}
      {videos ? (
        <AdminFormSection title="সেবাদাতার নিজস্ব ভিডিও" description={`মোট ${videos.total} — অনুমোদনের আগে গ্রাহকরা এই ভিডিও দেখেন না`}>
          {videos.rows.length === 0 ? (
            <AdminEmptyState title="কোনো ভিডিও নেই" description="অপেক্ষমাণ কিছু নেই।" />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {videos.rows.map((r) => (
                <li key={r.id} className="space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                  {playing[r.video.assetId] ? (
                    <video src={playing[r.video.assetId]} controls className="aspect-video w-full rounded-md bg-black" />
                  ) : (
                    <button type="button" disabled={r.video.status !== "READY"} onClick={() => void play(r.video.assetId)} className="grid aspect-video w-full place-items-center rounded-md bg-zinc-100 text-sm disabled:opacity-60 dark:bg-zinc-900">
                      {r.video.status === "READY" ? "▶ ভিডিও দেখুন" : r.video.status === "FAILED" ? (r.video.error ?? "প্রসেসিং ব্যর্থ") : `প্রসেসিং ${r.video.progress}%`}
                    </button>
                  )}
                  <p className="text-sm font-medium">
                    {r.serviceTitle} <span className="text-xs font-normal text-zinc-500">· {r.providerName}{r.video.durationSec ? ` · ${r.video.durationSec} সেকেন্ড` : ""}</span>
                  </p>
                  {actions("videos", r.id)}
                </li>
              ))}
            </ul>
          )}
        </AdminFormSection>
      ) : null}
    </div>
  );
}

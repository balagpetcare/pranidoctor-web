"use client";

import { useRouter } from "next/navigation";
import { adminToast as toast } from "@/lib/admin/toast";
import { useCallback, useEffect, useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminConfirmDialog } from "@/components/admin-ui/AdminConfirmDialog";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { APPROVAL_LABEL, APPROVAL_VARIANT, KIND_LABEL, MODE_LABEL, SPECIES_LABEL } from "./service-labels";
import { RichTextEditor } from "@/components/admin/rich-text";
import { MAX_DESCRIPTION_PLAIN_CHARS, richHtmlToPlain } from "@/lib/rich-text-plain";
import { adminConfirm, adminPrompt } from "@/components/admin-ui/admin-dialogs";

type Approval = "PENDING" | "APPROVED" | "REJECTED";
type Text = { title: string; description: string | null; includes: string[] };
type Detail = {
  id: string;
  kind: string;
  providerName: string;
  title: string;
  description: string | null;
  includes: string[];
  mode: string;
  priceBdt: number;
  instantPriceBdt?: number | null;
  durationMinutes: number | null;
  species: string[];
  isCatalog: boolean;
  catalogCategory: string | null;
  approval: Approval;
  approvalNote: string | null;
  isActive: boolean;
  adminHidden: boolean;
  pendingEdit: Text | null;
  pendingEditAt: string | null;
  ratingAvg: number;
  ratingCount: number;
  bookingCount: number;
  images: { id: string; url: string; isCover: boolean; approval: Approval; approvalNote: string | null }[];
  video: { id: string; assetId: string; status: string; error: string | null; progress: number; durationSec: number | null; approval: Approval; approvalNote: string | null } | null;
};

const json = (method: string, body?: unknown) => ({
  method,
  headers: { "Content-Type": "application/json" },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});
const input = "w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950";

function Diff({ label, from, to, rich = false }: { label: string; from: string; to: string; rich?: boolean }) {
  if (from === to) return null;
  const show = (v: string) => (rich ? richHtmlToPlain(v) : v);
  return (
    <div className="grid gap-1 text-sm sm:grid-cols-2">
      <div className="rounded-md bg-zinc-50 p-2 dark:bg-zinc-900">
        <p className="text-xs text-zinc-500">বর্তমান {label}</p>
        <p className="whitespace-pre-wrap">{show(from) || "—"}</p>
      </div>
      <div className="rounded-md bg-emerald-50 p-2 dark:bg-emerald-950/40">
        <p className="text-xs text-emerald-700 dark:text-emerald-300">প্রস্তাবিত {label}</p>
        <p className="whitespace-pre-wrap">{show(to) || "—"}</p>
      </div>
    </div>
  );
}

export function ServiceDetailAdmin({ id }: { id: string }) {
  const router = useRouter();
  const [d, setD] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const setMsg = (m: { ok: boolean; text: string } | null) => { if (m) (m.ok ? toast.success : toast.error)(m.text); };
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", description: "", includes: "", price: "", instantPrice: "", duration: "", mode: "" });

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await readAdminJson<Detail>(await adminFetch(`/api/admin/services/${id}`));
      setD(r);
      setForm({
        title: r.title,
        description: r.description ?? "",
        includes: r.includes.join("\n"),
        price: String(r.priceBdt),
        instantPrice: r.instantPriceBdt == null ? "" : String(r.instantPriceBdt),
        duration: r.durationMinutes ? String(r.durationMinutes) : "",
        mode: r.catalogCategory === "SURGERY" && r.mode !== "CLINIC_VISIT" ? "HOME_VISIT" : r.mode,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  async function run(label: string, fn: () => Promise<Response>, after?: () => void) {
    setBusy(true);
    setMsg(null);
    try {
      await readAdminJson(await fn());
      setMsg({ ok: true, text: label });
      if (after) after();
      else await load();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "কাজটি সম্পন্ন হয়নি" });
    } finally {
      setBusy(false);
    }
  }

  const needNote = () => {
    if (!note.trim()) {
      setMsg({ ok: false, text: "প্রত্যাখ্যানের কারণ লিখুন।" });
      return false;
    }
    return true;
  };

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!d) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const save = () =>
    run("সংরক্ষিত হয়েছে", () => {
      const price = Number(form.price);
      const duration = form.duration.trim() === "" ? null : Number(form.duration);
      const body: Record<string, unknown> = {
        description: richHtmlToPlain(form.description) === "" ? null : form.description.trim(),
        includes: form.includes.split("\n").map((s) => s.trim()).filter(Boolean),
        priceBdt: price,
        durationMinutes: duration,
        mode: form.mode,
      };
      if (d.mode === "ONLINE_CONSULTATION") body.instantPriceBdt = form.instantPrice.trim() === "" ? null : Number(form.instantPrice);
      if (!d.isCatalog) body.title = form.title.trim();
      return adminFetch(`/api/admin/services/${id}`, json("PATCH", body));
    });

  const live = !d.adminHidden && d.isActive && d.approval === "APPROVED";
  const setAvailability = async (field: "adminHidden" | "isActive", value: boolean) => {
    const blocking = field === "adminHidden" ? value : !value;
    let moderationNote: string | undefined;
    if (blocking) {
      const reason = await adminPrompt({ title: "সেবা বন্ধের কারণ", message: "শুধু এই সেবা বন্ধ হবে। আগের বুকিং অক্ষত থাকবে।",
        label: "কারণ", required: true, multiline: true });
      if (!reason?.trim()) return;
      if (reason.trim().length > 500) { setMsg({ ok: false, text: "কারণ সর্বোচ্চ ৫০০ অক্ষরে লিখুন।" }); return; }
      moderationNote = reason.trim();
    } else if (!await adminConfirm("এই সেবার অ্যাডমিন নিয়ন্ত্রণ পরিবর্তন করবেন?")) return;
    void run(blocking ? "সেবা বন্ধ করা হয়েছে" : "সেবার অবস্থা বদলেছে", () =>
      adminFetch(`/api/admin/services/${id}`, json("PATCH", { [field]: value, ...(moderationNote ? { moderationNote } : {}) })));
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={d.title}
        description={`${d.providerName} · ${KIND_LABEL[d.kind] ?? d.kind} · বুকিং ${d.bookingCount}টি · ${
          d.ratingCount > 0 ? `★ ${d.ratingAvg.toFixed(1)} (${d.ratingCount})` : "রেটিং নেই"
        }`}
      />
      <div className="flex flex-wrap gap-2">
        <AdminBadge variant={APPROVAL_VARIANT[d.approval]}>{APPROVAL_LABEL[d.approval]}</AdminBadge>
        <AdminBadge variant={live ? "success" : "danger"}>{live ? "গ্রাহকদের কাছে দৃশ্যমান" : "গ্রাহকদের কাছে অদৃশ্য"}</AdminBadge>
        <AdminBadge variant={d.isCatalog ? "info" : "neutral"}>{d.isCatalog ? "ক্যাটালগ সেবা" : "কাস্টম সেবা"}</AdminBadge>
        {d.catalogCategory === "SURGERY" ? <AdminBadge variant="info">অপারেশন · হোম ভিজিট</AdminBadge> : null}
      </div>

      {d.approval !== "APPROVED" || d.pendingEdit ? (
        <AdminFormSection title="অনুমোদনের সিদ্ধান্ত" description="প্রত্যাখ্যান করলে কারণ লিখতে হবে; সেবাদাতা তা দেখতে পাবেন।">
          <div className="space-y-3">
            {d.approval !== "APPROVED" ? (
              <div className="text-sm">
                <p>এই সেবাটি {d.approval === "PENDING" ? "অনুমোদনের অপেক্ষায়" : "প্রত্যাখ্যাত"}।</p>
                {d.approvalNote ? <p className="text-xs text-red-700">কারণ: {d.approvalNote}</p> : null}
              </div>
            ) : null}
            {d.pendingEdit ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">বিবরণ পরিবর্তনের অনুরোধ</p>
                <Diff label="শিরোনাম" from={d.title} to={d.pendingEdit.title} />
                <Diff label="বিবরণ" rich from={d.description ?? ""} to={d.pendingEdit.description ?? ""} />
                <Diff label="যা যা থাকছে" from={d.includes.join("\n")} to={d.pendingEdit.includes.join("\n")} />
              </div>
            ) : null}
            <input className={input} placeholder="প্রত্যাখ্যানের কারণ" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              {d.approval !== "APPROVED" ? (
                <>
                  <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--success pd-larkon-btn--sm`} onClick={() => void run("সেবা অনুমোদিত", () => adminFetch(`/api/admin/provider-offerings/${id}/decision`, json("POST", { action: "approve" })))}>
                    সেবা অনুমোদন
                  </button>
                  <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--danger pd-larkon-btn--sm`} onClick={() => needNote() && void run("সেবা প্রত্যাখ্যাত", () => adminFetch(`/api/admin/provider-offerings/${id}/decision`, json("POST", { action: "reject", note: note.trim() })))}>
                    সেবা প্রত্যাখ্যান
                  </button>
                </>
              ) : null}
              {d.pendingEdit ? (
                <>
                  <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--success pd-larkon-btn--sm`} onClick={() => void run("পরিবর্তন অনুমোদিত", () => adminFetch(`/api/admin/service-media/edits/${id}/decision`, json("POST", { action: "approve" })))}>
                    পরিবর্তন অনুমোদন
                  </button>
                  <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--danger pd-larkon-btn--sm`} onClick={() => needNote() && void run("পরিবর্তন প্রত্যাখ্যাত", () => adminFetch(`/api/admin/service-media/edits/${id}/decision`, json("POST", { action: "reject", note: note.trim() })))}>
                    পরিবর্তন প্রত্যাখ্যান
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </AdminFormSection>
      ) : null}

      <AdminFormSection title="ভিডিও" description="সেবাদাতার নিজস্ব ভিডিও অনুমোদনের আগে গ্রাহকরা দেখেন না। না থাকলে ক্যাটালগের ডিফল্ট ভিডিও দেখানো হয়।">
        {!d.video ? (
          <p className="text-sm text-zinc-500">সেবাদাতা কোনো নিজস্ব ভিডিও যোগ করেননি।</p>
        ) : (
          <div className="space-y-2">
            <p className="text-sm">
              অবস্থা: {d.video.status === "READY" ? "প্রস্তুত" : d.video.status === "FAILED" ? (d.video.error ?? "ব্যর্থ") : `প্রসেসিং ${d.video.progress}%`}
              {d.video.durationSec ? ` · ${d.video.durationSec} সেকেন্ড` : ""} · অনুমোদন: {d.video.approval === "APPROVED" ? "অনুমোদিত" : d.video.approval === "REJECTED" ? "প্রত্যাখ্যাত" : "অপেক্ষমাণ"}
            </p>
            {d.video.status === "READY" ? (
              <button type="button" className={`pd-larkon-btn pd-larkon-btn--outline pd-larkon-btn--sm`} onClick={() => void (async () => {
                const r = await readAdminJson<{ url: string }>(await adminFetch(`/api/admin/catalog/video-preview/${d.video!.assetId}`));
                setPreviewUrl(r.url);
              })().catch(() => undefined)}>▶ ভিডিও দেখুন</button>
            ) : null}
            {previewUrl ? <video src={previewUrl} controls className="aspect-video w-full max-w-xl rounded-md bg-black" /> : null}
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--success pd-larkon-btn--sm`} onClick={() => void run("ভিডিও অনুমোদিত", () => adminFetch(`/api/admin/service-media/videos/${d.video!.id}/decision`, json("POST", { action: "approve" })))}>অনুমোদন</button>
              <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--warning pd-larkon-btn--sm`} onClick={() => needNote() && void run("ভিডিও প্রত্যাখ্যাত", () => adminFetch(`/api/admin/service-media/videos/${d.video!.id}/decision`, json("POST", { action: "reject", note: note.trim() })))}>প্রত্যাখ্যান</button>
              <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--danger pd-larkon-btn--sm`} onClick={async () => { if (await adminConfirm("ভিডিওটি স্থায়ীভাবে মুছে ফেলবেন?")) void run("ভিডিও মুছে ফেলা হয়েছে", () => adminFetch(`/api/admin/service-media/videos/${d.video!.id}`, json("DELETE"))); }}>মুছুন</button>
            </div>
          </div>
        )}
      </AdminFormSection>

      <AdminFormSection title="ছবি" description="নতুন ছবি অনুমোদনের আগে গ্রাহকরা দেখেন না।">
        {d.images.length === 0 ? (
          <p className="text-sm text-zinc-500">কোনো ছবি যোগ করা হয়নি।</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {d.images.map((im) => (
              <li key={im.id} className="space-y-2 rounded-lg border border-zinc-200 p-2 dark:border-zinc-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.url} alt="" className="h-40 w-full rounded-md object-cover" />
                <div className="flex flex-wrap gap-1.5">
                  <AdminBadge variant={APPROVAL_VARIANT[im.approval]}>{APPROVAL_LABEL[im.approval]}</AdminBadge>
                  {im.isCover ? <AdminBadge variant="info">কভার</AdminBadge> : null}
                </div>
                {im.approvalNote ? <p className="text-xs text-red-700">কারণ: {im.approvalNote}</p> : null}
                <div className="flex flex-wrap gap-1.5">
                  {im.approval !== "APPROVED" ? (
                    <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--success pd-larkon-btn--sm`} onClick={() => void run("ছবি অনুমোদিত", () => adminFetch(`/api/admin/service-media/images/${im.id}/decision`, json("POST", { action: "approve" })))}>
                      অনুমোদন
                    </button>
                  ) : null}
                  {im.approval !== "REJECTED" ? (
                    <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--warning pd-larkon-btn--sm`} onClick={() => needNote() && void run("ছবি প্রত্যাখ্যাত", () => adminFetch(`/api/admin/service-media/images/${im.id}/decision`, json("POST", { action: "reject", note: note.trim() })))}>
                      প্রত্যাখ্যান
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={busy}
                    className={`pd-larkon-btn pd-larkon-btn--danger pd-larkon-btn--sm`}
                    onClick={async () => {
                      if (await adminConfirm("ছবিটি স্থায়ীভাবে মুছে ফেলবেন?")) void run("ছবি মুছে ফেলা হয়েছে", () => adminFetch(`/api/admin/service-media/images/${im.id}`, json("DELETE")));
                    }}
                  >
                    মুছুন
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminFormSection>

      <AdminFormSection title="সেবার তথ্য সম্পাদনা" description="অ্যাডমিনের সম্পাদনা সঙ্গে সঙ্গে কার্যকর হয় এবং অপেক্ষমাণ পরিবর্তনের খসড়া মুছে দেয়।">
        <div className="space-y-3">
          <label className="block text-sm">
            শিরোনাম {d.isCatalog ? <span className="text-xs text-zinc-500">(ক্যাটালগ সেবার নাম ক্যাটালগ থেকে বদলাতে হয়)</span> : null}
            <input className={input} value={form.title} disabled={d.isCatalog} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="block text-sm">
            বিবরণ
            <RichTextEditor label="বিবরণ" labelHint={` (সর্বোচ্চ ${MAX_DESCRIPTION_PLAIN_CHARS.toLocaleString("bn-BD")} অক্ষর)`} value={form.description} onChange={(html) => setForm((f) => ({ ...f, description: html }))} minHeightClass="min-h-[8rem]" />
          </label>
          <label className="block text-sm">
            এই সেবায় যা যা থাকছে (প্রতি লাইনে একটি, সর্বোচ্চ ১০টি)
            <textarea className={input} rows={5} value={form.includes} onChange={(e) => setForm({ ...form, includes: e.target.value })} />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm">
              {d.mode === "ONLINE_CONSULTATION" ? "শিডিউল ফি (টাকা)" : "ফি (টাকা)"}
              <input className={input} inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </label>
            {d.mode === "ONLINE_CONSULTATION" ? (
              <label className="block text-sm">
                এখনই কল ফি (টাকা)
                <input className={input} inputMode="decimal" placeholder="খালি রাখলে শিডিউল ফি" value={form.instantPrice} onChange={(e) => setForm({ ...form, instantPrice: e.target.value })} />
              </label>
            ) : null}
            <label className="block text-sm">
              সময় (মিনিট)
              <input className={input} inputMode="numeric" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
            </label>
            <label className="block text-sm">
              সেবার ধরন
              <select className={input} value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                {Object.entries(MODE_LABEL).filter(([k]) => d.catalogCategory === "SURGERY" ? k === "HOME_VISIT" || k === "CLINIC_VISIT" : k !== "EMERGENCY" || k === form.mode).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="text-xs text-zinc-500">প্রাণী: {d.species.map((s) => SPECIES_LABEL[s] ?? s).join(", ") || "—"}</p>
          <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--success pd-larkon-btn--sm`} onClick={() => void save()}>
            সংরক্ষণ
          </button>
        </div>
      </AdminFormSection>

      <AdminFormSection title="দৃশ্যমানতা ও মুছে ফেলা" description="বন্ধ বা লুকানো সেবা গ্রাহক অ্যাপে দেখা যায় না, আগের বুকিং অক্ষত থাকে।">
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--sm ${d.adminHidden ? "pd-larkon-btn--success" : "pd-larkon-btn--warning"}`} onClick={() => void setAvailability("adminHidden", !d.adminHidden)}>
            {d.adminHidden ? "অ্যাডমিন ব্লক সরান" : "অ্যাডমিন হিসেবে ব্লক করুন"}
          </button>
          <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--sm ${d.isActive ? "pd-larkon-btn--warning" : "pd-larkon-btn--success"}`} onClick={() => void setAvailability("isActive", !d.isActive)}>
            {d.isActive ? "সেবা বন্ধ করুন" : "সেবা চালু করুন"}
          </button>
          <button type="button" disabled={busy} className={`pd-larkon-btn pd-larkon-btn--danger pd-larkon-btn--sm`} onClick={() => setConfirmDelete(true)}>
            সেবা মুছুন
          </button>
        </div>
      </AdminFormSection>

      {confirmDelete ? (
        <AdminConfirmDialog
          title="সেবা মুছে ফেলবেন?"
          danger
          busy={busy}
          confirmLabel="হ্যাঁ, মুছুন"
          message={
            d.bookingCount > 0
              ? `এই সেবায় ${d.bookingCount}টি বুকিং আছে। বুকিংয়ের ইতিহাস ঠিক রাখতে সেবাটি মুছে না ফেলে আর্কাইভ (লুকানো ও বন্ধ) করা হবে।`
              : "সেবা, এর ছবি ও রিভিউ স্থায়ীভাবে মুছে যাবে। এটি ফেরানো যাবে না।"
          }
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            setConfirmDelete(false);
            void run("সেবা সরানো হয়েছে", () => adminFetch(`/api/admin/services/${id}`, json("DELETE")), () => router.push("/admin/services"));
          }}
        />
      ) : null}
    </div>
  );
}

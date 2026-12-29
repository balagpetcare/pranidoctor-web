"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminConfirm, adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { haatApi, type HaatAction, type HaatListingDetail } from "@/lib/admin/haat-api";

import { HaatStatusBadge, useHaatAction, useHaatLoad, useHaatText } from "./haat-shared";

const ACTION: Record<HaatAction, [string, string, "success" | "danger" | "warning" | "secondary"]> = {
  APPROVE: ["অনুমোদন করুন", "Approve", "success"],
  REJECT: ["কারণসহ ফেরত দিন", "Return with a reason", "danger"],
  SUSPEND: ["স্থগিত করুন", "Suspend", "warning"],
  CLOSE: ["বন্ধ করুন", "Close", "secondary"],
};
const HISTORY: Record<string, [string, string]> = {
  HAAT_APPROVE: ["অনুমোদন", "Approved"],
  HAAT_REJECT: ["ফেরত", "Returned"],
  HAAT_SUSPEND: ["স্থগিত", "Suspended"],
  HAAT_CLOSE: ["বন্ধ", "Closed"],
};
const KIND: Record<string, [string, string]> = { STRAW: ["খড়", "Straw"], GREEN_GRASS: ["কাঁচা ঘাস", "Green grass"], MAIZE: ["ভুট্টা", "Maize"], SILAGE: ["সাইলেজ", "Silage"] };
const UNIT: Record<string, [string, string]> = { KG: ["কেজি", "kg"], MAUND: ["মণ", "maund"], BUNDLE: ["আঁটি", "bundle"], TRUCK: ["ট্রাক", "truck"], TROLLEY: ["ট্রলি", "trolley"], PIECE: ["পিস", "piece"] };

function Row({ k, v }: Readonly<{ k: string; v: ReactNode }>) {
  if (v === null || v === undefined || v === "") return null;
  return (
    <div className="grid gap-1 text-sm sm:grid-cols-[12rem_1fr]">
      <span className="text-[var(--pd-admin-muted)]">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}

export function HaatListingReview({ id }: Readonly<{ id: string }>) {
  const { pick, n, money, label, area, date } = useHaatText();
  const { data, error, reload } = useHaatLoad(useCallback(() => haatApi.listing(id), [id]));
  const { busy, run } = useHaatAction();
  const [asking, setAsking] = useState<HaatAction | null>(null);
  const [reason, setReason] = useState("");
  const [zoom, setZoom] = useState<string | null>(null);

  if (!data) return error ? <AdminErrorState message={error} onRetry={() => void reload()} /> : <AdminLoadingState />;

  const decide = async (action: HaatAction, why?: string) => {
    if (await run(() => haatApi.moderate(id, action, why), pick("সিদ্ধান্ত রাখা হয়েছে", "Decision saved"))) {
      setAsking(null);
      setReason("");
    }
    // Also after a refusal: another admin may have decided first.
    await reload();
  };
  const press = async (action: HaatAction) => {
    if (action === "REJECT" || action === "SUSPEND") return setAsking(action);
    const [bn, en] = ACTION[action];
    if (await adminConfirm(`${data.title}: ${pick(bn, en)}?`)) await decide(action);
  };
  const toggleSeller = async () => {
    if (data.sellerBanned) {
      if (!(await adminConfirm(pick("এই বিক্রেতার হাট আবার চালু করবেন?", "Let this seller sell again?")))) return;
      await run(() => haatApi.setSellerBan(data.sellerId, false), pick("বিক্রেতার হাট চালু হয়েছে", "Seller can sell again"));
    } else {
      const why = await adminPrompt(pick("বিক্রেতার সব চালু বিজ্ঞাপন স্থগিত হবে। কারণ লিখুন, বিক্রেতা দেখবেন।", "All live ads of this seller will be suspended. Write a reason; the seller will see it."));
      if (!why?.trim()) return;
      await run(() => haatApi.setSellerBan(data.sellerId, true, why.trim()), pick("বিক্রেতার হাট বন্ধ হয়েছে", "Seller stopped"));
    }
    await reload();
  };
  const src = (assetId: string) => `/api/admin/uploads/${encodeURIComponent(assetId)}`;
  const word = (map: Record<string, [string, string]>, code: string | null) => (code ? (map[code] ? pick(...map[code]) : code) : "");

  return (
    <div className="space-y-6">
      <Link href="/admin/haat/listings" className="inline-flex items-center gap-1 text-sm text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]">
        <ArrowLeft className="size-4" aria-hidden />
        {pick("সব বিজ্ঞাপন", "All ads")}
      </Link>
      <AdminPageHeader title={data.title} description={`${label(data.category)}${data.area ? ` • ${area(data.area)}` : ""}`} actions={<HaatStatusBadge status={data.status} />} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <AdminCard title={pick("ছবি", "Photos")}>
            {data.photos.length === 0 ? (
              <p className="text-sm text-[var(--pd-admin-muted)]">{pick("কোনো ছবি দেওয়া হয়নি।", "No photos were added.")}</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {data.photos.map((p, i) => (
                  <button key={p.assetId} type="button" onClick={() => setZoom(p.assetId)} className="overflow-hidden rounded-lg border border-[var(--pd-admin-border)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src(p.assetId)} alt={`${pick("ছবি", "Photo")} ${n(i + 1)}`} className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </AdminCard>
          <AdminCard title={pick("বিজ্ঞাপনের তথ্য", "Ad details")}>
            <div className="space-y-3">
              <Row k={pick("দাম", "Price")} v={data.priceBdt === null ? "" : `${money(data.priceBdt)}${data.negotiable ? ` (${pick("দরদাম চলবে", "negotiable")})` : ""}`} />
              <Facts data={data} word={word} />
              <Row k={pick("বিবরণ", "Description")} v={data.description ? <span className="whitespace-pre-wrap font-normal">{data.description}</span> : ""} />
              <Row k={pick("মেয়াদ", "Ends")} v={data.expiresAt ? date(data.expiresAt) : ""} />
            </div>
          </AdminCard>
        </div>

        <div className="space-y-6">
          <AdminCard title={pick("সিদ্ধান্ত", "Decision")}>
            <div className="space-y-3">
              {data.rejectReason ? <p className="text-sm">{pick("শেষ কারণ", "Last reason")}: {data.rejectReason}</p> : null}
              {data.actions.length === 0 ? (
                <p className="text-sm text-[var(--pd-admin-muted)]">{pick("এই অবস্থায় কোনো সিদ্ধান্ত বাকি নেই।", "Nothing to decide in this state.")}</p>
              ) : (
                <div className="grid gap-2">
                  {data.actions.map((a) => (
                    <AdminActionButton key={a} variant={ACTION[a][2]} disabled={busy} onClick={() => void press(a)}>
                      {pick(ACTION[a][0], ACTION[a][1])}
                    </AdminActionButton>
                  ))}
                </div>
              )}
            </div>
          </AdminCard>
          <AdminCard title={pick("বিক্রেতা", "Seller")}>
            <div className="space-y-3 text-sm">
              <p className="font-semibold">{data.sellerName ?? pick("নাম নেই", "No name")}</p>
              {data.sellerBanned ? <AdminBadge variant="danger">{pick("হাটে বিক্রি বন্ধ", "Stopped from selling")}</AdminBadge> : null}
              <p>{pick("অনুরোধ", "Requests")}: {n(data.requestCount)} • {pick("রিপোর্ট", "Reports")}: {n(data.reportCount)}</p>
              <AdminActionButton variant="secondary" disabled={busy} onClick={() => void toggleSeller()}>
                {data.sellerBanned ? pick("বিক্রি আবার চালু করুন", "Let them sell again") : pick("হাটে বিক্রি বন্ধ করুন", "Stop from selling")}
              </AdminActionButton>
            </div>
          </AdminCard>
          <AdminCard title={pick("কাজের ইতিহাস", "History")}>
            {data.history.length === 0 ? (
              <p className="text-sm text-[var(--pd-admin-muted)]">{pick("এখনো কোনো সিদ্ধান্ত হয়নি।", "No decision yet.")}</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {data.history.map((h) => (
                  <li key={h.id}>
                    <span className="font-semibold">{word(HISTORY, h.action)}</span>
                    <span className="text-[var(--pd-admin-muted)]"> • {date(h.createdAt, true)}</span>
                    {h.reason ? <p>{h.reason}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </AdminCard>
        </div>
      </div>

      {asking ? (
        <AdminModal
          title={pick(ACTION[asking][0], ACTION[asking][1])}
          closeLabel={pick("বন্ধ", "Close")}
          onClose={() => setAsking(null)}
          footer={
            <>
              <AdminActionButton variant="secondary" onClick={() => setAsking(null)}>{pick("বাতিল", "Cancel")}</AdminActionButton>
              <AdminActionButton variant="danger" disabled={busy || !reason.trim()} onClick={() => void decide(asking, reason.trim())}>{pick("নিশ্চিত করুন", "Confirm")}</AdminActionButton>
            </>
          }
        >
          <label className={adminLabelClass()}>
            {pick("কারণ", "Reason")}
            <textarea className={adminInputClass("mt-1")} rows={4} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={pick("যেমন: ছবি অস্পষ্ট। ছবি বদলে আবার পাঠান।", "e.g. The photo is unclear. Change it and send again.")} />
            <span className={adminHintClass}>{pick("বিক্রেতা এই লেখাটি অ্যাপে দেখবেন।", "The seller will read this in the app.")}</span>
          </label>
        </AdminModal>
      ) : null}
      {zoom ? (
        <AdminModal title={pick("ছবি", "Photo")} size="xl" closeLabel={pick("বন্ধ", "Close")} onClose={() => setZoom(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src(zoom)} alt={data.title} className="mx-auto max-h-[70vh] w-auto" />
        </AdminModal>
      ) : null}
    </div>
  );
}

function Facts({ data, word }: Readonly<{ data: HaatListingDetail; word: (map: Record<string, [string, string]>, code: string | null) => string }>) {
  const { pick, n, label, date } = useHaatText();
  const months = data.ageDays === null ? null : Math.floor(data.ageDays / 30.4);
  const age =
    data.ageDays === null || months === null
      ? ""
      : months < 1
        ? pick(`${n(data.ageDays)} দিন`, `${n(data.ageDays)} days`)
        : pick(`${months >= 12 ? `${n(Math.floor(months / 12))} বছর ` : ""}${months % 12 ? `${n(months % 12)} মাস` : ""}`, `${months >= 12 ? `${n(Math.floor(months / 12))} yr ` : ""}${months % 12 ? `${n(months % 12)} mo` : ""}`).trim();
  const until = (iso: string | null) => (iso ? date(iso) : "");
  return (
    <>
      <Row k={pick("প্রাণী", "Animal")} v={[data.animalName, label(data.breed), label(data.species)].filter(Boolean).join(" • ")} />
      <Row k={pick("লিঙ্গ", "Sex")} v={data.sex === "MALE" ? pick("পুরুষ", "Male") : data.sex === "FEMALE" ? pick("স্ত্রী", "Female") : ""} />
      <Row k={pick("সংখ্যা", "Count")} v={data.count === null ? "" : n(data.count)} />
      <Row k={pick("বয়স", "Age")} v={age} />
      <Row k={pick("ওজন", "Weight")} v={data.weightKg === null ? "" : `${n(Math.round(data.weightKg))} ${pick("কেজি", "kg")}${data.weightMeasuredAt ? ` (${pick("মাপা", "weighed")} ${date(data.weightMeasuredAt)})` : ""}`} />
      <Row k={pick("গড় ওজন", "Average weight")} v={data.avgWeightKg === null ? "" : `${n(data.avgWeightKg)} ${pick("কেজি", "kg")}`} />
      {data.category.type === "ANIMAL" ? (
        <Row
          k={pick("সম্প্রতি ওষুধ", "Recent medicine")}
          v={data.medicineGivenRecently ? `${pick("হ্যাঁ। মাংস", "Yes. Meat")}: ${until(data.withdrawalMeatUntil)}${data.withdrawalMilkUntil ? `, ${pick("দুধ", "milk")}: ${until(data.withdrawalMilkUntil)}` : ""}` : pick("না", "No")}
        />
      ) : null}
      <Row k={pick("পণ্য", "Product")} v={data.produceKind ? `${word(KIND, data.produceKind)} (${data.produceForm === "STANDING" ? pick("ক্ষেতসহ", "standing") : pick("কাটা", "harvested")})` : ""} />
      <Row k={pick("জমি", "Land")} v={data.landDecimal === null ? "" : `${n(data.landDecimal)} ${pick("শতক", "decimal")}`} />
      <Row k={pick("পরিমাণ", "Quantity")} v={data.quantity === null ? "" : `${n(data.quantity)} ${word(UNIT, data.unit)}`} />
      <Row k={pick("কাটার তারিখ", "Harvest date")} v={until(data.harvestDate)} />
      <Row k={pick("কে কাটবে", "Who harvests")} v={data.harvestBy === "BUYER" ? pick("ক্রেতা", "Buyer") : data.harvestBy === "SELLER" ? pick("বিক্রেতা", "Seller") : data.harvestBy} />
      <Row k={pick("পরিবহন", "Transport")} v={data.transport} />
    </>
  );
}

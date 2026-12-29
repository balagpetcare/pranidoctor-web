"use client";

import { useState, type FormEvent } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { technicianDate, useAdminList } from "@/components/admin/ai-technicians/technician-ui";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { Field } from "../partner-packages/Field";
import { numberOrNull } from "../partner-packages/shared";

import { MODE_NAMES, PAYOUTS_URL, useAct, type RuleRow } from "./shared";

const select = adminInputClass();

export function RulesTab() {
  const { lang, pick, n } = useAdminI18n();
  const list = useAdminList<{ rules: RuleRow[] }>(`${PAYOUTS_URL}/commission-rules`);
  const { busy, act } = useAct();
  const [opened] = useState(() => Date.now());
  const tomorrow = new Date(opened + 86_400_000 + 6 * 3_600_000).toISOString().slice(0, 10);
  const [f, setF] = useState({ kind: "", providerId: "", mode: "", species: "", type: "PCT", value: "20", processing: "5", minFee: "", from: tomorrow, note: "" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = numberOrNull(f.value);
    const done = await act(`${PAYOUTS_URL}/commission-rules`, "POST", {
      providerKind: f.kind || null,
      providerId: f.providerId.trim() || null,
      offeringId: null,
      deliveryMode: f.mode || null,
      speciesGroup: f.species || null,
      platformPct: f.type === "PCT" ? value : null,
      platformFlatBdt: f.type === "FLAT" ? value : null,
      processingPct: Number(f.processing),
      minFeeBdt: numberOrNull(f.minFee),
      validFrom: new Date(`${f.from}T00:00:00+06:00`).toISOString(),
      note: f.note.trim() || null,
    }, pick("নিয়ম যোগ হয়েছে।", "Rule added."));
    if (done) await list.reload();
  }

  const scope = (r: RuleRow) => {
    const parts = [
      r.providerId ? pick(`নির্দিষ্ট পার্টনার ${r.providerId}`, `Partner ${r.providerId}`) : null,
      r.providerKind ? (r.providerKind === "DOCTOR" ? pick("ডাক্তার", "Doctors") : pick("এআই টেকনিশিয়ান", "AI technicians")) : null,
      r.deliveryMode ? pick(...(MODE_NAMES[r.deliveryMode] ?? [r.deliveryMode, r.deliveryMode])) : null,
      r.speciesGroup ? (r.speciesGroup === "pet" ? pick("পোষা প্রাণী", "Pets") : pick("খামারের প্রাণী", "Livestock")) : null,
    ].filter(Boolean);
    return parts.length ? parts.join(" · ") : pick("সবার জন্য", "Everyone");
  };

  return (
    <div className="space-y-5">
      <AdminCard>
        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <div>
            <h2 className="text-base font-semibold">{pick("নতুন কমিশনের নিয়ম", "New commission rule")}</h2>
            <p className="mt-1 text-xs text-[var(--pd-admin-muted)]">
              {pick("নির্দিষ্ট পার্টনারের নিয়ম আগে ধরা হয়, তারপর মোড ও প্রাণী, তারপর পার্টনারের ধরন। কিছু না মিললে সেবা নীতির হার চলে। নতুন হার শুধু সামনের তারিখ থেকে চালু হয়, পুরোনো পেমেন্ট বদলায় না।", "A rule for one partner wins, then mode and species, then partner type. With no match the service policy applies. New rates start on a future date and never change past payments.")}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <label><span className={adminLabelClass("mb-1.5")}>{pick("পার্টনারের ধরন", "Partner type")}</span>
              <select className={select} value={f.kind} onChange={set("kind")}><option value="">{pick("সব", "All")}</option><option value="DOCTOR">{pick("ডাক্তার", "Doctors")}</option><option value="AI_TECHNICIAN">{pick("এআই টেকনিশিয়ান", "AI technicians")}</option></select></label>
            <label><span className={adminLabelClass("mb-1.5")}>{pick("সেবার মোড", "Service mode")}</span>
              <select className={select} value={f.mode} onChange={set("mode")}><option value="">{pick("সব", "All")}</option>{Object.entries(MODE_NAMES).map(([k, w]) => <option key={k} value={k}>{pick(...w)}</option>)}</select></label>
            <label><span className={adminLabelClass("mb-1.5")}>{pick("প্রাণী", "Animals")}</span>
              <select className={select} value={f.species} onChange={set("species")}><option value="">{pick("সব", "All")}</option><option value="pet">{pick("পোষা প্রাণী", "Pets")}</option><option value="livestock">{pick("খামারের প্রাণী", "Livestock")}</option></select></label>
            <Field label={pick("নির্দিষ্ট পার্টনারের আইডি", "One partner's id")} value={f.providerId} onChange={set("providerId")} maxLength={40} hint={pick("ফাঁকা রাখলে সবার জন্য", "Leave blank for everyone")} />
            <label><span className={adminLabelClass("mb-1.5")}>{pick("কমিশনের ধরন", "Commission type")}</span>
              <select className={select} value={f.type} onChange={set("type")}><option value="PCT">{pick("শতাংশ", "Percent")}</option><option value="FLAT">{pick("নির্দিষ্ট টাকা", "Fixed taka")}</option></select></label>
            <Field label={f.type === "PCT" ? pick("কমিশন (%)", "Commission (%)") : pick("কমিশন (৳)", "Commission (৳)")} type="number" min={0} step="0.01" value={f.value} onChange={set("value")} required />
            <Field label={pick("প্রসেসিং ফি (%)", "Processing fee (%)")} type="number" min={0} max={10} step="0.01" value={f.processing} onChange={set("processing")} required />
            <Field label={pick("সর্বনিম্ন ফি (৳)", "Minimum fee (৳)")} type="number" min={0} step="0.01" value={f.minFee} onChange={set("minFee")} hint={pick("ফাঁকা রাখলে নেই", "Blank means none")} />
            <Field label={pick("চালু হবে", "Starts on")} type="date" min={tomorrow} value={f.from} onChange={set("from")} required />
            <Field label={pick("নোট", "Note")} value={f.note} onChange={set("note")} maxLength={200} className="sm:col-span-2" />
          </div>
          <AdminActionButton type="submit" disabled={busy}>{pick("নিয়ম যোগ করুন", "Add rule")}</AdminActionButton>
        </form>
      </AdminCard>

      <AdminCard flush>
        {list.error ? (
          <div className="p-6"><AdminErrorState message={adminErrorText(list.error, lang, pick("তালিকা লোড করা যায়নি।", "Could not load the list."))} onRetry={() => void list.reload()} /></div>
        ) : !list.data ? (
          <AdminLoadingState message={pick("তালিকা লোড হচ্ছে…", "Loading…")} />
        ) : list.data.rules.length === 0 ? (
          <AdminEmptyState className="shadow-none" title={pick("কোনো বিশেষ নিয়ম নেই, সেবা নীতির হার চলছে", "No special rules, the service policy rates apply")} />
        ) : (
          <AdminTable
            className="rounded-none shadow-none"
            caption={pick("কমিশনের নিয়ম", "Commission rules")}
            headers={[pick("কার জন্য", "For"), pick("কমিশন", "Commission"), pick("প্রসেসিং", "Processing"), pick("সময়", "Period"), pick("অবস্থা", "Status"), ""]}
            rows={list.data.rules.map((r) => {
              const now = opened;
              const live = Date.parse(r.validFrom) <= now && (!r.validTo || Date.parse(r.validTo) > now);
              const upcoming = Date.parse(r.validFrom) > now;
              return [
                <span key="s" className="block min-w-[10rem]">{scope(r)}{r.note ? <span className="block text-xs text-[var(--pd-admin-muted)]">{r.note}</span> : null}</span>,
                <span key="c" className="whitespace-nowrap tabular-nums">{r.platformPct !== null ? `${n(r.platformPct)}%` : `৳ ${n(r.platformFlatBdt ?? 0)}`}{r.minFeeBdt ? ` (${pick("সর্বনিম্ন", "min")} ৳ ${n(r.minFeeBdt)})` : ""}</span>,
                `${n(r.processingPct)}%`,
                <span key="p" className="whitespace-nowrap text-xs">{technicianDate(r.validFrom, lang, false)}{r.validTo ? ` → ${technicianDate(r.validTo, lang, false)}` : ""}</span>,
                <AdminBadge key="b" variant={live ? "success" : upcoming ? "info" : "neutral"}>{live ? pick("চালু", "Active") : upcoming ? pick("আসছে", "Upcoming") : pick("শেষ", "Ended")}</AdminBadge>,
                live || upcoming ? <AdminActionButton key="e" variant="secondary" disabled={busy} onClick={() => void act(`${PAYOUTS_URL}/commission-rules/${r.id}/end`, "POST", {}, pick("নিয়ম শেষ হয়েছে।", "Rule ended.")).then(() => list.reload())}>{pick("শেষ করুন", "End")}</AdminActionButton> : <span key="e" />,
              ];
            })}
          />
        )}
      </AdminCard>
    </div>
  );
}

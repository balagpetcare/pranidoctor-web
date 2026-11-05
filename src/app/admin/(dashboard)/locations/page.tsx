import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Flag,
  Home,
  Landmark,
  MapPin,
  MapPinned,
  Map as MapIcon,
  ShieldQuestion,
} from "lucide-react";
import Link from "next/link";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AreaLocationSyncButton } from "@/components/admin/areas/AreaLocationSyncButton";
import { getAreaCounts } from "@/lib/locations/area-admin-counts";
import {
  getLocationAdminStats,
  getLocationImportReport,
  type LocationImportReport,
} from "@/lib/locations/location-master-admin-client";

type Tone = "orange" | "blue" | "purple" | "green" | "cyan" | "yellow" | "red";

const nf = new Intl.NumberFormat("bn-BD");
const fmt = (n: number) => nf.format(n);

export default async function AdminLocationsPage() {
  const [stats, report, areas] = await Promise.all([
    getLocationAdminStats(),
    getLocationImportReport() as Promise<LocationImportReport | null>,
    getAreaCounts(),
  ]);

  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
  const totalMaster = sum(stats.counts);
  const missing = sum(stats.missingCoordinates);
  const pending = sum(stats.pendingVerification);
  const dup = sum(stats.duplicateWarningCounts);

  const levels = [
    { key: "divisions", label: "বিভাগ", type: "DIVISION" as const },
    { key: "districts", label: "জেলা", type: "DISTRICT" as const },
    { key: "upazilas", label: "উপজেলা", type: "UPAZILA" as const },
    { key: "unions", label: "ইউনিয়ন", type: "UNION" as const },
    { key: "villages", label: "গ্রাম", type: "VILLAGE" as const },
  ] as const;

  const coverage = areas && totalMaster > 0 ? Math.min(100, Math.round((areas.total / totalMaster) * 100)) : 0;
  const lastImport = report?.generatedAt
    ? new Date(report.generatedAt).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" })
    : "—";

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="লোকেশন মাস্টার"
        description="বিভাগ–জেলা–উপজেলা–ইউনিয়ন–গ্রাম ভৌগোলিক তথ্যভান্ডার। এখান থেকে এলাকা (Area) তৈরি হয়, যা ডাক্তার, সার্ভিস রিকোয়েস্ট ও কভারেজে ব্যবহৃত হয়।"
        actions={
          <div className="flex flex-wrap items-start justify-end gap-3">
            <AreaLocationSyncButton />
            <AdminActionButton href="/admin/areas" variant="primary">
              এলাকা ব্যবস্থাপনা
            </AdminActionButton>
          </div>
        }
      />

      {/* Level counts */}
      <section aria-label="লোকেশন সংখ্যা" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="বিভাগ" value={fmt(stats.counts.divisions)} icon={MapIcon} tone="orange" hint="সক্রিয় রেকর্ড" />
        <Stat label="জেলা" value={fmt(stats.counts.districts)} icon={MapPinned} tone="blue" hint="সক্রিয় রেকর্ড" />
        <Stat label="উপজেলা" value={fmt(stats.counts.upazilas)} icon={Building2} tone="purple" hint="সক্রিয় রেকর্ড" />
        <Stat label="ইউনিয়ন" value={fmt(stats.counts.unions)} icon={Landmark} tone="green" hint="সক্রিয় রেকর্ড" />
        <Stat
          label="গ্রাম"
          value={fmt(stats.counts.villages)}
          icon={Home}
          tone="cyan"
          hint={stats.counts.villages === 0 ? "সরকারি তালিকা বাকি" : "সক্রিয় রেকর্ড"}
        />
      </section>

      {/* Area table */}
      <section aria-label="এলাকা সংযোগ" className="grid gap-4 lg:grid-cols-3">
        <div className="pd-larkon-panel lg:col-span-2">
          <div className="pd-larkon-panel-head">
            <h2>এলাকা (Area) সিঙ্ক অবস্থা</h2>
            <span className="pd-larkon-pill" data-tone={areas && areas.total > 0 ? "green" : "red"}>
              {areas === null ? "ডেটা পাওয়া যায়নি" : areas.total > 0 ? "সিঙ্ক হয়েছে" : "সিঙ্ক বাকি"}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="মোট এলাকা" value={areas ? fmt(areas.total) : "—"} icon={MapPin} tone="orange" />
            <Stat label="সক্রিয় (সেবা চালু)" value={areas ? fmt(areas.active) : "—"} icon={CheckCircle2} tone="green" />
            <Stat label="নিষ্ক্রিয়" value={areas ? fmt(areas.inactive) : "—"} icon={Flag} tone="yellow" />
          </div>
          <div className="mt-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--pd-admin-muted)]">লোকেশন মাস্টারের তুলনায় এলাকা কভারেজ</span>
              <strong className="tabular-nums">{fmt(coverage)}%</strong>
            </div>
            <div className="pd-larkon-bar mt-2" role="progressbar" aria-valuenow={coverage} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${coverage}%` }} />
            </div>
            <p className="mt-2 text-xs text-[var(--pd-admin-muted)]">
              নতুন এলাকা শুধু &ldquo;লোকেশন থেকে সিঙ্ক&rdquo; দিয়ে আসে; পাইলট (গোপালগঞ্জ) নিজে থেকে সক্রিয় হয়, বাকিগুলো এলাকা পাতা থেকে চালু করুন।
            </p>
          </div>
        </div>

        <div className="pd-larkon-panel">
          <div className="pd-larkon-panel-head">
            <h2>ডেটা মান</h2>
          </div>
          <ul className="pd-larkon-list">
            <li>
              <span className="pd-larkon-list-icon" data-tone="yellow"><AlertTriangle className="h-4 w-4" /></span>
              <div>
                <p>কোঅর্ডিনেট বিহীন</p>
                <small>{fmt(missing)} / {fmt(totalMaster)}</small>
              </div>
              <Link href="/admin/locations/missing-coords">দেখুন</Link>
            </li>
            <li>
              <span className="pd-larkon-list-icon" data-tone="blue"><ShieldQuestion className="h-4 w-4" /></span>
              <div>
                <p>অনিরীক্ষিত (ভেরিফিকেশন বাকি)</p>
                <small>{fmt(pending)} / {fmt(totalMaster)}</small>
              </div>
              <Link href="/admin/locations/pending-verification">দেখুন</Link>
            </li>
            <li>
              <span className="pd-larkon-list-icon" data-tone="purple"><Flag className="h-4 w-4" /></span>
              <div>
                <p>সম্ভাব্য ডুপ্লিকেট গ্রুপ</p>
                <small>{fmt(dup)}</small>
              </div>
            </li>
          </ul>
          <p className="mt-4 text-xs text-[var(--pd-admin-muted)]">শেষ ইমপোর্ট: {lastImport}</p>
        </div>
      </section>

      {/* Per-level table */}
      <section className="pd-larkon-panel" aria-label="স্তরভিত্তিক বিবরণ">
        <div className="pd-larkon-panel-head">
          <h2>স্তরভিত্তিক বিবরণ</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="pd-larkon-table">
            <thead>
              <tr>
                <th>স্তর</th>
                <th>লোকেশন মাস্টার</th>
                <th>এলাকা (Area)</th>
                <th>কভারেজ</th>
                <th>কোঅর্ডিনেট নেই</th>
                <th>অনিরীক্ষিত</th>
              </tr>
            </thead>
            <tbody>
              {levels.map((l) => {
                const master = stats.counts[l.key];
                const a = areas?.byType[l.type] ?? 0;
                const pct = master > 0 ? Math.min(100, Math.round((a / master) * 100)) : 0;
                return (
                  <tr key={l.key}>
                    <td className="font-semibold">{l.label}</td>
                    <td className="tabular-nums">{fmt(master)}</td>
                    <td className="tabular-nums">{areas ? fmt(a) : "—"}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="pd-larkon-bar w-24"><span style={{ width: `${pct}%` }} /></div>
                        <span className="text-xs tabular-nums">{fmt(pct)}%</span>
                      </div>
                    </td>
                    <td className="tabular-nums">{fmt(stats.missingCoordinates[l.key])}</td>
                    <td className="tabular-nums">{fmt(stats.pendingVerification[l.key])}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: Readonly<{ label: string; value: string; hint?: string; icon: LucideIcon; tone: Tone }>) {
  return (
    <div className="pd-larkon-stat" data-tone={tone}>
      <span className="pd-larkon-stat-icon" aria-hidden>
        <Icon className="h-6 w-6" />
      </span>
      <div className="min-w-0">
        <p className="pd-larkon-stat-label">{label}</p>
        <p className="pd-larkon-stat-value">{value}</p>
        {hint ? <p className="pd-larkon-stat-hint">{hint}</p> : null}
      </div>
    </div>
  );
}

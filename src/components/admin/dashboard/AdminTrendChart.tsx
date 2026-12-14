"use client";

import { useId, useState } from "react";

import type { AdminDashboardTrendPoint } from "@/lib/admin/dashboard/dashboard-types";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const W = 640;
const H = 220;
const PAD = { top: 12, right: 12, bottom: 28, left: 32 };

function niceMax(v: number): number {
  if (v <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / pow) * pow;
}

/** Larkon-style smooth area chart: requests per day vs completed (real data, no demo values). */
export function AdminTrendChart({ points }: Readonly<{ points: AdminDashboardTrendPoint[] }>) {
  const { t, n } = useAdminI18n();
  const gradId = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);

  if (points.length === 0 || points.every((p) => p.total === 0)) {
    return <p className="py-10 text-center text-sm text-[var(--pd-admin-muted)]">{t("chart.trendEmpty")}</p>;
  }

  const max = niceMax(Math.max(...points.map((p) => p.total)));
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => PAD.top + ih - (v / max) * ih;

  const smooth = (key: "total" | "completed") =>
    points
      .map((p, i) => {
        const px = x(i);
        const py = y(p[key]);
        if (i === 0) return `M${px},${py}`;
        const prevX = x(i - 1);
        const cx = (prevX + px) / 2;
        return `C${cx},${y(points[i - 1]![key])} ${cx},${py} ${px},${py}`;
      })
      .join(" ");

  const totalLine = smooth("total");
  const area = `${totalLine} L${x(points.length - 1)},${PAD.top + ih} L${x(0)},${PAD.top + ih} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(max * t));
  const active = hover === null ? null : points[hover]!;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={t("chart.trendAria")}>
        <defs>
          <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#ff6c2f" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#ff6c2f" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g className="pd-trend-grid">
          {ticks.map((tk) => (
            <line key={tk} x1={PAD.left} x2={W - PAD.right} y1={y(tk)} y2={y(tk)} />
          ))}
        </g>
        <g className="pd-trend-axis">
          {ticks.map((tk) => (
            <text key={tk} x={PAD.left - 6} y={y(tk) + 3} textAnchor="end">
              {n(tk)}
            </text>
          ))}
          {points.map((p, i) =>
            i % 2 === 0 || points.length < 8 ? (
              <text key={p.date} x={x(i)} y={H - 8} textAnchor="middle">
                {p.date.slice(5).replace("-", "/")}
              </text>
            ) : null,
          )}
        </g>
        <path d={area} fill={`url(#${gradId})`} />
        <path d={totalLine} fill="none" stroke="#ff6c2f" strokeWidth="2.5" strokeLinecap="round" />
        <path d={smooth("completed")} fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeDasharray="5 4" />
        {points.map((p, i) => (
          <g key={p.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <rect x={x(i) - iw / points.length / 2} y={PAD.top} width={iw / points.length} height={ih} fill="transparent" />
            {hover === i ? (
              <>
                <line x1={x(i)} x2={x(i)} y1={PAD.top} y2={PAD.top + ih} stroke="#ff6c2f" strokeOpacity="0.35" />
                <circle cx={x(i)} cy={y(p.total)} r="4.5" fill="#ff6c2f" stroke="#fff" strokeWidth="2" />
              </>
            ) : null}
          </g>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[var(--pd-admin-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <i className="h-2 w-2 rounded-full bg-[#ff6c2f]" aria-hidden /> {t("chart.totalRequests")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="h-2 w-2 rounded-full bg-[#22c55e]" aria-hidden /> {t("chart.done")}
        </span>
        {active ? (
          <span className="ml-auto font-medium text-[var(--pd-admin-app-fg)]" aria-live="polite">
            {active.date}: {t("chart.total")} {n(active.total)} · {t("chart.done")} {n(active.completed)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

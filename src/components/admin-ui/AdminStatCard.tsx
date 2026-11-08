import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/cn";

export type AdminStatTone = "orange" | "blue" | "purple" | "green" | "cyan" | "yellow" | "red";

export type AdminStatCardProps = {
  title: string;
  value: string;
  /** Secondary line under the value. */
  description?: string;
  /** English caption shown next to the Bengali title (bilingual UI). */
  titleEn?: string;
  icon?: LucideIcon;
  /** Larkon soft-tint colour of the icon tile. */
  tone?: AdminStatTone;
  /** Makes the whole card a link. */
  href?: string;
  className?: string;
};

/** Larkon KPI tile: soft-tinted icon, large tabular value, muted caption. */
export function AdminStatCard({
  title,
  titleEn,
  value,
  description,
  icon: Icon,
  tone = "orange",
  href,
  className,
}: AdminStatCardProps) {
  const body = (
    <>
      {Icon ? (
        <span className="pd-larkon-stat-icon" aria-hidden>
          <Icon className="h-6 w-6" />
        </span>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="pd-larkon-stat-label truncate">
          {title}
          {titleEn ? <span className="ml-1.5 text-[0.6875rem] uppercase tracking-wide opacity-70">{titleEn}</span> : null}
        </p>
        <p className="pd-larkon-stat-value truncate">{value}</p>
        {description ? <p className="pd-larkon-stat-hint truncate">{description}</p> : null}
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cn("pd-larkon-stat", className)} data-tone={tone}>
        {body}
      </Link>
    );
  }
  return (
    <div className={cn("pd-larkon-stat", className)} data-tone={tone}>
      {body}
    </div>
  );
}

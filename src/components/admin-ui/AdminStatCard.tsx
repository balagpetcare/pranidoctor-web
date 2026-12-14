import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/cn";

export type AdminStatTone = "orange" | "blue" | "purple" | "green" | "cyan" | "yellow" | "red";

export type AdminStatCardProps = {
  title: string;
  value: string;
  /** Footer strip text under the value (Larkon card footer). */
  description?: string;
  /** @deprecated Bilingual captions are replaced by the EN/BN language switch; ignored. */
  titleEn?: string;
  icon?: LucideIcon;
  /** Larkon soft-tint colour of the icon tile. */
  tone?: AdminStatTone;
  /** Makes the whole card a link. */
  href?: string;
  className?: string;
};

/**
 * Larkon dashboard stat tile: soft icon box on one side, right-aligned label + value,
 * and a light footer strip. The footer is only rendered when there is something to say.
 */
export function AdminStatCard({
  title,
  value,
  description,
  icon: Icon,
  tone = "orange",
  href,
  className,
}: AdminStatCardProps) {
  const body = (
    <>
      <div className="pd-stat-body">
        {Icon ? (
          <span className="pd-stat-icon" aria-hidden>
            <Icon className="h-6 w-6" />
          </span>
        ) : null}
        <div className="pd-stat-text ms-auto">
          <p className="pd-stat-label">{title}</p>
          <p className="pd-stat-value">{value}</p>
        </div>
      </div>
      {description || href ? (
        <div className="pd-stat-footer">
          <span>{description ?? ""}</span>
          {href ? (
            <span className="pd-stat-go" aria-hidden>
              <ArrowUpRight className="h-4 w-4" />
            </span>
          ) : null}
        </div>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cn("pd-stat", className)} data-tone={tone}>
        {body}
      </Link>
    );
  }
  return (
    <div className={cn("pd-stat", className)} data-tone={tone}>
      {body}
    </div>
  );
}

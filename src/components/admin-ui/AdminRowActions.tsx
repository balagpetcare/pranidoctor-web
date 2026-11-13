import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/cn";

export type AdminRowActionTone = "primary" | "info" | "success" | "warning" | "danger";

type Common = {
  icon: LucideIcon;
  /** Tooltip + accessible name (icon-only buttons need one). */
  label: string;
  tone?: AdminRowActionTone;
  disabled?: boolean;
  className?: string;
};

/** Larkon-style soft icon button for table rows (eye / pencil / copy / trash …). */
export function AdminIconButton(
  props: Common & ({ href: string; onClick?: undefined } | { href?: undefined; onClick: () => void }),
) {
  const { icon: Icon, label, tone, disabled, className } = props;
  const cls = cn("pd-larkon-action-btn", tone && `pd-larkon-action-btn--${tone}`, className);
  const icon = <Icon className="size-4" aria-hidden />;
  if (props.href !== undefined) {
    return (
      <Link href={props.href} className={cls} title={label} aria-label={label} aria-disabled={disabled || undefined}>
        {icon}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} title={label} aria-label={label} disabled={disabled} onClick={props.onClick}>
      {icon}
    </button>
  );
}

export function AdminRowActions({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="pd-larkon-action-row">{children}</div>;
}

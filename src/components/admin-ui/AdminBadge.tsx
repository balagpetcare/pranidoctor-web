import { cn } from "@/lib/cn";

const variants = {
  default: "bg-[#eef2f7] text-[#424e5a] dark:bg-zinc-800 dark:text-zinc-100",
  success: "bg-[#22c55e]/15 text-[#15803d] dark:bg-green-950/50 dark:text-green-300",
  warning: "bg-[#f9b931]/20 text-[#a16207] dark:bg-amber-950/40 dark:text-amber-200",
  danger: "bg-[#ef5f5f]/15 text-[#dc2626] dark:bg-red-950/40 dark:text-red-200",
  info: "bg-[#1c84ee]/15 text-[#1c6fd1] dark:bg-sky-950/40 dark:text-sky-200",
  neutral: "bg-[#eef2f7] text-[#5d7186] dark:bg-zinc-900 dark:text-zinc-300",
} as const;

export type AdminBadgeVariant = keyof typeof variants;

export type AdminBadgeProps = Readonly<{
  children: React.ReactNode;
  variant?: AdminBadgeVariant;
  className?: string;
}>;

export function AdminBadge({ children, variant = "default", className }: AdminBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-[var(--pd-admin-radius-sm,0.5rem)] px-2.5 py-1 text-xs font-semibold leading-snug",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

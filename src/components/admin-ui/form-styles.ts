import { cn } from "@/lib/cn";

/**
 * The one Larkon form-control look for the admin panel: inputs, selects and textareas share it, so a filter bar and
 * a long form line up. `font-normal` is deliberate: a control nested in a <label> would otherwise inherit its weight.
 */
export function adminInputClass(...extra: Parameters<typeof cn>): string {
  return cn(
    "block min-h-[2.5rem] w-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm font-normal leading-normal text-[var(--pd-admin-app-fg)]",
    "placeholder:text-[var(--pd-admin-muted)] placeholder:opacity-70",
    "outline-none transition-colors focus-visible:border-[#ff6c2f] focus-visible:ring-2 focus-visible:ring-[#ff6c2f]/20",
    "disabled:cursor-not-allowed disabled:bg-[var(--pd-admin-app-bg)] disabled:opacity-70",
    ...extra,
  );
}

export function adminLabelClass(...extra: Parameters<typeof cn>): string {
  return cn("block text-sm font-medium leading-normal text-[var(--pd-admin-app-fg)]", ...extra);
}

export const adminHintClass = "mt-1 block text-xs font-normal leading-relaxed text-[var(--pd-admin-muted)]";

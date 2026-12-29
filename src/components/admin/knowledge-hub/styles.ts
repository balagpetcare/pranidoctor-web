import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";

/** The shared admin control, spaced for sitting under its label text. */
export function khInputClass(): string {
  return adminInputClass("mt-1.5");
}

export function khLabelClass(): string {
  return adminLabelClass();
}

export function khCardClass(): string {
  return "rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";
}

export function khBtnPrimaryClass(): string {
  return "inline-flex justify-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50";
}

export function khBtnSecondaryClass(): string {
  return "inline-flex justify-center rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800";
}

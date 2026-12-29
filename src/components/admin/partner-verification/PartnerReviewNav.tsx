"use client";

import { Check, X, type LucideIcon } from "lucide-react";

import { adminInputClass } from "@/components/admin-ui/form-styles";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

export type ReviewMark = "done" | "todo" | "problem" | "none";
export type ReviewNavItem = {
  /** Also the page's hash, so a section or a single document can be linked to: `documents/NID_FRONT`. */
  view: string;
  label: string;
  icon: LucideIcon;
  mark?: ReviewMark;
  children?: { view: string; label: string; required: boolean; mark: ReviewMark }[];
};

function Mark({ value }: Readonly<{ value: ReviewMark | undefined }>) {
  const { pick } = useAdminI18n();
  if (value === "done")
    return <Check className="size-4 shrink-0 text-green-600 dark:text-green-400" aria-label={pick("গৃহীত", "Accepted")} />;
  if (value === "problem")
    return <X className="size-4 shrink-0 text-red-600 dark:text-red-400" aria-label={pick("সমস্যা আছে", "Has a problem")} />;
  if (value === "todo")
    return <span role="img" aria-label={pick("বাকি", "To do")} className="mx-1 size-2 shrink-0 rounded-full bg-amber-500" />;
  return null;
}

/** The review page's menu: sections, with every document type listed under "Documents". A select on small screens. */
export function PartnerReviewNav({
  items,
  view,
  onView,
}: Readonly<{ items: ReviewNavItem[]; view: string; onView: (view: string) => void }>) {
  const { pick } = useAdminI18n();
  const button = (active: boolean) =>
    cn(
      "flex w-full items-center gap-2.5 rounded-lg px-3 text-start text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#ff6c2f]",
      active
        ? "bg-[#ff6c2f]/10 text-[#ff6c2f]"
        : "text-[var(--pd-admin-muted)] hover:bg-[var(--pd-admin-app-bg)] hover:text-[var(--pd-admin-app-fg)]",
    );
  return (
    <>
      <select
        aria-label={pick("যাচাইয়ের অংশ", "Review section")}
        value={view}
        onChange={(event) => onView(event.target.value)}
        className={adminInputClass("lg:hidden")}
      >
        {items.flatMap((item) => [
          <option key={item.view} value={item.view}>
            {item.label}
          </option>,
          ...(item.children ?? []).map((child) => (
            <option key={child.view} value={child.view}>
              {`— ${child.label}${child.required ? " *" : ""}`}
            </option>
          )),
        ])}
      </select>
      <nav
        aria-label={pick("যাচাইয়ের অংশ", "Review sections")}
        className="hidden rounded-[var(--pd-admin-radius)] bg-[var(--pd-admin-surface)] p-2 shadow-[var(--pd-admin-card-shadow)] lg:block"
      >
        <ul className="space-y-1">
          {items.map(({ view: target, label, icon: Icon, mark, children }) => (
            <li key={target}>
              <button
                type="button"
                aria-current={view === target ? "page" : undefined}
                onClick={() => onView(target)}
                className={cn(button(view === target), "py-2.5 font-medium")}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1">{label}</span>
                <Mark value={mark} />
              </button>
              {children?.length ? (
                <ul className="ms-5 mt-1 space-y-1 border-s border-[var(--pd-admin-border)] ps-2">
                  {children.map((child) => (
                    <li key={child.view}>
                      <button
                        type="button"
                        aria-current={view === child.view ? "page" : undefined}
                        onClick={() => onView(child.view)}
                        className={cn(button(view === child.view), "py-2")}
                      >
                        <span className="min-w-0 flex-1 break-words">
                          {child.label}
                          {child.required ? <span className="text-red-600"> *</span> : null}
                        </span>
                        <Mark value={child.mark} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

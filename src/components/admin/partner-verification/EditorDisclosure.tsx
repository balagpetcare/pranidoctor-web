"use client";

import { ChevronDown, Pencil } from "lucide-react";
import { useState, type ReactNode } from "react";

/** A collapsed editor on a review page. Its form is mounted (and loads its data) only once opened. */
export function EditorDisclosure({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  const [open, setOpen] = useState(false);
  return (
    <details
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="group/editor rounded-lg border border-[var(--pd-admin-border)]"
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-app-bg)] focus-visible:outline-2 focus-visible:outline-[#ff6c2f] [&::-webkit-details-marker]:hidden">
        <Pencil className="size-4 shrink-0 text-[#ff6c2f]" aria-hidden />
        <span className="flex-1">{title}</span>
        <ChevronDown className="size-4 shrink-0 text-[var(--pd-admin-muted)] transition-transform group-open/editor:rotate-180" aria-hidden />
      </summary>
      {open ? <div className="border-t border-[var(--pd-admin-border)] p-4">{children}</div> : null}
    </details>
  );
}

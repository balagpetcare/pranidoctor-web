"use client";

import { useEffect, useRef, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminLang } from "@/lib/admin-i18n/messages";

import { SolarIcon } from "./SolarIcon";

const OPTIONS: ReadonlyArray<{ code: AdminLang; label: string; short: string }> = [
  { code: "bn", label: "বাংলা", short: "বাং" },
  { code: "en", label: "English", short: "EN" },
];

/** Larkon-style language dropdown (same pattern as the shop admin): globe icon, current code, menu of languages. */
export function AdminLanguageSwitch() {
  const { lang, setLang, t } = useAdminI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = OPTIONS.find((o) => o.code === lang) ?? OPTIONS[0]!;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="pd-dropdown">
      <button
        type="button"
        className="topbar-button pd-lang-switch"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("lang.switch")}
        title={t("lang.switch")}
        onClick={() => setOpen((v) => !v)}
      >
        <SolarIcon name="global-bold-duotone" size={22} />
        <span className="pd-lang-switch-text">{current.short}</span>
      </button>
      {open ? (
        <div role="menu" className="pd-dd-menu">
          {OPTIONS.map((o) => (
            <button
              key={o.code}
              type="button"
              role="menuitemradio"
              aria-checked={o.code === lang}
              className={`pd-dd-item${o.code === lang ? " active" : ""}`}
              lang={o.code}
              onClick={() => {
                setLang(o.code);
                setOpen(false);
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

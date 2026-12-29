"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";

import { ADMIN_UI_STORAGE_KEY, parseAdminThemeFromStorage } from "@/components/admin-ui/admin-theme-types";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminDashboardFontVariablesClassName } from "@/lib/admin-ui/admin-dashboard-fonts";

import "./admin-login-larkon.css";

/**
 * Larkon sign-in layout: open form column on the left, full-height image card on the right (from 1400px).
 * Shared by the admin sign-in and the external portal's auth screens; `themeKey` is whose light/dark choice to follow.
 */
export function AdminLoginShell({
  themeKey = ADMIN_UI_STORAGE_KEY,
  children,
}: Readonly<{ themeKey?: string; children: ReactNode }>) {
  const { lang, setLang, pick } = useAdminI18n();
  const [dark, setDark] = useState(false);

  // The panel keeps its light/dark choice in this browser; sign-in follows it.
  useEffect(() => {
    try {
      const { appearance } = parseAdminThemeFromStorage(window.localStorage.getItem(themeKey));
      setDark(appearance === "dark");
    } catch {
      /* storage blocked: stay light */
    }
  }, [themeKey]);

  return (
    <div className={`pd-lk-auth ${adminDashboardFontVariablesClassName}`} lang={lang} data-bs-theme={dark ? "dark" : "light"}>
      <main className="pd-lk-left">
        <div className="pd-lk-lang" role="group" aria-label={pick("ভাষা", "Language")}>
          <button type="button" lang="bn" aria-pressed={lang === "bn"} onClick={() => setLang("bn")}>
            বাংলা
          </button>
          <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
            English
          </button>
        </div>
        <div className="pd-lk-inner">
          <Image src="/brand/logo-full.png" width={900} height={253} alt="Prani Doctor" className="pd-lk-logo" priority />
          {children}
        </div>
      </main>
      <aside className="pd-lk-cover" aria-hidden>
        {/* Cropped to the card's height, so it is drawn far wider than the 42vw column. */}
        <Image src="/admin/login-cover.webp" alt="" fill sizes="70vw" />
      </aside>
    </div>
  );
}

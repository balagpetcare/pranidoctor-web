"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import {
  ADMIN_LANG_COOKIE,
  DICTIONARIES,
  type AdminLang,
  type AdminMessageKey,
} from "./messages";

type Vars = Record<string, string | number>;

export type AdminLanguageValue = {
  lang: AdminLang;
  setLang: (next: AdminLang) => void;
  t: (key: AdminMessageKey, vars?: Vars) => string;
  /** Picks the text for the active language (for data that carries both, e.g. nav items). */
  pick: (bn: string, en: string) => string;
  /** One numeral system per language (bn digits in Bengali, Latin digits in English). */
  n: (v: number) => string;
  /** Taka amount with the ৳ sign, formatted for the active language. */
  money: (v: number) => string;
};

const AdminLanguageContext = createContext<AdminLanguageValue | null>(null);

const ONE_YEAR = 60 * 60 * 24 * 365;

/** `initialLang` comes from the cookie on the server, so the first paint is already in the right language. */
export function AdminLanguageProvider({ initialLang, children }: Readonly<{ initialLang: AdminLang; children: ReactNode }>) {
  const [lang, setLangState] = useState<AdminLang>(initialLang);

  const setLang = useCallback((next: AdminLang) => {
    setLangState(next);
    document.cookie = `${ADMIN_LANG_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
  }, []);

  const value = useMemo<AdminLanguageValue>(() => {
    const dict = DICTIONARIES[lang];
    const nf = new Intl.NumberFormat(lang === "en" ? "en-US" : "bn-BD");
    return {
      lang,
      setLang,
      t: (key, vars) => {
        const text = dict[key];
        return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text;
      },
      pick: (bn, en) => (lang === "en" ? en : bn),
      n: (v) => nf.format(v),
      money: (v) => `৳ ${nf.format(Math.round(v))}`,
    };
  }, [lang, setLang]);

  return <AdminLanguageContext.Provider value={value}>{children}</AdminLanguageContext.Provider>;
}

export function useAdminI18n(): AdminLanguageValue {
  const ctx = useContext(AdminLanguageContext);
  if (!ctx) throw new Error("useAdminI18n must be used inside AdminLanguageProvider");
  return ctx;
}

/**
 * The same value, or `null` outside the provider.
 *
 * For shared components that also render on surfaces without an admin language (the external portal mounts its own
 * provider), where throwing would be a crash rather than a missing translation.
 */
export function useAdminI18nOptional(): AdminLanguageValue | null {
  return useContext(AdminLanguageContext);
}

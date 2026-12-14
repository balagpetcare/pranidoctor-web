"use client";

import { useCallback, useState } from "react";

import { portalMessages, type PortalLang, type PortalText } from "@/lib/portal/messages";

const KEY = "pd-portal-lang";

export function usePortalLang(): { lang: PortalLang; t: PortalText; toggle: () => void } {
  const [lang, setLang] = useState<PortalLang>(() => {
    if (typeof window === "undefined") return "bn";
    try {
      const v = window.localStorage.getItem(KEY);
      return v === "en" || v === "bn" ? v : "bn";
    } catch {
      return "bn";
    }
  });
  const toggle = useCallback(() => {
    setLang((cur) => {
      const next: PortalLang = cur === "bn" ? "en" : "bn";
      try {
        window.localStorage.setItem(KEY, next);
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  return { lang, t: portalMessages[lang], toggle };
}

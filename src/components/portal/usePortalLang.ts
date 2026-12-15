"use client";

import { useCallback, useEffect, useState } from "react";

import { portalMessages, type PortalLang, type PortalText } from "@/lib/portal/messages";

const KEY = "pd-portal-lang";

export function usePortalLang(): { lang: PortalLang; t: PortalText; toggle: () => void } {
  const [lang, setLang] = useState<PortalLang>("bn");
  useEffect(() => {
    try {
      const v = window.localStorage.getItem(KEY);
      if (v === "en" || v === "bn") setLang(v);
    } catch {
      // Keep the server-safe Bengali default.
    }
  }, []);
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

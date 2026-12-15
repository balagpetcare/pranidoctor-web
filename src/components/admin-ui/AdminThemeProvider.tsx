"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ADMIN_UI_STORAGE_KEY,
  DEFAULT_ADMIN_THEME,
  parseAdminThemeFromStorage,
  serializeAdminTheme,
  type AdminAppearance,
  type AdminContentWidth,
  type AdminSidebarMode,
  type AdminSidebarTheme,
  type AdminThemeState,
  type AdminTopbarTheme,
} from "./admin-theme-types";
import { AdminThemeContext, type AdminThemeContextValue } from "./AdminThemeContext";

const DEFAULT_STORAGE_KEY = ADMIN_UI_STORAGE_KEY;

function readStorage(key: string): AdminThemeState {
  if (typeof window === "undefined") return DEFAULT_ADMIN_THEME;
  try { return parseAdminThemeFromStorage(window.localStorage.getItem(key)); } catch { return DEFAULT_ADMIN_THEME; }
}

function writeStorage(key: string, state: AdminThemeState): void {
  try { window.localStorage.setItem(key, serializeAdminTheme(state)); } catch { /* ignore quota / private mode */ }
}

export function AdminThemeProvider({ children, storageKey: key = DEFAULT_STORAGE_KEY }: Readonly<{ children: React.ReactNode; storageKey?: string }>) {
  const [state, setState] = useState<AdminThemeState>(() => DEFAULT_ADMIN_THEME);
  const skipNextPersist = useRef(true);

  useEffect(() => {
    queueMicrotask(() => setState(readStorage(key)));
  }, [key]);

  useEffect(() => {
    if (skipNextPersist.current) { skipNextPersist.current = false; return; }
    writeStorage(key, state);
  }, [key, state]);

  const setAppearance = useCallback((appearance: AdminAppearance) => setState((s) => ({ ...s, appearance })), []);
  const setSidebarMode = useCallback((sidebarMode: AdminSidebarMode) => setState((s) => ({ ...s, sidebarMode })), []);
  const setSidebarTheme = useCallback((sidebarTheme: AdminSidebarTheme) => setState((s) => ({ ...s, sidebarTheme })), []);
  const setTopbarTheme = useCallback((topbarTheme: AdminTopbarTheme) => setState((s) => ({ ...s, topbarTheme })), []);
  const setContentWidth = useCallback((contentWidth: AdminContentWidth) => setState((s) => ({ ...s, contentWidth })), []);
  const setTopbarSticky = useCallback((topbarSticky: boolean) => setState((s) => ({ ...s, topbarSticky })), []);
  const setFooterVisible = useCallback((footerVisible: boolean) => setState((s) => ({ ...s, footerVisible })), []);
  const resetAdminTheme = useCallback(() => {
    setState(DEFAULT_ADMIN_THEME);
    try { window.localStorage.removeItem(key); } catch { /* ignore */ }
  }, [key]);

  const value = useMemo<AdminThemeContextValue>(() => ({ ...state, setAppearance, setSidebarMode, setSidebarTheme, setTopbarTheme, setContentWidth, setTopbarSticky, setFooterVisible, resetAdminTheme }), [state, setAppearance, setSidebarMode, setSidebarTheme, setTopbarTheme, setContentWidth, setTopbarSticky, setFooterVisible, resetAdminTheme]);
  return <AdminThemeContext.Provider value={value}>{children}</AdminThemeContext.Provider>;
}

"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  ADMIN_UI_STORAGE_KEY, DEFAULT_ADMIN_THEME, parseAdminThemeFromStorage, serializeAdminTheme,
  type AdminAppearance, type AdminContentWidth, type AdminSidebarMode, type AdminSidebarTheme, type AdminThemeState, type AdminTopbarTheme,
} from "./admin-theme-types";
import { AdminThemeContext, type AdminThemeContextValue } from "./AdminThemeContext";

const snapshotCache = new Map<string, { raw: string | null; state: AdminThemeState }>();

function readStorage(key: string): AdminThemeState {
  try {
    const raw = window.localStorage.getItem(key);
    const cached = snapshotCache.get(key);
    if (cached?.raw === raw) return cached.state;
    const state = parseAdminThemeFromStorage(raw);
    snapshotCache.set(key, { raw, state });
    return state;
  } catch { return DEFAULT_ADMIN_THEME; }
}
function subscribe(key: string, callback: () => void): () => void {
  const onStorage = (event: StorageEvent) => { if (event.key === key) callback(); };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}
function writeStorage(key: string, state: AdminThemeState): void {
  try { window.localStorage.setItem(key, serializeAdminTheme(state)); snapshotCache.delete(key); window.dispatchEvent(new StorageEvent("storage", { key })); } catch { /* storage unavailable */ }
}

export function AdminThemeProvider({ children, storageKey = ADMIN_UI_STORAGE_KEY }: Readonly<{ children: React.ReactNode; storageKey?: string }>) {
  const state = useSyncExternalStore(
    (callback) => subscribe(storageKey, callback),
    () => readStorage(storageKey),
    () => DEFAULT_ADMIN_THEME,
  );
  const update = useCallback((patch: Partial<AdminThemeState>) => writeStorage(storageKey, { ...readStorage(storageKey), ...patch }), [storageKey]);
  const setAppearance = useCallback((v: AdminAppearance) => update({ appearance: v }), [update]);
  const setSidebarMode = useCallback((v: AdminSidebarMode) => update({ sidebarMode: v }), [update]);
  const setSidebarTheme = useCallback((v: AdminSidebarTheme) => update({ sidebarTheme: v }), [update]);
  const setTopbarTheme = useCallback((v: AdminTopbarTheme) => update({ topbarTheme: v }), [update]);
  const setContentWidth = useCallback((v: AdminContentWidth) => update({ contentWidth: v }), [update]);
  const setTopbarSticky = useCallback((v: boolean) => update({ topbarSticky: v }), [update]);
  const setFooterVisible = useCallback((v: boolean) => update({ footerVisible: v }), [update]);
  const resetAdminTheme = useCallback(() => {
    try { window.localStorage.removeItem(storageKey); snapshotCache.delete(storageKey); window.dispatchEvent(new StorageEvent("storage", { key: storageKey })); } catch { /* storage unavailable */ }
  }, [storageKey]);
  const value = useMemo<AdminThemeContextValue>(() => ({ ...state, setAppearance, setSidebarMode, setSidebarTheme, setTopbarTheme, setContentWidth, setTopbarSticky, setFooterVisible, resetAdminTheme }), [state, setAppearance, setSidebarMode, setSidebarTheme, setTopbarTheme, setContentWidth, setTopbarSticky, setFooterVisible, resetAdminTheme]);
  return <AdminThemeContext.Provider value={value}>{children}</AdminThemeContext.Provider>;
}

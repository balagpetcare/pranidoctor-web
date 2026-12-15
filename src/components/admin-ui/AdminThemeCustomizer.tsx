"use client";

import { X } from "lucide-react";
import { useEffect, useId, type ReactNode } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminLang } from "@/lib/admin-i18n/messages";

import { useAdminTheme } from "./useAdminTheme";

export type AdminThemeCustomizerProps = Readonly<{
  open: boolean;
  onClose: () => void;
  portalMode?: boolean;
}>;

type ChoiceProps = Readonly<{
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}>;

/** Larkon `form-check` radio row. */
function Choice({ name, value, checked, onChange, children }: ChoiceProps) {
  const id = useId();
  return (
    <div className="pd-form-check">
      <input id={id} type="radio" name={name} value={value} checked={checked} onChange={onChange} />
      <label htmlFor={id}>{children}</label>
    </div>
  );
}

function Group({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <fieldset className="pd-setting-group">
      <legend>{title}</legend>
      {children}
    </fieldset>
  );
}

/** Larkon offcanvas "Theme Settings": primary header, grouped radios, red reset button in the footer. */
export function AdminThemeCustomizer({ open, onClose, portalMode = false }: AdminThemeCustomizerProps) {
  const baseId = useId();
  const { t, lang, setLang } = useAdminI18n();
  const {
    appearance,
    sidebarMode,
    sidebarTheme,
    topbarTheme,
    contentWidth,
    topbarSticky,
    footerVisible,
    setAppearance,
    setSidebarMode,
    setSidebarTheme,
    setTopbarTheme,
    setContentWidth,
    setTopbarSticky,
    setFooterVisible,
    resetAdminTheme,
  } = useAdminTheme();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const langs: ReadonlyArray<{ code: AdminLang; label: string }> = [
    { code: "bn", label: "বাংলা" },
    { code: "en", label: "English" },
  ];

  return (
    <div className="pd-offcanvas-root" role="presentation">
      <button type="button" className="pd-offcanvas-backdrop" aria-label={t("theme.close")} onClick={onClose} />
      <aside className="pd-offcanvas" role="dialog" aria-modal="true" aria-labelledby={`${baseId}-title`} lang={lang}>
        <div className="pd-offcanvas-header">
          <div className="min-w-0">
            <h5 id={`${baseId}-title`}>{t("theme.title")}</h5>
            <p>{t("theme.hint")}</p>
          </div>
          <button type="button" className="pd-offcanvas-close" onClick={onClose} aria-label={t("theme.close")}>
            <X aria-hidden />
          </button>
        </div>

        <div className="pd-offcanvas-body">
          <Group title={t("theme.colorScheme")}>
            <Choice name={`${baseId}-mode`} value="system" checked={appearance === "system"} onChange={() => setAppearance("system")}>
              {t("theme.system")}
            </Choice>
            <Choice name={`${baseId}-mode`} value="light" checked={appearance === "light"} onChange={() => setAppearance("light")}>
              {t("theme.light")}
            </Choice>
            <Choice name={`${baseId}-mode`} value="dark" checked={appearance === "dark"} onChange={() => setAppearance("dark")}>
              {t("theme.dark")}
            </Choice>
          </Group>

          <Group title={t("theme.sidebarSize")}>
            <Choice name={`${baseId}-size`} value="expanded" checked={sidebarMode === "expanded"} onChange={() => setSidebarMode("expanded")}>
              {t("theme.expanded")}
            </Choice>
            <Choice name={`${baseId}-size`} value="collapsed" checked={sidebarMode === "collapsed"} onChange={() => setSidebarMode("collapsed")}>
              {t("theme.collapsed")}
            </Choice>
            <Choice
              name={`${baseId}-size`}
              value="hover"
              checked={sidebarMode === "hover" || sidebarMode === "hover-active"}
              onChange={() => setSidebarMode("hover")}
            >
              {t("theme.hover")}
            </Choice>
          </Group>

          <Group title={t("theme.topbarColor")}>
            <Choice name={`${baseId}-tbtheme`} value="light" checked={topbarTheme === "light"} onChange={() => setTopbarTheme("light")}>
              {t("theme.light")}
            </Choice>
            <Choice name={`${baseId}-tbtheme`} value="dark" checked={topbarTheme === "dark"} onChange={() => setTopbarTheme("dark")}>
              {t("theme.dark")}
            </Choice>
          </Group>

          <Group title={t("theme.sidebarTheme")}>
            <Choice name={`${baseId}-sbtheme`} value="light" checked={sidebarTheme === "light"} onChange={() => setSidebarTheme("light")}>
              {t("theme.light")}
            </Choice>
            <Choice name={`${baseId}-sbtheme`} value="dark" checked={sidebarTheme === "dark"} onChange={() => setSidebarTheme("dark")}>
              {t("theme.dark")}
            </Choice>
          </Group>

          <Group title={t("theme.contentWidth")}>
            <Choice name={`${baseId}-width`} value="contained" checked={contentWidth === "contained"} onChange={() => setContentWidth("contained")}>
              {t("theme.contained")}
            </Choice>
            <Choice name={`${baseId}-width`} value="full" checked={contentWidth === "full"} onChange={() => setContentWidth("full")}>
              {t("theme.full")}
            </Choice>
          </Group>

          <Group title={t("theme.topbar")}>
            <div className="pd-form-check">
              <input
                id={`${baseId}-sticky`}
                type="checkbox"
                checked={topbarSticky}
                onChange={(e) => setTopbarSticky(e.target.checked)}
              />
              <label htmlFor={`${baseId}-sticky`}>{t("theme.stickyTopbar")}</label>
            </div>
          </Group>

          <Group title={t("theme.footer")}>
            <div className="pd-form-check">
              <input
                id={`${baseId}-footer`}
                type="checkbox"
                checked={footerVisible}
                onChange={(e) => setFooterVisible(e.target.checked)}
              />
              <label htmlFor={`${baseId}-footer`}>{t("theme.showFooter")}</label>
            </div>
          </Group>

          {!portalMode ? <Group title={t("theme.language")}>
            {langs.map((l) => (
              <Choice key={l.code} name={`${baseId}-lang`} value={l.code} checked={lang === l.code} onChange={() => setLang(l.code)}>
                {l.label}
              </Choice>
            ))}
          </Group> : null}
        </div>

        <div className="pd-offcanvas-footer">
          <button
            type="button"
            className="pd-btn-danger"
            onClick={() => {
              resetAdminTheme();
              onClose();
            }}
          >
            {t("theme.reset")}
          </button>
        </div>
      </aside>
    </div>
  );
}

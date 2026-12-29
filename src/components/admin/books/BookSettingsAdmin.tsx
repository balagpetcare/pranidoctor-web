"use client";

import { useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminToast as toast } from "@/lib/admin/toast";
import { booksApi, type SettingsData } from "@/lib/admin/books-api";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const field = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-2 py-1 text-sm";

/** W09: the settings of A11. */
export function BookSettingsAdmin() {
  const { t, lang } = useAdminI18n();
  const [settings, setSettings] = useState<SettingsData | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await booksApi.settings();
        setSettings(data.settings);
      } catch {
        toast.error(t("books.loadFailed"));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!settings) {
    return (
      <div className="space-y-5" lang={lang}>
        <AdminPageHeader title={t("books.settings.title")} description={t("books.settings.desc")} />
      </div>
    );
  }

  const toggle = (key: keyof SettingsData, value: boolean | number | null | string[]) => setSettings({ ...settings, [key]: value });
  const check = (key: "screenshotBlockPaid" | "buyerMarkOnPages" | "doctorButton" | "downloadsAllowed" | "salesOpen") => (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={Boolean(settings[key])} onChange={(e) => toggle(key, e.target.checked)} />
      {t(`books.settings.${key === "salesOpen" ? "salesOpen" : key === "screenshotBlockPaid" ? "screenshotBlock" : key === "buyerMarkOnPages" ? "buyerMark" : key === "doctorButton" ? "doctorButton" : "downloads"}`)}
    </label>
  );

  return (
    <div className="space-y-5" lang={lang}>
      <AdminPageHeader
        title={t("books.settings.title")}
        description={t("books.settings.desc")}
        actions={
          <AdminActionButton
            onClick={async () => {
              try {
                const saved = await booksApi.saveSettings(settings);
                setSettings(saved.settings);
                toast.success(t("books.settings.saved"));
              } catch (error) {
                toast.error(error instanceof Error ? error.message : t("books.loadFailed"));
              }
            }}
          >
            {t("books.action.save")}
          </AdminActionButton>
        }
      />

      <AdminCard title={t("books.settings.title")}>
        <div className="space-y-4">
          {check("salesOpen")}

          <div>
            <p className="mb-1 text-xs font-semibold text-[var(--pd-admin-muted)]">{t("books.settings.paymentMethods")}</p>
            <div className="flex gap-4">
              {(["WALLET", "ONLINE"] as const).map((method) => (
                <label key={method} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={settings.paymentMethods.includes(method)}
                    onChange={(e) =>
                      toggle(
                        "paymentMethods",
                        e.target.checked ? [...settings.paymentMethods, method] : settings.paymentMethods.filter((m) => m !== method),
                      )
                    }
                  />
                  {method === "WALLET" ? t("books.settings.wallet") : t("books.settings.online")}
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--pd-admin-muted)]" htmlFor="bs-upload">{t("books.settings.uploadMaxMb")}</label>
              <input id="bs-upload" className={field} inputMode="numeric" value={String(settings.uploadMaxMb)} onChange={(e) => toggle("uploadMaxMb", Number(e.target.value) || 0)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--pd-admin-muted)]" htmlFor="bs-devices">{t("books.settings.devices")}</label>
              <input
                id="bs-devices"
                className={field}
                inputMode="numeric"
                placeholder={t("books.settings.noLimit")}
                value={settings.devicesPerAccount === null ? "" : String(settings.devicesPerAccount)}
                onChange={(e) => toggle("devicesPerAccount", e.target.value === "" ? null : Number(e.target.value) || 0)}
              />
            </div>
          </div>

          {check("screenshotBlockPaid")}
          {check("buyerMarkOnPages")}
          {check("doctorButton")}
          {check("downloadsAllowed")}
        </div>
      </AdminCard>
    </div>
  );
}

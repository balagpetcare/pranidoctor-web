"use client";

import { Download } from "lucide-react";
import { useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";

import { Alert, Card, Field, PageHeader, inputClass, selectClass, useStepUpAction } from "@/components/portal/portal-ui";

const GROUPS: { value: string; labelKey: AdminMessageKey }[] = [
  { value: "month", labelKey: "portal.semen.reports.byMonth" },
  { value: "bull", labelKey: "portal.semen.reports.byBull" },
  { value: "upazila", labelKey: "portal.semen.reports.byUpazila" },
  { value: "breed", labelKey: "portal.semen.reports.byBreed" },
];

type DownloadResult = { ok: true } | { ok: false; code: string; message: string };

const monthValue = (offset = 0): string => {
  const d = new Date();
  d.setMonth(d.getMonth() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const monthStart = (month: string): string => `${month}-01`;

const monthEnd = (month: string): string => {
  const [year, mon] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, mon, 0));
  return last.toISOString().slice(0, 10);
};

/**
 * Usage CSV export. The backend rate-limits exports per day and needs a fresh email code, so the download is a
 * fetch (not a plain link) and the step-up dialog is offered when the server asks for one.
 */
export function SemenReportsPanel() {
  const { t } = useAdminI18n();
  const [month, setMonth] = useState(monthValue(0));
  const [groupBy, setGroupBy] = useState<string>("month");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const stepUp = useStepUpAction();

  async function download(): Promise<DownloadResult> {
    const query = new URLSearchParams({ from: monthStart(month), to: monthEnd(month), groupBy });
    const res = await fetch(`/api/portal/semen/export?${query.toString()}`, { credentials: "same-origin" });
    if (res.ok) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `semen-usage-${month}-${groupBy}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      return { ok: true };
    }
    const payload = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
    const code = payload?.error?.code ?? "ERROR";
    if (res.status === 401 && code === "STEP_UP_REQUIRED" && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("portal-step-up-required"));
    }
    return { ok: false, code, message: payload?.error?.message ?? t("portal.semen.reports.failed") };
  }

  async function run() {
    setBusy(true);
    setError(null);
    setMessage(null);
    const result = await download();
    setBusy(false);
    if (!result.ok) {
      setError(
        result.code === "STEP_UP_REQUIRED"
          ? t("portal.semen.reports.stepUp")
          : result.code === "RATE_LIMITED"
            ? t("portal.semen.reports.rateLimited")
            : result.message,
      );
      return;
    }
    setMessage(t("portal.semen.reports.started"));
  }

  return (
    <section>
      {stepUp.dialog}
      <PageHeader
        eyebrow={t("portal.nav.groupOversight")}
        title={t("portal.semen.reports.title")}
        description={t("portal.semen.reports.body")}
      />

      <Alert message={error} />
      <Alert message={message} tone="ok" />

      <Card>
        <div className="grid gap-3 sm:max-w-xl sm:grid-cols-2">
          <Field label={t("portal.semen.reports.month")}>
            <input type="month" className={inputClass} value={month} onChange={(e) => setMonth(e.target.value)} />
          </Field>
          <Field label={t("portal.usage.groupBy")}>
            <select className={selectClass} value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
              {GROUPS.map((group) => (
                <option key={group.value} value={group.value}>
                  {t(group.labelKey)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="portal-button" disabled={busy} onClick={() => stepUp.run(() => void run())}>
            <Download size={15} aria-hidden="true" />
            {busy ? t("portal.semen.reports.preparing") : t("portal.semen.reports.download")}
          </button>
          <p className="portal-note">{t("portal.semen.reports.note")}</p>
        </div>
      </Card>
    </section>
  );
}

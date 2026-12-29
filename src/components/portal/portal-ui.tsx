"use client";

/**
 * Shared pieces for the portal pages.
 *
 * The portal keeps its own visual system (`src/app/portal/portal-larkon.css`): `portal-card`, `portal-button`,
 * `portal-table`, `portal-pill` and the rest. These primitives only compose that system — they hold no colours of
 * their own, so a token change moves every page at once.
 */
import type { LucideIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { PortalStepUpDialog } from "./PortalStepUpDialog";

export const inputClass = "portal-input";
export const selectClass = "portal-input";
export const labelClass = "portal-label";

/** Status colours shared by every table so "approved" looks the same on each page. */
const TONE: Record<string, string> = {
  APPROVED: "portal-pill-ok",
  ACTIVE: "portal-pill-ok",
  CONFIRMED: "portal-pill-ok",
  PUBLISHED: "portal-pill-ok",
  PENDING: "portal-pill-warn",
  PENDING_VERIFICATION: "portal-pill-warn",
  INVITED: "portal-pill-warn",
  OPEN: "portal-pill-warn",
  WAITING_CUSTOMER: "portal-pill-warn",
  IN_PROGRESS: "portal-pill-info",
  LOW: "portal-pill-neutral",
  MEDIUM: "portal-pill-info",
  HIGH: "portal-pill-warn",
  URGENT: "portal-pill-danger",
  IN_TRANSIT: "portal-pill-info",
  ACKNOWLEDGED: "portal-pill-info",
  DISPUTED: "portal-pill-danger",
  REJECTED: "portal-pill-danger",
  EXPIRED: "portal-pill-danger",
  ENDED: "portal-pill-neutral",
  CANCELLED: "portal-pill-neutral",
  WITHDRAWN: "portal-pill-neutral",
  RETIRED: "portal-pill-neutral",
  RESOLVED: "portal-pill-neutral",
  MATCHED: "portal-pill-ok",
  NOT_FOUND: "portal-pill-warn",
  TENTATIVE: "portal-pill-warn",
  SUSPENDED: "portal-pill-warn",
  REVOKED: "portal-pill-danger",
  DEIDENTIFIED: "portal-pill-neutral",
};

/**
 * Status codes come from the API and are shown as codes, the way the backend names them, in one language: they are
 * data, not prose, and translating them would make a screenshot of this page disagree with the audit log.
 */
export function StatusPill({ status }: Readonly<{ status: string }>) {
  return (
    <span className={cn("portal-pill", TONE[status] ?? "portal-pill-neutral")}>
      {status.replaceAll("_", " ").toLowerCase()}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
}: Readonly<{ title: ReactNode; description?: ReactNode; eyebrow?: ReactNode; actions?: ReactNode }>) {
  return (
    <header className="portal-page-header">
      <div className="portal-page-heading">
        {eyebrow ? <p className="portal-page-eyebrow">{eyebrow}</p> : null}
        <h1 className="portal-page-title">{title}</h1>
        {description ? <p className="portal-page-description">{description}</p> : null}
      </div>
      {actions ? <div className="portal-page-actions">{actions}</div> : null}
    </header>
  );
}

export function Card({
  title,
  subtitle,
  actions,
  footer,
  className,
  children,
}: Readonly<{
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}>) {
  return (
    <section className={cn("portal-card", className)}>
      {title || actions ? (
        <header className="portal-card-head">
          <div>
            {title ? <h2 className="portal-card-title">{title}</h2> : null}
            {subtitle ? <p className="portal-card-sub">{subtitle}</p> : null}
          </div>
          {actions ? <div className="portal-page-actions">{actions}</div> : null}
        </header>
      ) : null}
      <div className="portal-card-body">{children}</div>
      {footer ? <footer className="portal-card-foot">{footer}</footer> : null}
    </section>
  );
}

export function Stat({
  label,
  value,
  hint,
  icon: Icon,
}: Readonly<{ label: string; value: ReactNode; hint?: string; icon?: LucideIcon }>) {
  return (
    <div className="portal-stat">
      <span className="portal-stat-accent" aria-hidden="true" />
      {Icon ? (
        <span className="portal-stat-icon" aria-hidden="true">
          <Icon size={16} />
        </span>
      ) : null}
      <p className="portal-stat-label">{label}</p>
      <p className="portal-stat-value">{value}</p>
      {hint ? <p className="portal-stat-hint">{hint}</p> : null}
    </div>
  );
}

type AlertTone = "error" | "ok" | "warn" | "info";

const ALERT_CLASS: Record<AlertTone, string> = {
  error: "portal-alert-error",
  ok: "portal-alert-ok",
  warn: "portal-alert-warn",
  info: "portal-alert-info",
};

export function Alert({ message, tone = "error" }: Readonly<{ message: string | null; tone?: AlertTone }>) {
  if (!message) return null;
  return (
    <p role={tone === "error" ? "alert" : "status"} className={cn("portal-alert", ALERT_CLASS[tone])}>
      {message}
    </p>
  );
}

/** A standing condition worth showing above the work: a ceiling, a read-only mode, a blocked module. */
export function Notice({ message, tone = "warn" }: Readonly<{ message: string; tone?: AlertTone }>) {
  return <p className={cn("portal-alert", ALERT_CLASS[tone])}>{message}</p>;
}

export function Loading({ label }: Readonly<{ label?: string }>) {
  const { t } = useAdminI18n();
  return (
    <div className="portal-card portal-card-body" role="status">
      <p className="portal-note">{label ?? t("portal.common.loading")}</p>
      <div className="portal-skeleton mt-3" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

export function Empty({
  title,
  body,
  children,
  icon: Icon,
}: Readonly<{ title?: string; body?: string; children?: ReactNode; icon?: LucideIcon }>) {
  return (
    <div className="portal-empty">
      {Icon ? (
        <span className="portal-empty-icon" aria-hidden="true">
          <Icon size={18} />
        </span>
      ) : null}
      {title ? <p className="portal-empty-title">{title}</p> : null}
      <p className="portal-empty-body">{body ?? children}</p>
    </div>
  );
}

/** `bare` drops the surrounding card, for a table that already sits inside one. */
export function Table({
  head,
  children,
  footer,
  bare,
}: Readonly<{ head: string[]; children: ReactNode; footer?: ReactNode; bare?: boolean }>) {
  const table = (
    <div className="portal-table-scroll">
      <table className="portal-table">
        <thead>
          <tr>
            {head.map((h, index) => (
              <th key={`${index}-${h}`} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
        {footer ? <tfoot>{footer}</tfoot> : null}
      </table>
    </div>
  );
  return bare ? table : <div className="portal-card">{table}</div>;
}

export function Field({ label, children, hint }: Readonly<{ label: string; children: ReactNode; hint?: ReactNode }>) {
  return (
    <label className="portal-field">
      <span className={labelClass}>{label}</span>
      {children}
      {hint ? <span className="portal-hint">{hint}</span> : null}
    </label>
  );
}

export function Toolbar({ children }: Readonly<{ children: ReactNode }>) {
  return <div className="portal-toolbar">{children}</div>;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: Readonly<{ options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }>) {
  return (
    <div className="portal-segmented">
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** A row action inside a table: a link that behaves like a button, not a paragraph of underlined text. */
export function ActionLink({
  onClick,
  children,
  disabled,
  tone = "default",
}: Readonly<{ onClick: () => void; children: ReactNode; disabled?: boolean; tone?: "default" | "danger" }>) {
  return (
    <button
      type="button"
      className={cn("portal-link", tone === "danger" && "portal-link-danger")}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function Pagination({
  page,
  pages,
  onPrev,
  onNext,
}: Readonly<{ page: number; pages: number; onPrev: () => void; onNext: () => void }>) {
  const { t } = useAdminI18n();
  if (pages <= 1) return null;
  return (
    <div className="portal-pagination">
      <button
        type="button"
        className="portal-button portal-button-secondary portal-button-sm"
        disabled={page <= 1}
        onClick={onPrev}
      >
        {t("portal.common.previous")}
      </button>
      <span>{t("portal.common.pageOf", { page, pages })}</span>
      <button
        type="button"
        className="portal-button portal-button-secondary portal-button-sm"
        disabled={page >= pages}
        onClick={onNext}
      >
        {t("portal.common.next")}
      </button>
    </div>
  );
}

/**
 * Dates and counts stay in Latin digits and en-GB ordering in both languages: they are operational figures that get
 * copied into registers and reports, and a Bengali-digit date is a transcription error waiting to happen.
 */
export const fmtDate = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export const fmtDateTime = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—";

export const fmtNumber = (n: number | null | undefined): string =>
  typeof n === "number" ? n.toLocaleString("en-GB") : "—";

/**
 * Runs an action, and if the backend answers `STEP_UP_REQUIRED` asks for the email code and runs it again.
 * The action is retried from a ref so the dialog does not need to know which button opened it.
 */
export function useStepUpAction(): { run: (action: () => void) => void; dialog: ReactNode } {
  const lastAction = useRef<(() => void) | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("portal-step-up-required", handler);
    return () => window.removeEventListener("portal-step-up-required", handler);
  }, []);

  const run = useCallback((action: () => void) => {
    lastAction.current = action;
    action();
  }, []);

  return {
    run,
    dialog: (
      <PortalStepUpDialog
        open={open}
        onClose={() => setOpen(false)}
        onVerified={() => {
          setOpen(false);
          lastAction.current?.();
        }}
      />
    ),
  };
}

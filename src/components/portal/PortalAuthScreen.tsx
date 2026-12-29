"use client";

import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { PORTAL_UI_STORAGE_KEY } from "@/components/admin-ui/admin-theme-types";
import { AdminLoginShell } from "@/components/admin/login/AdminLoginShell";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const SUPPORT_EMAIL = "support@pranidoctor.com";

/** The frame of every portal screen shown before there is a session: the admin sign-in layout, labelled as the portal. */
export function PortalAuthScreen({
  title,
  body,
  children,
}: Readonly<{ title: string; body?: ReactNode; children: ReactNode }>) {
  const { t, pick } = useAdminI18n();
  return (
    <AdminLoginShell themeKey={PORTAL_UI_STORAGE_KEY}>
      <p className="pd-lk-eyebrow">{t("portal.login.product")}</p>
      <h1 className="pd-lk-title">{title}</h1>
      <p className="pd-lk-sub">{body}</p>
      {children}
      <p className="pd-lk-foot">
        {pick("সাহায্য দরকার?", "Need help?")}{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{pick("সাপোর্টে যোগাযোগ করুন", "Contact support")}</a>
      </p>
      <p className="pd-lk-meta">© {new Date().getFullYear()} Prani Doctor</p>
    </AdminLoginShell>
  );
}

export function PortalAuthField({
  label,
  action,
  type,
  ...input
}: Readonly<
  { label: string; /** Right side of the label row, such as the reset link. */ action?: ReactNode } & Omit<
    React.ComponentProps<"input">,
    "id" | "className"
  >
>) {
  const { pick } = useAdminI18n();
  const id = useId();
  const [shown, setShown] = useState(false);
  const password = type === "password";
  const control = <input {...input} id={id} type={password && shown ? "text" : type} className="pd-lk-input" />;

  return (
    <div className="pd-lk-field">
      <div className="pd-lk-label-row">
        <label htmlFor={id} className="pd-lk-label">
          {label}
        </label>
        {action}
      </div>
      {password ? (
        <div className="pd-lk-password">
          {control}
          <button
            type="button"
            className="pd-lk-eye"
            aria-label={shown ? pick("পাসওয়ার্ড লুকান", "Hide password") : pick("পাসওয়ার্ড দেখান", "Show password")}
            aria-pressed={shown}
            onClick={() => setShown((value) => !value)}
          >
            {shown ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
          </button>
        </div>
      ) : (
        control
      )}
    </div>
  );
}

export function PortalAuthError({ children }: Readonly<{ children: ReactNode }>) {
  return children ? (
    <p role="alert" className="pd-lk-error">
      {children}
    </p>
  ) : null;
}

export function PortalAuthSubmit({
  busy,
  disabled,
  children,
}: Readonly<{ busy: boolean; disabled?: boolean; children: ReactNode }>) {
  return (
    <button type="submit" disabled={busy || disabled} className="pd-lk-submit">
      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}

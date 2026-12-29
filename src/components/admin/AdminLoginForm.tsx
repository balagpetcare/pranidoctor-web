"use client";

import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { Toaster } from "sonner";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";

import { AdminAuthError } from "@/lib/admin-auth/auth-api";
import {
  adminLoginErrorBn,
  adminLoginErrorEn,
  adminLoginRedirectMessage,
} from "@/lib/admin-auth/login-messages";
import {
  clearRememberedIdentifier,
  loadRememberedIdentifier,
  saveRememberedIdentifier,
} from "@/lib/admin-auth/remember-login";
import { getSafeAdminNextPath } from "@/lib/admin-auth/safe-next-path";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { AdminMonitoringEvent } from "@/lib/monitoring/admin-events";
import { trackAdminAuthEvent } from "@/lib/monitoring/admin-monitoring-client";

const SUPPORT_EMAIL = "support@pranidoctor.com";

type AdminLoginFormProps = {
  platformVersion?: string;
};

export function AdminLoginForm({
  platformVersion = "0.1.0",
}: AdminLoginFormProps) {
  const { lang, pick } = useAdminI18n();
  const searchParams = useSearchParams();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showRememberHelper, setShowRememberHelper] = useState(false);
  /** The error code, not its text, so the message follows the language switch. */
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const error = errorCode ? pick(adminLoginErrorBn(errorCode), adminLoginErrorEn(errorCode)) : null;
  const [clearedReason, setClearedReason] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const reason = searchParams.get("reason");
  const redirectNotice = useMemo(
    () => adminLoginRedirectMessage(reason, lang),
    [reason, lang],
  );
  const notice = clearedReason === reason ? null : redirectNotice;

  useEffect(() => {
    const saved = loadRememberedIdentifier();
    if (!saved) return;
    setIdentifier(saved);
    setRemember(true);
    setShowRememberHelper(true);
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorCode(null);
    setClearedReason(reason);
    setLoading(true);
    try {
      const trimmed = identifier.trim();
      const payload: { password: string; email?: string; identifier?: string } = {
        password,
      };
      if (trimmed.includes("@")) {
        payload.email = trimmed;
      } else {
        payload.identifier = trimmed;
      }

      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      let body: unknown;
      try {
        body = await res.json();
      } catch {
        setErrorCode("server_error");
        return;
      }

      const parsed = body as
        | { ok: true; data: { user: unknown } }
        | { ok: false; error: { code: string; message: string } };

      if (!parsed || typeof parsed !== "object" || !("ok" in parsed)) {
        setErrorCode("server_error");
        return;
      }

      if (!parsed.ok) {
        const code = parsed.error.code;
        trackAdminAuthEvent(AdminMonitoringEvent.AUTH_LOGIN_FAILURE, {
          reason: code,
          status: res.status,
        });
        setErrorCode(code);
        return;
      }

      trackAdminAuthEvent(AdminMonitoringEvent.AUTH_LOGIN_SUCCESS);

      if (remember && trimmed) {
        saveRememberedIdentifier(trimmed);
      } else {
        clearRememberedIdentifier();
        setShowRememberHelper(false);
      }

      const next = searchParams.get("next");
      window.location.assign(getSafeAdminNextPath(next));
    } catch (err) {
      if (err instanceof AdminAuthError) {
        trackAdminAuthEvent(AdminMonitoringEvent.AUTH_LOGIN_FAILURE, {
          reason: err.code,
        });
        setErrorCode(err.code);
      } else {
        trackAdminAuthEvent(AdminMonitoringEvent.AUTH_LOGIN_FAILURE, {
          reason: "network",
        });
        setErrorCode("server_error");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h1 className="pd-lk-title">{pick("সাইন ইন", "Sign In")}</h1>
      <p className="pd-lk-sub">
        {pick(
          "অ্যাডমিন প্যানেলে ঢুকতে ইমেইল বা মোবাইল নম্বর ও পাসওয়ার্ড দিন।",
          "Enter your email or mobile number and password to access the admin panel.",
        )}
      </p>

      <form onSubmit={onSubmit}>
        <div className="pd-lk-field">
          <label htmlFor="pd-login-identifier" className="pd-lk-label">
            {pick("ইমেইল বা মোবাইল নম্বর", "Email or mobile number")}
          </label>
          <input
            id="pd-login-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            required
            className="pd-lk-input"
            placeholder={pick("ইমেইল বা মোবাইল নম্বর লিখুন", "Enter your email or mobile number")}
            value={identifier}
            onChange={(ev) => setIdentifier(ev.target.value)}
            aria-invalid={Boolean(error)}
          />
        </div>

        <div className="pd-lk-field">
          <div className="pd-lk-label-row">
            <label htmlFor="pd-login-password" className="pd-lk-label">
              {pick("পাসওয়ার্ড", "Password")}
            </label>
            <Link href={`mailto:${SUPPORT_EMAIL}?subject=Admin%20password%20reset%20request`} className="pd-lk-reset">
              {pick("পাসওয়ার্ড রিসেট", "Reset password")}
            </Link>
          </div>
          <div className="pd-lk-password">
            <input
              id="pd-login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              minLength={1}
              className="pd-lk-input"
              placeholder={pick("পাসওয়ার্ড লিখুন", "Enter your password")}
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              aria-invalid={Boolean(error)}
            />
            <button
              type="button"
              className="pd-lk-eye"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? pick("পাসওয়ার্ড লুকান", "Hide password") : pick("পাসওয়ার্ড দেখান", "Show password")}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          </div>
        </div>

        <div className="pd-lk-field">
          <label className="pd-lk-check">
            <input
              type="checkbox"
              name="remember"
              checked={remember}
              onChange={(ev) => setRemember(ev.target.checked)}
            />
            {pick("আমাকে মনে রাখুন", "Remember me")}
          </label>
          {showRememberHelper ? (
            <p className="pd-lk-hint">
              {pick(
                "শুধু ইমেইল বা মোবাইল নম্বর মনে রাখা হয়, পাসওয়ার্ড নয়।",
                "Only your email or mobile number is remembered, never the password.",
              )}
            </p>
          ) : null}
        </div>

        <Toaster position="top-right" richColors closeButton theme="system" />
        {notice && <AdminToastNotice message={notice} kind="warning" onDismiss={() => setClearedReason(reason)} />}
        {error && <AdminToastNotice message={error} kind="error" onDismiss={() => setErrorCode(null)} />}

        <button type="submit" disabled={loading} className="pd-lk-submit">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
          {loading ? pick("সাইন ইন হচ্ছে…", "Signing in…") : pick("সাইন ইন", "Sign In")}
        </button>
      </form>

      <p className="pd-lk-foot">
        {pick("অ্যাক্সেস দরকার?", "Need access?")}{" "}
        <Link href={`mailto:${SUPPORT_EMAIL}?subject=Admin%20access%20request`}>
          {pick("অ্যাডমিনের সঙ্গে যোগাযোগ করুন", "Contact the administrator")}
        </Link>
      </p>
      <p className="pd-lk-meta">
        {pick("সংরক্ষিত এলাকা, সাইন ইনের চেষ্টা নজরে রাখা হয়।", "Restricted area. Sign-in attempts are monitored.")} · v{platformVersion}
      </p>
    </>
  );
}

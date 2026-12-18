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
import { AdminMonitoringEvent } from "@/lib/monitoring/admin-events";
import { trackAdminAuthEvent } from "@/lib/monitoring/admin-monitoring-client";

const SUPPORT_EMAIL = "support@pranidoctor.com";

type AdminLoginFormProps = {
  platformVersion?: string;
};

export function AdminLoginForm({
  platformVersion = "0.1.0",
}: AdminLoginFormProps) {
  const searchParams = useSearchParams();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showRememberHelper, setShowRememberHelper] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clearedReason, setClearedReason] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const reason = searchParams.get("reason");
  const redirectNotice = useMemo(
    () => adminLoginRedirectMessage(reason),
    [reason],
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
    setError(null);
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
        setError(`${adminLoginErrorEn("server_error")} — ${adminLoginErrorBn("server_error")}`);
        return;
      }

      const parsed = body as
        | { ok: true; data: { user: unknown } }
        | { ok: false; error: { code: string; message: string } };

      if (!parsed || typeof parsed !== "object" || !("ok" in parsed)) {
        setError(`${adminLoginErrorEn("server_error")} — ${adminLoginErrorBn("server_error")}`);
        return;
      }

      if (!parsed.ok) {
        const code = parsed.error.code;
        trackAdminAuthEvent(AdminMonitoringEvent.AUTH_LOGIN_FAILURE, {
          reason: code,
          status: res.status,
        });
        setError(`${adminLoginErrorEn(code)} — ${adminLoginErrorBn(code)}`);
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
        setError(`${adminLoginErrorEn(err.code)} — ${adminLoginErrorBn(err.code)}`);
      } else {
        trackAdminAuthEvent(AdminMonitoringEvent.AUTH_LOGIN_FAILURE, {
          reason: "network",
        });
        setError(`${adminLoginErrorEn("server_error")} — ${adminLoginErrorBn("server_error")}`);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="pd-lk-auth-form">
      <h2 className="pd-lk-auth-title">Sign In</h2>
      <p className="pd-lk-auth-sub">
        Enter your admin email or mobile number and password to access the admin panel.
      </p>
      <p className="pd-lk-auth-sub-bn" lang="bn">
        অ্যাডমিন প্যানেলে ঢুকতে ইমেইল/মোবাইল নম্বর ও পাসওয়ার্ড দিন।
      </p>

      <form onSubmit={onSubmit} className="pd-lk-auth-fields">
        <div className="pd-lk-field">
          <label htmlFor="pd-login-identifier" className="pd-lk-label">
            Email or phone <span lang="bn">/ ইমেইল বা ফোন</span>
          </label>
          <input
            id="pd-login-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            required
            className="pd-lk-input"
            placeholder="Enter your email or phone"
            value={identifier}
            onChange={(ev) => setIdentifier(ev.target.value)}
            aria-invalid={Boolean(error)}
          />
        </div>

        <div className="pd-lk-field">
          <div className="pd-lk-label-row">
            <label htmlFor="pd-login-password" className="pd-lk-label">
              Password <span lang="bn">/ পাসওয়ার্ড</span>
            </label>
            <Link
              href={`mailto:${SUPPORT_EMAIL}?subject=Admin%20password%20reset%20request`}
              className="pd-lk-link-muted"
            >
              Reset password
            </Link>
          </div>
          <div className="pd-lk-input-wrap">
            <input
              id="pd-login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              minLength={1}
              className="pd-lk-input pd-lk-input-pw"
              placeholder="Enter your password"
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              aria-invalid={Boolean(error)}
            />
            <button
              type="button"
              className="pd-lk-eye"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          </div>
        </div>

        <label className="pd-lk-check">
          <input
            type="checkbox"
            name="remember"
            checked={remember}
            onChange={(ev) => setRemember(ev.target.checked)}
          />
          <span>
            Remember me <span lang="bn">/ মনে রাখুন</span>
          </span>
        </label>
        {showRememberHelper ? (
          <p className="pd-lk-hint" lang="bn">
            শুধু ইমেইল/ফোন সংরক্ষিত — পাসওয়ার্ড নয়। সেশন ৭ দিন পর্যন্ত সক্রিয় থাকতে পারে।
          </p>
        ) : null}

        <Toaster position="top-right" richColors closeButton theme="system" />
        {notice && <AdminToastNotice message={notice} kind="warning" onDismiss={() => setClearedReason(reason)} />}
        {error && <AdminToastNotice message={error} kind="error" onDismiss={() => setError(null)} />}

        <button type="submit" disabled={loading} className="pd-lk-btn-primary">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              <span>Signing in… / লগ ইন হচ্ছে…</span>
            </>
          ) : (
            "Sign In / প্রবেশ করুন"
          )}
        </button>
      </form>

      <p className="pd-lk-auth-foot">
        Need access?{" "}
        <Link
          href={`mailto:${SUPPORT_EMAIL}?subject=Admin%20access%20request`}
          className="pd-lk-link-strong"
        >
          Contact Administrator
        </Link>
      </p>
      <p className="pd-lk-auth-meta">
        Restricted area — sign-in attempts are monitored. · v{platformVersion}
      </p>
    </div>
  );
}

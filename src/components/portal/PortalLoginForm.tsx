"use client";

import Link from "next/link";
import { useState } from "react";

import { AdminLanguageProvider, useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminLang } from "@/lib/admin-i18n/messages";
import { post } from "@/lib/portal/api";

import { PortalAuthError, PortalAuthField, PortalAuthScreen, PortalAuthSubmit } from "./PortalAuthScreen";

/**
 * Sign-in is the first screen of the portal and the one a first-time visitor sees, so it is bilingual: the cookie from
 * a previous visit (or the admin panel) picks the language, and the switch on the screen changes it.
 */
function LoginFormBody() {
  const { t, pick } = useAdminI18n();
  const [step, setStep] = useState<"password" | "otp">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await post("auth/login", { email, password });
    setBusy(false);
    if (r.ok) setStep("otp");
    else setMsg(r.message);
  }
  async function submitOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await post("auth/verify-otp", { code });
    setBusy(false);
    if (r.ok) window.location.href = "/portal";
    else setMsg(r.message);
  }
  async function resend() {
    setMsg(null);
    setResent(false);
    const r = await post("auth/resend-otp");
    if (r.ok) setResent(true);
    else setMsg(r.message);
  }

  if (step === "otp") {
    return (
      <PortalAuthScreen
        title={t("portal.login.otpLabel")}
        body={
          <>
            {t("portal.login.otpBody")} <strong>{email}</strong>
          </>
        }
      >
        <form onSubmit={submitOtp}>
          <div className="pd-lk-field">
            <label className="pd-lk-label" htmlFor="portal-otp">
              {t("portal.login.otpLabel")}
            </label>
            <input
              id="portal-otp"
              className="pd-lk-input pd-lk-code"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <PortalAuthError>{msg}</PortalAuthError>
          {resent ? (
            <p role="status" className="pd-lk-sub">
              {pick("নতুন কোড পাঠানো হয়েছে।", "A new code has been sent.")}
            </p>
          ) : null}
          <PortalAuthSubmit busy={busy} disabled={code.length !== 6}>
            {busy ? t("portal.login.verifying") : t("portal.login.verify")}
          </PortalAuthSubmit>
        </form>
        <div className="pd-lk-links">
          <button type="button" className="pd-lk-link" onClick={() => void resend()}>
            {t("portal.login.resend")}
          </button>
          <button
            type="button"
            className="pd-lk-link"
            onClick={() => {
              setStep("password");
              setCode("");
              setMsg(null);
              setResent(false);
            }}
          >
            {pick("অন্য অ্যাকাউন্ট ব্যবহার করুন", "Use another account")}
          </button>
        </div>
      </PortalAuthScreen>
    );
  }

  return (
    <PortalAuthScreen title={t("portal.login.title")} body={t("portal.login.subtitle")}>
      <form onSubmit={submitPassword}>
        <PortalAuthField
          label={t("portal.login.email")}
          type="email"
          name="email"
          required
          autoComplete="username"
          placeholder={pick("আপনার ইমেইল লিখুন", "Enter your email")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PortalAuthField
          label={t("portal.login.password")}
          type="password"
          name="password"
          required
          autoComplete="current-password"
          placeholder={pick("পাসওয়ার্ড লিখুন", "Enter your password")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          action={
            <Link href="/portal/reset-password" className="pd-lk-reset">
              {pick("পাসওয়ার্ড রিসেট", "Reset password")}
            </Link>
          }
        />
        <PortalAuthError>{msg}</PortalAuthError>
        <PortalAuthSubmit busy={busy}>
          {busy ? t("portal.login.signingIn") : t("portal.login.continue")}
        </PortalAuthSubmit>
      </form>
    </PortalAuthScreen>
  );
}

export function PortalLoginForm({ initialLang }: Readonly<{ initialLang: AdminLang }>) {
  return (
    <AdminLanguageProvider initialLang={initialLang}>
      <LoginFormBody />
    </AdminLanguageProvider>
  );
}

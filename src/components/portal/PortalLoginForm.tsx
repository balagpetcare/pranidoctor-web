"use client";

import { useState } from "react";

import { post } from "@/lib/portal/api";

import { usePortalLang } from "./usePortalLang";

export function PortalLoginForm() {
  const { t, toggle } = usePortalLang();
  const [step, setStep] = useState<"password" | "otp">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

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
    const r = await post("auth/resend-otp");
    if (!r.ok) setMsg(r.message);
  }

  return (
    <div className="mx-auto mt-16 w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-zinc-900">{t.brand}</h1>
        <button type="button" onClick={toggle} className="text-xs text-emerald-700 underline">
          {t.lang}
        </button>
      </div>
      {step === "password" ? (
        <form onSubmit={submitPassword} className="space-y-3">
          <label className="block text-sm">
            <span className="text-zinc-700">{t.email}</span>
            <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2" />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-700">{t.password}</span>
            <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2" />
          </label>
          {msg ? <p role="alert" className="text-sm text-red-600">{msg}</p> : null}
          <button disabled={busy} className="w-full rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">{t.signIn}</button>
        </form>
      ) : (
        <form onSubmit={submitOtp} className="space-y-3">
          <p className="text-sm text-zinc-700">{t.otpTitle}</p>
          <input inputMode="numeric" pattern="\d{6}" maxLength={6} required autoFocus autoComplete="one-time-code" aria-label={t.otpCode} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="w-full rounded-md border border-zinc-300 px-3 py-2 text-center text-xl tracking-[0.4em]" />
          {msg ? <p role="alert" className="text-sm text-red-600">{msg}</p> : null}
          <button disabled={busy || code.length !== 6} className="w-full rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">{t.verify}</button>
          <button type="button" onClick={resend} className="w-full text-xs text-emerald-700 underline">{t.resend}</button>
        </form>
      )}
    </div>
  );
}

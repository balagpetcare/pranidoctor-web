"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { post } from "@/lib/portal/api";

import { usePortalLang } from "./usePortalLang";

export function PortalAcceptInviteForm() {
  const { t } = usePortalLang();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await post("auth/accept-invite", { token, password });
    setBusy(false);
    if (r.ok) setDone(true);
    else setMsg(r.message);
  }

  return (
    <div className="mx-auto mt-16 w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <h1 className="mb-4 text-lg font-semibold text-zinc-900">{t.acceptTitle}</h1>
      {done ? (
        <p className="text-sm text-zinc-700">
          {t.accepted} <a className="text-emerald-700 underline" href="/portal/login">{t.signIn}</a>
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm">
            <span className="text-zinc-700">{t.newPassword}</span>
            <input type="password" required minLength={10} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2" />
          </label>
          {msg ? <p role="alert" className="text-sm text-red-600">{msg}</p> : null}
          <button disabled={busy || !token} className="w-full rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">{t.accept}</button>
        </form>
      )}
    </div>
  );
}

"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useState } from "react";

import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";

function newKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "").slice(0, 24) : String(Date.now()) + Math.random().toString(36).slice(2, 10);
}

export function WalletCreditForm() {
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [key, setKey] = useState(newKey);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await readAdminJson(
        await adminFetch("/api/admin/wallet/credit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: phone.trim(), amountBdt: Number(amount), note: note.trim(), requestKey: key }),
        }),
      );
      setMsg("ওয়ালেটে টাকা যোগ হয়েছে");
      setAmount("");
      setNote("");
      setKey(newKey());
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "যোগ করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="ওয়ালেট ক্রেডিট" description="গেটওয়ে চালু না হওয়া পর্যন্ত বা গুডউইল সমন্বয়ে গ্রাহকের ওয়ালেটে টাকা যোগ করুন। প্রতিটি এন্ট্রি লেজারে লেখা থাকে।" />
      <AdminFormSection title="টাকা যোগ করুন" description="ওয়ালেট শুধু খরচের জন্য; উত্তোলন যায় না।">
        <form onSubmit={submit} className="grid max-w-md gap-4">
          <label className="grid gap-1 text-sm">গ্রাহকের ফোন<input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} required /></label>
          <label className="grid gap-1 text-sm">পরিমাণ (টাকা)<input className={input} type="number" min={1} max={100000} value={amount} onChange={(e) => setAmount(e.target.value)} required /></label>
          <label className="grid gap-1 text-sm">কারণ<input className={input} value={note} onChange={(e) => setNote(e.target.value)} minLength={3} required /></label>
          <AdminToastNotice message={msg} kind="info" />
          <button type="submit" disabled={busy} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">যোগ করুন</button>
        </form>
      </AdminFormSection>
    </div>
  );
}

"use client";

import { ArrowLeft } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { CATEGORY_BN, JSON_HEADERS, LIST_HREF } from "./pd-shared";

const input = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm";
const label = "block text-xs font-medium text-[var(--pd-admin-muted)]";

export function PdProductCreate() {
  const from = useSearchParams().get("from") ?? "";
  const [code, setCode] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [category, setCategory] = useState("OTHER");
  const [price, setPrice] = useState("0");
  const [tagline, setTagline] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!/^PD_[A-Z0-9][A-Z0-9_]{1,58}$/.test(c)) return void toast.error("কোড PD_ দিয়ে শুরু হবে; শুধু ইংরেজি বড় হাতের অক্ষর, সংখ্যা ও _ (যেমন PD_VITA_BOOST)।");
    if (!nameBn.trim() || !nameEn.trim()) return void toast.error("বাংলা ও ইংরেজি দুই নামই দিন।");
    const p = Number(price);
    if (!Number.isFinite(p) || p < 0) return void toast.error("দাম সংখ্যায় দিন।");
    setBusy(true);
    try {
      const body: Record<string, unknown> = { reason: from ? `${from} থেকে কপি` : "নতুন পণ্য", code: c, nameBn: nameBn.trim(), nameEn: nameEn.trim(), category, defaultPriceTkPerKg: p };
      if (tagline.trim()) body.taglineBn = tagline.trim();
      if (from) body.duplicateOf = from;
      await readAdminJson(await adminFetch("/api/admin/pd-products", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(body) }));
      toast.success("পণ্য তৈরি হয়েছে — এখন রেসিপি, ধাপ ও খামারি-নির্দেশনা যোগ করুন");
      window.location.assign(`${LIST_HREF}/${encodeURIComponent(c)}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "তৈরি হয়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title={from ? "কপি করে নতুন পণ্য" : "নতুন পণ্য"}
        description={from ? `“${from}”-এর রেসিপি, ধাপ ও খামারি-নির্দেশনা কপি হবে। নতুন পণ্য বন্ধ ও খসড়া অবস্থায় তৈরি হয় এবং ইঞ্জিনের সাথে যুক্ত হয় না।` : "সাধারণ ক্যাটালগ পণ্য। কোড একবার দিলে আর বদলানো যায় না। তৈরির পর বিস্তারিত যোগ করা যাবে।"}
        actions={
          <AdminActionButton href={LIST_HREF} variant="secondary">
            <ArrowLeft className="mr-1 inline size-4" aria-hidden />
            পণ্য তালিকা
          </AdminActionButton>
        }
      />
      <form onSubmit={submit} noValidate className="max-w-3xl">
        <AdminFormSection title="মূল তথ্য">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>কোড (বদলানো যাবে না)<input className={input} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="PD_VITA_BOOST" /></label>
            <label className={label}>
              ক্যাটাগরি
              <select className={input} value={category} onChange={(e) => setCategory(e.target.value)}>
                {Object.entries(CATEGORY_BN).map(([c, l]) => <option key={c} value={c}>{l}</option>)}
              </select>
            </label>
            <label className={label}>নাম (বাংলা)<input className={input} value={nameBn} onChange={(e) => setNameBn(e.target.value)} /></label>
            <label className={label}>নাম (ইংরেজি)<input className={input} value={nameEn} onChange={(e) => setNameEn(e.target.value)} /></label>
            <label className={label}>দাম ৳/কেজি<input className={input} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
            <label className={label}>সংক্ষিপ্ত পরিচিতি (ঐচ্ছিক)<input className={input} value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={200} /></label>
          </div>
        </AdminFormSection>
        <div className="mt-4"><AdminActionButton type="submit" disabled={busy}>{busy ? "তৈরি হচ্ছে…" : "পণ্য তৈরি করুন"}</AdminActionButton></div>
      </form>
    </div>
  );
}

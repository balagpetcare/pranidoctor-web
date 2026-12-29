"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Review = { status: string; requestedScopes: string[]; approvedScopes: string[];
  applicationNote: string; reviewNote: string | null };
type View = { minimum: number; practiceScopes: string[]; options: { key: string; labelBn: string; labelEn: string }[];
  review: Review | null; coverage: { count: number; total: number } };

export function DoctorEmergencyReviewPanel({ doctorId }: { doctorId: string }) {
  const { lang } = useAdminI18n();
  const t = (bn: string, en: string) => lang === "bn" ? bn : en;
  const [view, setView] = useState<View | null>(null);
  const [scopes, setScopes] = useState<string[]>([]);
  const [minimum, setMinimum] = useState(6);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const data = await readAdminJson<View>(await adminFetch(`/api/admin/doctors/${encodeURIComponent(doctorId)}/emergency-review`));
    setView(data); setMinimum(data.minimum); setScopes((data.review?.approvedScopes.length
      ? data.review.approvedScopes : data.review?.requestedScopes ?? []).filter(s => data.practiceScopes.includes(s)));
  }, [doctorId]);
  useEffect(() => { setView(null); setNote(""); setMessage(""); void load().catch(e => setMessage(String(e.message ?? e))); }, [load]);
  async function post(url: string, body: unknown) {
    setBusy(true); setMessage("");
    try {
      await readAdminJson(await adminFetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
      await load(); setNote(""); setMessage(t("পরিবর্তন সংরক্ষিত হয়েছে।", "Changes saved."));
    } catch (e) { setMessage(e instanceof Error ? e.message : t("সংরক্ষণ হয়নি।", "Save failed.")); }
    finally { setBusy(false); }
  }
  const field = "rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2";
  const review = view?.review;
  return <AdminFormSection title={t("জরুরি সেবার অনুমোদন", "Emergency service approval")}
    description={t("প্রতিটি ক্ষেত্রের প্রমাণ ও প্র্যাকটিস অনুমোদন যাচাই করুন।", "Verify the evidence and current practice approvals for each scope.")}>
    {message && <p role="status" className="text-sm">{message}</p>}
    {!view && <p>{t("তথ্য লোড হচ্ছে অথবা পুনরায় চেষ্টা করুন।", "Loading or retry.")} <button onClick={() => void load().catch(e => setMessage(String(e)))}>{t("রিফ্রেশ", "Refresh")}</button></p>}
    {view && <>
      <div className="flex flex-wrap items-center gap-3 py-3">
        <label>{t("সবার জন্য ন্যূনতম ক্ষেত্র", "Global minimum scopes")}{" "}
          <select className={field} value={minimum} onChange={e => setMinimum(Number(e.target.value))}>
            {Array.from({ length: view.coverage.total }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
        <AdminActionButton variant="secondary" disabled={busy || minimum === view.minimum}
          onClick={() => void post("/api/admin/doctor-emergency-policy", { minimum })}>{t("নীতি সংরক্ষণ", "Save policy")}</AdminActionButton>
      </div>
      <p className="text-sm">{t("বর্তমান অনুমোদিত কভারেজ", "Current approved coverage")} · {view.coverage.count}/{view.coverage.total}</p>
      {!review && <p className="py-3">{t("এখনও জরুরি সেবার আবেদন নেই।", "No emergency application yet.")}</p>}
      {review && <>
        <p className="py-2 font-medium">{review.status}</p>
        <p className="whitespace-pre-wrap text-sm">{review.applicationNote}</p>
        {review.reviewNote && <p className="text-sm">{review.reviewNote}</p>}
        <div className="grid gap-2 py-3 sm:grid-cols-2">
          {view.options.filter(o => review.requestedScopes.includes(o.key)).map(o =>
            <label key={o.key} className="flex items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] p-3">
              <input type="checkbox" className="accent-[var(--pd-admin-primary)]" checked={scopes.includes(o.key)} disabled={!view.practiceScopes.includes(o.key)}
                onChange={e => setScopes(old => e.target.checked ? [...old, o.key] : old.filter(s => s !== o.key))} />
              {lang === "bn" ? o.labelBn : o.labelEn}
            </label>)}
        </div>
        <label className="block text-sm">{t("সিদ্ধান্তের কারণ", "Decision reason")}
          <textarea className={field + " mt-2 w-full"} value={note} maxLength={2000} onChange={e => setNote(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2 py-3">
          {(["APPROVE", "CHANGES_REQUESTED", "REJECT"] as const).map((action, i) =>
            <AdminActionButton key={action} variant={action === "APPROVE" ? "success" : action === "REJECT" ? "danger" : "warning"} disabled={busy || note.trim().length < 8 || (action === "APPROVE" && scopes.length < view.minimum)}
              onClick={() => void post(`/api/admin/doctors/${encodeURIComponent(doctorId)}/emergency-review`, { action, scopes, note })}>
              {[t("অনুমোদন", "Approve"), t("সংশোধন চাই", "Request changes"), t("প্রত্যাখ্যান", "Reject")][i]}
            </AdminActionButton>)}
        </div>
      </>}
    </>}
  </AdminFormSection>;
}

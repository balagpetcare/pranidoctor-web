"use client";

import { useCallback, useEffect, useState } from "react";
import { Radio } from "lucide-react";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

type Presence = { adminOnlineAllowed: boolean; adminOnlineOverride: boolean; instantPermission: boolean; online: boolean; active: boolean; ready: boolean; missing: string[] };
type Kind = "DOCTOR" | "AI_TECHNICIAN" | "HEALTH_WORKER";

export function ProviderPresenceControl({ kind, id }: { kind: Kind; id: string }) {
  const { pick } = useAdminI18n();
  const [state, setState] = useState<Presence | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const path = `/api/admin/provider-presence/${kind}/${encodeURIComponent(id)}`;
  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      setState(await readAdminJson<Presence>(await adminFetch(path, { cache: "no-store" })));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load presence.");
    } finally { setBusy(false); }
  }, [path]);
  useEffect(() => { void load(); }, [load]);

  async function update(body: Partial<Pick<Presence, "adminOnlineAllowed" | "online" | "instantPermission">>) {
    setBusy(true);
    setError(null);
    try {
      setState(await readAdminJson<Presence>(await adminFetch(path, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      })));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update presence.");
    } finally { setBusy(false); }
  }
  const missingLabel = (code: string) => {
    if (code.startsWith("DOCUMENT:")) {
      const names: Record<string, [string, string]> = {
        NID_FRONT: ["জাতীয় পরিচয়পত্রের সামনের পাশ", "National ID front"],
        NID_BACK: ["জাতীয় পরিচয়পত্রের পেছনের পাশ", "National ID back"],
        SELFIE: ["সেলফি", "Selfie"],
        BVC_CERTIFICATE: ["বিভিসি নিবন্ধন", "BVC certificate"],
        DEGREE_CERTIFICATE: ["ডিগ্রি সনদ", "Degree certificate"],
      };
      const name = names[code.slice(9)];
      return name ? pick(name[0], name[1]) : pick("প্রয়োজনীয় নথি", "Required document") + " · " + code.slice(9);
    }
    switch (code) {
      case "PROFILE": return pick("পেশাগত প্রোফাইল", "Professional profile");
      case "AREA": return pick("সেবার এলাকা", "Service areas");
      case "SERVICES": return pick("সেবা", "Services");
      case "VERIFICATION": return pick("পেশাগত অনুমোদন", "Provider approval");
      default: return code;
    }
  };
  return <AdminFormSection title={<span className="flex items-center gap-2"><Radio size={18} aria-hidden />{pick("অনলাইন উপস্থিতি", "Online presence")}</span>}
    description={pick("অনলাইন অনুমতি এবং সেবার প্রস্তুতি আলাদাভাবে পরিচালনা করুন।", "Manage online permission and service readiness.")}>
    {error && <div role="alert" className="mb-3 text-sm text-red-600 dark:text-red-400">{error}
      <button type="button" className="ml-2 underline" onClick={() => void load()} disabled={busy}>{pick("আবার চেষ্টা", "Retry")}</button>
    </div>}
    {!state ? <p className="text-sm">{busy ? pick("লোড হচ্ছে…", "Loading…") : pick("তথ্য পাওয়া যায়নি।", "No data available.")}</p> :
      <div className="space-y-4">
        <label className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium">{pick("অনলাইন হওয়ার অনুমতি", "Allow going online")}</span>
          <input type="checkbox" role="switch" checked={state.adminOnlineAllowed} disabled={busy}
            onChange={(e) => void update({ adminOnlineAllowed: e.target.checked })} className="h-5 w-5 accent-[var(--pd-admin-primary)]" />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium">{pick("জরুরি (এখনই) অনুমতি", "INSTANT (now) permission")}</span>
          <input type="checkbox" role="switch" checked={state.instantPermission} disabled={busy}
            onChange={(e) => void update({ instantPermission: e.target.checked })} className="h-5 w-5 accent-[var(--pd-admin-primary)]" />
        </label>
        <p className="text-sm text-[var(--pd-admin-muted)]">{pick(
          "জরুরি অনুমতি ছাড়া ডাক্তার 'এখনই' কলের জন্য দেখা যাবে না; শুধু নির্ধারিত পরামর্শ পাবেন।",
          "Without the INSTANT permission a doctor never appears for \"now\" calls; only scheduled consultations are available.",
        )}</p>
        <p className="text-sm text-[var(--pd-admin-muted)]">{pick(
          "অনুমতি বন্ধ করলে সেবাদাতা আবার অনলাইন হতে পারবেন না। শুধু অফলাইন করলে অনুমতি চালু থাকবে।",
          "Turning permission off prevents the partner from going online again. Setting offline keeps permission enabled.",
        )}</p>
        <p className="text-sm text-[var(--pd-admin-muted)]">{state.ready
          ? pick("প্রোফাইল প্রস্তুত।", "Profile is ready.")
          : pick("প্রোফাইল অসম্পূর্ণ। অ্যাডমিন চাইলে সরাসরি অনলাইন করতে পারেন।", "Profile incomplete. An administrator can explicitly set the provider online.")}</p>
        {state.adminOnlineOverride && <p className="text-sm font-medium">{pick("অ্যাডমিনের মাধ্যমে অনলাইন চালু", "Online set by administrator")}</p>}
        {state.missing.length > 0 && <p className="text-sm text-[var(--pd-admin-muted)]">{state.missing.map(missingLabel).join(" · ")}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <AdminBadge variant={state.online ? "success" : "warning"}>{state.online
            ? state.active ? pick("অনলাইন", "Online") : pick("অনলাইন চালু, অ্যাপের সংযোগ অপেক্ষমান", "Online enabled, awaiting app connection")
            : pick("অফলাইন", "Offline")}</AdminBadge>
          <AdminActionButton disabled={busy} variant={state.online ? "danger" : "success"}
            onClick={() => void update({ online: !state.online })}>
            {state.online ? pick("অফলাইন করুন", "Set offline") : pick("অনলাইন করুন", "Set online")}
          </AdminActionButton>
        </div>
      </div>}
  </AdminFormSection>;
}

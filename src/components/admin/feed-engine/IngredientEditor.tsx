"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { adminToast as toast } from "@/lib/admin/toast";
import { useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import {
  EVIDENCE_BN,
  JSON_HEADERS,
  KLASS_BN,
  LIST_HREF,
  NUTRIENTS,
  PURPOSES,
  numOrUndef,
  useIngredients,
  type AuditEntry,
  type IngredientRow,
  type LimitSet,
} from "./ingredient-shared";

const input = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm";
const label = "block text-xs font-medium text-[var(--pd-admin-muted)]";

const LIMIT_FIELDS: [keyof LimitSet, string][] = [
  ["maxKgPerDay", "সর্বোচ্চ কেজি/দিন"],
  ["maxKgPer100kgBw", "সর্বোচ্চ কেজি/১০০ কেজি ওজন"],
  ["maxPercentDm", "সর্বোচ্চ % (শুষ্ক পদার্থ)"],
  ["minKgPerDay", "ন্যূনতম কেজি/দিন"],
  ["minPercentDm", "ন্যূনতম % (শুষ্ক পদার্থ)"],
];
const toStrings = (l?: LimitSet | null): Record<string, string> =>
  Object.fromEntries(LIMIT_FIELDS.filter(([k]) => l?.[k] !== undefined).map(([k]) => [k, String(l?.[k])]));
function fromStrings(s: Record<string, string>): LimitSet | undefined {
  const out: Record<string, number> = {};
  for (const [k] of LIMIT_FIELDS) {
    const v = numOrUndef(s[k] ?? "");
    if (v !== undefined) out[k] = v;
  }
  return Object.keys(out).length > 0 ? (out as LimitSet) : undefined;
}

function LimitGrid({ value, onChange }: { value: Record<string, string>; onChange: (k: string, v: string) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {LIMIT_FIELDS.map(([k, text]) => (
        <label key={k} className={label}>
          {text}
          <input className={input} type="number" step="any" min="0" value={value[k] ?? ""} onChange={(e) => onChange(k, e.target.value)} />
        </label>
      ))}
    </div>
  );
}

export function IngredientEditor({ code }: Readonly<{ code: string | null }>) {
  const { rows, error, reload } = useIngredients();
  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!rows) return <AdminLoadingState message="লোড হচ্ছে…" />;
  const row = code ? rows.find((r) => r.code === code) : undefined;
  if (code && !row) return <AdminErrorState message={`“${code}” নামে কোনো উপাদান পাওয়া যায়নি।`} onRetry={() => void reload()} />;
  return <EditorForm key={code ?? "new"} row={row ?? null} />;
}

function EditorForm({ row }: Readonly<{ row: IngredientRow | null }>) {
  const router = useRouter();
  const isNew = row === null;
  const isCustom = isNew || row.custom;

  const [code, setCode] = useState(row?.code ?? "");
  const [nameBn, setNameBn] = useState(row?.nameBn ?? "");
  const [nameEn, setNameEn] = useState(row?.nameEn ?? "");
  const [klass, setKlass] = useState(row?.klass ?? "");
  const [status, setStatus] = useState<"ACTIVE" | "DISABLED">(row?.status ?? "ACTIVE");
  const [comp, setComp] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      NUTRIENTS.map(([k]) => {
        const v = row?.composition[k];
        const changed = row && v !== undefined && v !== null && (row.custom || v !== row.baseComposition?.[k]);
        return [k, changed ? String(v) : ""];
      }),
    ),
  );
  const [evidence, setEvidence] = useState(row?.custom || row?.overridden ? (row?.evidence ?? "") : "");
  const [sourceNote, setSourceNote] = useState(row?.sourceNote ?? "");
  const [noteBn, setNoteBn] = useState(row?.noteBn ?? "");
  const [general, setGeneral] = useState<Record<string, string>>(toStrings(row?.limits));
  const [byPurpose, setByPurpose] = useState<Record<string, Record<string, string>>>(() =>
    Object.fromEntries(Object.entries(row?.limits?.byPurpose ?? {}).map(([k, v]) => [k, toStrings(v)])),
  );
  const [price, setPrice] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [audit, setAudit] = useState<AuditEntry[]>([]);

  useEffect(() => {
    if (!row) return;
    let live = true;
    void (async () => {
      try {
        const r = await readAdminJson<{ items: AuditEntry[] }>(await adminFetch(`/api/admin/feed-engine/ingredient-audit?code=${encodeURIComponent(row.code)}`));
        if (live) setAudit(r.items);
      } catch {
        /* the log is optional */
      }
    })();
    return () => {
      live = false;
    };
  }, [row]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const composition: Record<string, number> = {};
      for (const [k] of NUTRIENTS) {
        const v = numOrUndef(comp[k] ?? "");
        if (v !== undefined) composition[k] = v;
      }
      const bp: Record<string, LimitSet> = {};
      for (const [k, v] of Object.entries(byPurpose)) {
        const l = fromStrings(v);
        if (l) bp[k] = l;
      }
      const lim = fromStrings(general);
      const limits = lim || Object.keys(bp).length > 0 ? { ...(lim ?? {}), ...(Object.keys(bp).length > 0 ? { byPurpose: bp } : {}) } : undefined;
      const body = {
        ...(isNew ? { code: code.trim().toUpperCase() } : {}),
        reason: reason.trim(),
        status,
        ...(nameBn.trim() ? { nameBn: nameBn.trim() } : {}),
        ...(nameEn.trim() ? { nameEn: nameEn.trim() } : {}),
        ...(klass ? { klass } : {}),
        ...(Object.keys(composition).length > 0 ? { composition } : {}),
        ...(evidence ? { evidence } : {}),
        ...(sourceNote.trim() ? { sourceNote: sourceNote.trim() } : {}),
        ...(limits ? { limits } : {}),
        ...(noteBn.trim() ? { noteBn: noteBn.trim() } : {}),
        ...(isNew && numOrUndef(price) !== undefined ? { priceTkPerKg: numOrUndef(price) } : {}),
      };
      await readAdminJson(
        await adminFetch(isNew ? "/api/admin/feed-engine/ingredients" : `/api/admin/feed-engine/ingredients/${encodeURIComponent(row.code)}`, {
          method: isNew ? "POST" : "PUT",
          headers: JSON_HEADERS,
          body: JSON.stringify(body),
        }),
      );
      if (!isNew && numOrUndef(price) !== undefined) {
        await readAdminJson(
          await adminFetch("/api/admin/feed-engine/prices", {
            method: "PUT",
            headers: JSON_HEADERS,
            body: JSON.stringify({ ingredientCode: row.code, price: numOrUndef(price) }),
          }),
        );
      }
      toast.success(isNew ? "নতুন উপাদান যোগ হয়েছে" : "সংরক্ষিত হয়েছে (লগে রেকর্ড হয়েছে)");
      router.push(LIST_HREF);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "সংরক্ষণ হয়নি");
      setBusy(false);
    }
  }

  async function revert() {
    if (!row) return;
    if (reason.trim().length < 3) {
      toast.error("আগে নিচের “পরিবর্তনের কারণ” ঘরে কারণ লিখুন।");
      return;
    }
    setBusy(true);
    try {
      await readAdminJson(await adminFetch(`/api/admin/feed-engine/ingredients/${encodeURIComponent(row.code)}?reason=${encodeURIComponent(reason.trim())}`, { method: "DELETE" }));
      toast.success(row.custom ? "উপাদান মুছে ফেলা হয়েছে" : "ডিফল্টে ফেরানো হয়েছে");
      router.push(LIST_HREF);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "হয়নি");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title={isNew ? "নতুন খাদ্য উপাদান" : row.nameBn}
        description={isNew ? "উপাদানের নাম, শ্রেণি, পুষ্টিমান, সীমা ও প্রথম দাম দিন। সংরক্ষণের পর রেশন ইঞ্জিন এটি ব্যবহার করতে পারবে।" : `কোড: ${row.code}${row.custom ? " · নতুন যোগ করা উপাদান" : " · মূল তালিকার উপাদান (বদলালে ওভাররাইড হয়, ডিফল্টে ফেরা যায়)"}`}
        actions={
          <AdminActionButton href={LIST_HREF} variant="secondary">
            <ArrowLeft className="mr-1 inline size-4" aria-hidden />
            তালিকায় ফিরুন
          </AdminActionButton>
        }
      />

      <form onSubmit={save} className="space-y-6">
        <AdminFormSection title="মূল তথ্য">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className={label}>
              কোড (ইংরেজি বড় হাতের অক্ষর, সংখ্যা ও _)
              {isNew ? <input className={input} value={code} onChange={(e) => setCode(e.target.value)} placeholder="যেমন ADM_LENTIL_HUSK" required /> : <div className="py-2 text-sm font-semibold text-[var(--pd-admin-app-fg)]">{row.code}</div>}
            </label>
            <label className={label}>
              নাম (বাংলা)
              <input className={input} value={nameBn} onChange={(e) => setNameBn(e.target.value)} required={isNew} />
            </label>
            <label className={label}>
              নাম (ইংরেজি)
              <input className={input} value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
            </label>
            <label className={label}>
              শ্রেণি{!isCustom ? ` (এখন: ${KLASS_BN[row.effectiveKlass] ?? row.effectiveKlass}; ফাঁকা = এটাই থাকবে)` : ""}
              <select className={input} value={klass} onChange={(e) => setKlass(e.target.value)} required={isNew}>
                <option value="">{isCustom ? "বাছুন" : "অপরিবর্তিত"}</option>
                {Object.entries(KLASS_BN).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>
            <label className={label}>
              অবস্থা
              <select className={input} value={status} onChange={(e) => setStatus(e.target.value as "ACTIVE" | "DISABLED")}>
                <option value="ACTIVE">চালু</option>
                <option value="DISABLED">বন্ধ (ইঞ্জিন ব্যবহার করবে না)</option>
              </select>
            </label>
            <label className={label}>
              অ্যাডমিনদের জন্য সতর্কতা নোট
              <input className={input} value={noteBn} onChange={(e) => setNoteBn(e.target.value)} placeholder="যেমন: ইউরিয়া-শোধিত, ২ কেজির বেশি নয়" />
            </label>
          </div>
        </AdminFormSection>

        <AdminFormSection title="পুষ্টিমান" description={`শুষ্ক পদার্থের (DM) ভিত্তিতে।${!isCustom ? " শুধু যেটা বদলাতে চান সেটা লিখুন; ফাঁকা ঘরে ডিফল্ট মান থাকবে (ঘরে হালকা করে দেখানো আছে)।" : ""}`}>
          <div className="grid gap-3 sm:grid-cols-4">
            {NUTRIENTS.map(([k, text]) => (
              <label key={k} className={label}>
                {text}
                <input
                  className={input}
                  type="number"
                  step="any"
                  min="0"
                  value={comp[k] ?? ""}
                  onChange={(e) => setComp((s) => ({ ...s, [k]: e.target.value }))}
                  required={isNew && k === "dmPercent"}
                  placeholder={row?.baseComposition?.[k] !== undefined && row.baseComposition[k] !== null ? `ডিফল্ট ${row.baseComposition[k]}` : ""}
                />
              </label>
            ))}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className={label}>
              প্রমাণের স্তর (পুষ্টিমান দিলে বাধ্যতামূলক)
              <select className={input} value={evidence} onChange={(e) => setEvidence(e.target.value)}>
                <option value="">—</option>
                {(["VERIFIED", "PROXY", "ESTIMATE"] as const).map((k) => (
                  <option key={k} value={k}>{EVIDENCE_BN[k]}</option>
                ))}
              </select>
            </label>
            <label className={`${label} sm:col-span-2`}>
              উৎস (কোথা থেকে মান নিলেন)
              <input className={input} value={sourceNote} onChange={(e) => setSourceNote(e.target.value)} placeholder="যেমন: ল্যাব রিপোর্ট নভেম্বর ২০২৬, Feedipedia, ব্যাগের লেবেল" />
            </label>
          </div>
        </AdminFormSection>

        <AdminFormSection title="সীমা — ইঞ্জিন এর বেশি/কম দেবে না" description="প্রতি প্রাণী, প্রতিদিন; কেজি মানে কাঁচা অবস্থার ওজন। একাধিক সীমা দিলে সবচেয়ে কড়াটা মানা হয়।">
          <LimitGrid value={general} onChange={(k, v) => setGeneral((s) => ({ ...s, [k]: v }))} />
          <div className="mt-4 text-sm font-medium">উদ্দেশ্য অনুযায়ী আলাদা সীমা (ঐচ্ছিক)</div>
          <div className="mt-2 space-y-2">
            {PURPOSES.map(([k, text]) => (
              <div key={k} className="rounded-lg border border-[var(--pd-admin-border)] p-3">
                <div className="mb-2 text-xs font-semibold">{text}</div>
                <LimitGrid value={byPurpose[k] ?? {}} onChange={(lk, v) => setByPurpose((s) => ({ ...s, [k]: { ...(s[k] ?? {}), [lk]: v } }))} />
              </div>
            ))}
          </div>
        </AdminFormSection>

        <AdminFormSection title="দাম" description="সারা দেশের মূল দাম। অঞ্চলভিত্তিক দামের জন্য “মূল দাম তালিকা” পেজ ব্যবহার করুন।">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className={label}>
              {isNew ? "প্রথম দাম ৳/কেজি (ঐচ্ছিক)" : "নতুন দাম ৳/কেজি (ঐচ্ছিক)"}
              <input className={input} type="number" step="0.01" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder={row?.price ? `বর্তমান ${row.price.priceBdtPerKg}` : ""} />
            </label>
            {row?.price ? (
              <div className="self-end pb-2 text-xs text-[var(--pd-admin-muted)]">
                বর্তমান: ৳{row.price.priceBdtPerKg}/কেজি · নিশ্চিত {new Date(row.price.confirmedAt).toLocaleDateString("bn-BD")} {row.price.stale ? <AdminBadge variant="warning">পুরোনো</AdminBadge> : null}
              </div>
            ) : null}
          </div>
        </AdminFormSection>

        <AdminFormSection title="সংরক্ষণ">
          <label className={label}>
            পরিবর্তনের কারণ (বাধ্যতামূলক)
            <input className={input} value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} placeholder="কেন বদলাচ্ছেন" />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <AdminActionButton type="submit" disabled={busy}>সংরক্ষণ করুন</AdminActionButton>
            <AdminActionButton href={LIST_HREF} variant="secondary">বাতিল</AdminActionButton>
            {row && (row.overridden || row.custom) ? (
              <AdminActionButton type="button" variant="danger" disabled={busy} onClick={() => void revert()}>
                {row.custom ? "উপাদান মুছুন" : "ডিফল্টে ফিরুন"}
              </AdminActionButton>
            ) : null}
          </div>
        </AdminFormSection>
      </form>

      {audit.length > 0 ? (
        <AdminFormSection title="এই উপাদানের পরিবর্তনের লগ">
          <AdminTable
            headers={["সময়", "পরিবর্তন", "কারণ"]}
            rows={audit.slice(0, 20).map((a) => [new Date(a.at).toLocaleString("bn-BD"), a.change, a.reason])}
          />
        </AdminFormSection>
      ) : null}
    </div>
  );
}

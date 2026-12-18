"use client";

import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";

import { ArrowLeft, ClipboardList, Copy, Factory, FlaskConical, History, ImageIcon, Info, Plus, Scale, ShieldCheck, Trash2, Wheat, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { PdProductMedia } from "./PdProductMedia";
import { StatusBadge, VetBadge } from "./PdProductsAdmin";
import {
  ACTION_BN,
  AUDIT_HREF,
  EVIDENCE_BN,
  JSON_HEADERS,
  KIND_BN,
  LIST_HREF,
  PRICES_HREF,
  USE_BN,
  fmt,
  fmtDate,
  usePdAudit,
  CATEGORY_BN,
  NEW_HREF,
  usePdProduct,
  type PdItem,
} from "./pd-shared";

const input = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm";
const label = "block text-xs font-medium text-[var(--pd-admin-muted)]";
const area = `${input} min-h-[7rem] leading-relaxed`;

const lines = (s: string): string[] => s.split("\n").map((x) => x.trim()).filter((x) => x.length > 0);
const joinLines = (a: readonly string[]): string => a.join("\n");
const num = (s: string): number => (s.trim() === "" ? Number.NaN : Number(s));

type SectionId = "basic" | "media" | "nutrition" | "dose" | "recipe" | "steps" | "farmer" | "approval" | "log";
const NAV: { id: SectionId; label: string; hint: string; icon: LucideIcon }[] = [
  { id: "basic", label: "মূল তথ্য", hint: "নাম, অবস্থা, প্যাক সাইজ", icon: Info },
  { id: "media", label: "ছবি ও ভিডিও", hint: "ছবি, ভিডিও, COA/লিফলেট", icon: ImageIcon },
  { id: "nutrition", label: "পুষ্টিমান ও দাম", hint: "Ca, P, DM, উৎস, ডিফল্ট দাম", icon: FlaskConical },
  { id: "dose", label: "ডোজ", hint: "ওজন/দুধ অনুযায়ী মাত্রা", icon: Scale },
  { id: "recipe", label: "রেসিপি ও খরচ", hint: "১ কেজিতে কী কত গ্রাম", icon: ClipboardList },
  { id: "steps", label: "উৎপাদনের ধাপ", hint: "কীভাবে বানানো হয়", icon: Factory },
  { id: "farmer", label: "খামারির নির্দেশনা", hint: "খাওয়ানো, ঘরে বানানো, সতর্কতা", icon: Wheat },
  { id: "approval", label: "ভেট অনুমোদন", hint: "যাচাই ও ডিফল্টে ফেরা", icon: ShieldCheck },
  { id: "log", label: "পরিবর্তনের লগ", hint: "কে, কখন, কেন", icon: History },
];
/** One section's content. Kept mounted (just hidden) so unsaved typing survives a switch between sections. */
function Pane({ id, active, children }: Readonly<{ id: SectionId; active: SectionId; children: React.ReactNode }>) {
  return <div hidden={active !== id} className={active === id ? "space-y-6" : "hidden"}>{children}</div>;
}
const readHash = (): SectionId => {
  if (typeof window === "undefined") return "basic";
  const h = window.location.hash.replace("#", "");
  return NAV.find((n) => n.id === h)?.id ?? "basic";
};

type RecipeRow = { id: string; nameBn: string; grams: string; price: string; purposeBn: string; carrier: boolean };

export function PdProductEditor({ code }: Readonly<{ code: string }>) {
  const { item, error, reload } = usePdProduct(code);
  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!item) return <AdminLoadingState message="লোড হচ্ছে…" />;
  // Re-mount the form after every saved version so it always shows what is really stored.
  return <EditorForm key={`${item.code}-${item.revision}-${item.vetStatus}-${item.archived}`} item={item} onSaved={reload} />;
}

function EditorForm({ item, onSaved }: Readonly<{ item: PdItem; onSaved: () => Promise<void> }>) {
  const audit = usePdAudit(item.code);
  const isGuru = item.code === "PD_FATTENING_GURU";
  const isDudh = item.code === "PD_DUDH_MASTER";

  // মূল তথ্য
  const [nameBn, setNameBn] = useState(item.nameBn);
  const [nameEn, setNameEn] = useState(item.nameEn);
  const [taglineBn, setTaglineBn] = useState(item.taglineBn);
  const [aimBn, setAimBn] = useState(item.aimBn);
  const [status, setStatus] = useState(item.status);
  const [category, setCategory] = useState(item.category);
  const [packs, setPacks] = useState(item.packSizesKg.join(", "));
  const [packPrices, setPackPrices] = useState<Record<string, string>>(
    Object.fromEntries(item.packSizesKg.map((kg) => [String(kg), String(item.packPricesTk[String(kg)] ?? Math.round(item.price.sellTkPerKg * kg))])),
  );
  // পুষ্টিমান
  const [dm, setDm] = useState(String(item.dmPercent));
  const [ca, setCa] = useState(String(item.caPercentAsFed));
  const [p, setP] = useState(String(item.pPercentAsFed));
  const [evidence, setEvidence] = useState(item.evidence ?? "");
  const [sourceNote, setSourceNote] = useState(item.sourceNote ?? "");
  const [defaultPrice, setDefaultPrice] = useState(String(item.defaultPriceTkPerKg));
  // ডোজ
  const [fatt, setFatt] = useState((item.fatteningBands ?? []).map((b) => ({ minKg: String(b.minKg), grams: String(b.gramsPerDay) })));
  const [dairy, setDairy] = useState((item.dairyBands ?? []).map((b) => ({ maxLitres: b.maxLitres === null ? "" : String(b.maxLitres), grams: String(b.gramsPerDay) })));
  const [nonLact, setNonLact] = useState(item.nonLactatingGrams === null ? "" : String(item.nonLactatingGrams));
  // রেসিপি
  const [overhead, setOverhead] = useState(String(item.overheadTkPerKg));
  const [recipe, setRecipe] = useState<RecipeRow[]>(
    item.recipe.map((l) => ({ id: l.id, nameBn: l.nameBn, grams: String(l.gramsPerKg), price: String(l.priceTkPerKg), purposeBn: l.purposeBn, carrier: l.carrier === true })),
  );
  const [steps, setSteps] = useState(joinLines(item.makingStepsBn));
  // খামারি
  const [canMake, setCanMake] = useState(item.farmer.canMakeAtHome);
  const [homeNote, setHomeNote] = useState(item.farmer.homeMakingNoteBn);
  const [homeSteps, setHomeSteps] = useState(joinLines(item.farmer.homeMixStepsBn));
  const [howToFeed, setHowToFeed] = useState(joinLines(item.farmer.howToFeedBn));
  const [storage, setStorage] = useState(item.farmer.storageBn);
  const [cautions, setCautions] = useState(joinLines(item.farmer.cautionsBn));
  // অনুমোদন ও সংরক্ষণ
  const [approve, setApprove] = useState(false);
  const [vetNote, setVetNote] = useState(item.vetNoteBn ?? "");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState<SectionId>(readHash);

  // which sections have unsaved edits (compared with what was loaded)
  const cur: Record<SectionId, string> = {
    basic: JSON.stringify([nameBn, nameEn, taglineBn, aimBn, status, packs, category, packPrices]),
    media: "",
    nutrition: JSON.stringify([dm, ca, p, evidence, sourceNote, defaultPrice]),
    dose: JSON.stringify([fatt, dairy, nonLact]),
    recipe: JSON.stringify([overhead, recipe]),
    steps: JSON.stringify([steps]),
    farmer: JSON.stringify([canMake, homeNote, homeSteps, howToFeed, storage, cautions]),
    approval: JSON.stringify([approve, vetNote]),
    log: "",
  };
  // snapshot of the values when the editor opened (state, so it is safe to read while rendering)
  const [base] = useState(cur);
  const isDirty = (id: SectionId): boolean => cur[id] !== base[id];
  const nav = NAV.filter((n) => item.engineLinked || n.id !== "dose");
  const dirtyCount = nav.filter((n) => isDirty(n.id)).length;
  useEffect(() => {
    if (dirtyCount === 0) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyCount]);
  const go = (id: SectionId) => {
    setActive(id);
    window.history.replaceState(null, "", `#${id}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // live recipe arithmetic (same rule as the server: the carrier fills up to 1000 g)
  const others = recipe.filter((r) => !r.carrier).reduce((s, r) => s + (Number.isFinite(num(r.grams)) ? num(r.grams) : 0), 0);
  const carrierGrams = Math.max(0, 1000 - others);
  const gramsOf = (r: RecipeRow): number => (r.carrier ? carrierGrams : Number.isFinite(num(r.grams)) ? num(r.grams) : 0);
  const costOf = (r: RecipeRow): number => (gramsOf(r) / 1000) * (Number.isFinite(num(r.price)) ? num(r.price) : 0);
  const totalGrams = recipe.reduce((s, r) => s + gramsOf(r), 0);
  const material = recipe.reduce((s, r) => s + costOf(r), 0);
  const overheadN = Number.isFinite(num(overhead)) ? num(overhead) : 0;
  const landed = material + overheadN;
  const sell = item.price.sellTkPerKg;
  const margin = sell - landed;

  const setRow = (i: number, patch: Partial<RecipeRow>) => setRecipe((rows) => rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));

  function buildBody(): Record<string, unknown> | string {
    if (!nameBn.trim() || !nameEn.trim()) return "“মূল তথ্য” অংশে বাংলা ও ইংরেজি নাম দিন।";
    const numbers: [string, string, number][] = [
      ["শুষ্ক পদার্থ", dm, num(dm)],
      ["ক্যালসিয়াম", ca, num(ca)],
      ["ফসফরাস", p, num(p)],
      ["ডিফল্ট দাম", defaultPrice, num(defaultPrice)],
      ["ওভারহেড", overhead, num(overhead)],
    ];
    const badNum = numbers.find(([, , v]) => !Number.isFinite(v));
    if (badNum) return `“${badNum[0]}” ঘরে সংখ্যা দিন।`;
    const packSizes = packs.split(",").map((x) => x.trim()).filter((x) => x !== "").map(Number).filter((x) => Number.isFinite(x));
    if (item.engineLinked && packSizes.length === 0) return "প্যাক সাইজ দিন (যেমন ১, ৩, ৫, ১০, ২০ — ইংরেজি সংখ্যায়, কমা দিয়ে)।";
    const packPricesTk: Record<string, number> = {};
    for (const kg of packSizes) {
      const raw = packPrices[String(kg)]?.trim() ?? "";
      if (raw === "") continue;
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 0) return `${kg} কেজি প্যাকের দাম সঠিক সংখ্যা দিন।`;
      packPricesTk[String(kg)] = value;
    }
    const body: Record<string, unknown> = {
      reason: reason.trim(),
      status,
      category,
      nameBn: nameBn.trim(),
      nameEn: nameEn.trim(),
      taglineBn: taglineBn.trim(),
      aimBn: aimBn.trim(),
      dmPercent: num(dm),
      caPercentAsFed: num(ca),
      pPercentAsFed: num(p),
      defaultPriceTkPerKg: num(defaultPrice),
      overheadTkPerKg: num(overhead),
      packSizesKg: packSizes,
      packPricesTk,
      makingStepsBn: lines(steps),
      farmer: { canMakeAtHome: canMake, homeMakingNoteBn: homeNote.trim(), homeMixStepsBn: lines(homeSteps), howToFeedBn: lines(howToFeed), storageBn: storage.trim(), cautionsBn: lines(cautions) },
    };
    if (evidence) body.evidence = evidence;
    if (sourceNote.trim()) body.sourceNote = sourceNote.trim();

    const recipeOut = [];
    for (const r of recipe) {
      const g = num(r.grams);
      const pr = num(r.price);
      if (!r.nameBn.trim()) return "রেসিপির প্রতিটি লাইনে উপাদানের নাম দিন।";
      if (!Number.isFinite(pr)) return `“${r.nameBn}”-এর দাম সংখ্যায় দিন।`;
      if (!r.carrier && !Number.isFinite(g)) return `“${r.nameBn}”-এর গ্রাম সংখ্যায় দিন।`;
      recipeOut.push({ id: r.id, nameBn: r.nameBn.trim(), gramsPerKg: r.carrier ? 0 : g, priceTkPerKg: pr, purposeBn: r.purposeBn.trim(), ...(r.carrier ? { carrier: true } : {}) });
    }
    body.recipe = recipeOut;

    if (isGuru) {
      const rows = [];
      for (const b of fatt) {
        if (!Number.isFinite(num(b.minKg)) || !Number.isFinite(num(b.grams))) return "ওজন অনুযায়ী ডোজ-তালিকায় সব ঘরে সংখ্যা দিন।";
        rows.push({ minKg: num(b.minKg), gramsPerDay: num(b.grams) });
      }
      body.fatteningBands = rows;
    }
    if (isDudh) {
      const rows = [];
      for (const b of dairy) {
        if (!Number.isFinite(num(b.grams))) return "দুধ অনুযায়ী ডোজ-তালিকায় গ্রাম সংখ্যায় দিন।";
        if (b.maxLitres.trim() !== "" && !Number.isFinite(num(b.maxLitres))) return "লিটার ঘরে সংখ্যা দিন (শেষ সারিতে ফাঁকা রাখুন)।";
        rows.push({ maxLitres: b.maxLitres.trim() === "" ? null : num(b.maxLitres), gramsPerDay: num(b.grams) });
      }
      body.dairyBands = rows;
      if (!Number.isFinite(num(nonLact))) return "শুষ্ক/গর্ভবতী/বকনার ডোজ সংখ্যায় দিন।";
      body.nonLactatingGrams = num(nonLact);
    }
    if (approve) {
      body.approve = true;
      if (vetNote.trim()) body.vetNoteBn = vetNote.trim();
    }
    return body;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (reason.trim().length < 3) {
      toast.error("নিচের “পরিবর্তনের কারণ” ঘরে কারণ লিখুন।");
      return;
    }
    const body = buildBody();
    if (typeof body === "string") {
      toast.error(body);
      return;
    }
    setBusy(true);
    try {
      await readAdminJson(await adminFetch(`/api/admin/pd-products/${encodeURIComponent(item.code)}`, { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify(body) }));
      toast.success(approve ? "সংরক্ষিত ও পশুচিকিৎসকের অনুমোদন রেকর্ড হয়েছে" : "সংরক্ষিত হয়েছে (লগে রেকর্ড হয়েছে)");
      await onSaved();
      await audit.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "সংরক্ষণ হয়নি");
    } finally {
      setBusy(false);
    }
  }

  async function revert() {
    if (reason.trim().length < 3) {
      toast.error("আগে নিচের “পরিবর্তনের কারণ” ঘরে কারণ লিখুন।");
      return;
    }
    setBusy(true);
    try {
      await readAdminJson(await adminFetch(`/api/admin/pd-products/${encodeURIComponent(item.code)}?reason=${encodeURIComponent(reason.trim())}`, { method: "DELETE" }));
      toast.success(item.engineLinked ? "ডিফল্টে ফেরানো হয়েছে" : "আর্কাইভ করা হয়েছে");
      await onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }


  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title={item.nameBn}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>{item.nameEn} · কোড {item.code} (কোড বদলানো যায় না) · {CATEGORY_BN[item.category] ?? item.category}</span>
            {item.archived ? <AdminBadge variant="danger">আর্কাইভ করা</AdminBadge> : null}
            <StatusBadge p={item} />
            <VetBadge p={item} />
            <AdminBadge variant="neutral">{item.revision === 0 ? "ডিফল্ট সংস্করণ" : `সংস্করণ ${fmt(item.revision)}`}</AdminBadge>
          </span>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <AdminActionButton href={`${NEW_HREF}?from=${encodeURIComponent(item.code)}`} variant="secondary">
              <Copy className="mr-1 inline size-4" aria-hidden />
              কপি করে নতুন পণ্য
            </AdminActionButton>
            <AdminActionButton href={LIST_HREF} variant="secondary">
              <ArrowLeft className="mr-1 inline size-4" aria-hidden />
              পণ্য তালিকা
            </AdminActionButton>
          </div>
        }
      />

      {item.vetStatus === "VET_APPROVED" ? (
        <p className="rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-900 dark:border-green-900 dark:bg-green-950/40 dark:text-green-200">
          পশুচিকিৎসকের অনুমোদিত — {fmtDate(item.vetApprovedAt)}{item.vetNoteBn ? ` · ${item.vetNoteBn}` : ""}। পুষ্টিমান, ডোজ বা রেসিপি বদলালে এই অনুমোদন বাতিল হয়ে খসড়া হবে।
        </p>
      ) : (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          এই পণ্যের পুষ্টিমান ও ডোজ এখনো পশুচিকিৎসক যাচাই করেননি (খসড়া)। যাচাই শেষে নিচে “ভেট অনুমোদন” দিন।
        </p>
      )}

      <form onSubmit={save} noValidate className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start">
        <nav aria-label="পণ্যের অংশসমূহ" className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-2 shadow-[var(--pd-admin-card-shadow)] lg:sticky lg:top-4">
          <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {nav.map((n) => {
              const on = active === n.id;
              const Icon = n.icon;
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => go(n.id)}
                    aria-current={on ? "page" : undefined}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${on ? "bg-[var(--pd-admin-primary-soft)] text-[#ff6c2f]" : "text-[var(--pd-admin-app-fg)] hover:bg-[var(--pd-admin-primary-soft)]"}`}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{n.label}</span>
                      <span className="block truncate text-[11px] text-[var(--pd-admin-muted)]">{n.hint}</span>
                    </span>
                    {isDirty(n.id) ? <span title="অসংরক্ষিত পরিবর্তন" className="size-2 shrink-0 rounded-full bg-[#ff6c2f]" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          <Pane id="basic" active={active}>
          <AdminFormSection title="মূল তথ্য" description={`কাদের জন্য: ${USE_BN[item.code] ?? "—"} · ${KIND_BN[item.kind]}`}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>নাম (বাংলা — প্যাকেটে যা ছাপা হবে)<input className={input} value={nameBn} onChange={(e) => setNameBn(e.target.value)} /></label>
            <label className={label}>নাম (ইংরেজি)<input className={input} value={nameEn} onChange={(e) => setNameEn(e.target.value)} /></label>
            <label className={label}>সংক্ষিপ্ত পরিচিতি<input className={input} value={taglineBn} onChange={(e) => setTaglineBn(e.target.value)} maxLength={200} /></label>
            <label className={label}>
              ক্যাটাগরি
              <select className={input} value={category} onChange={(e) => setCategory(e.target.value)}>
                {Object.entries(CATEGORY_BN).map(([c, l]) => (
                  <option key={c} value={c}>{l}</option>
                ))}
              </select>
            </label>
            <label className={label}>
              অবস্থা
              <select className={input} value={status} onChange={(e) => setStatus(e.target.value as "ACTIVE" | "DISABLED")}>
                <option value="ACTIVE">চালু</option>
                <option value="DISABLED">বন্ধ — ফিড ইঞ্জিন কোনো রেশনে যোগ করবে না</option>
              </select>
            </label>
            <label className={`${label} sm:col-span-2`}>উদ্দেশ্য / কী কাজে লাগে<textarea className={area} value={aimBn} onChange={(e) => setAimBn(e.target.value)} maxLength={600} /></label>
            <label className={label}>প্যাক সাইজ (কেজি, কমা দিয়ে)<input className={input} value={packs} onChange={(e) => setPacks(e.target.value)} placeholder="1, 3, 5, 10, 20" /></label>
            <div className="sm:col-span-2 rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface-muted)] p-3">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">প্যাকেটভিত্তিক বিক্রয়মূল্য</p>
                  <p className="text-xs text-[var(--pd-admin-muted)]">প্রতি কেজির দামের বদলে প্রতিটি প্যাকের চূড়ান্ত দাম দিন। খালি রাখলে স্বয়ংক্রিয় হিসাব হবে।</p>
                </div>
                <span className="rounded-full bg-[var(--pd-admin-primary-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--pd-admin-primary)]">ডিসকাউন্টসহ</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {packs.split(",").map((raw) => raw.trim()).filter(Boolean).map((raw) => {
                  const kg = Number(raw);
                  if (!Number.isFinite(kg)) return null;
                  const key = String(kg);
                  return <label key={key} className={label}>{kg} কেজি প্যাক<input className={input} type="number" min="0" step="1" value={packPrices[key] ?? ""} onChange={(e) => setPackPrices((old) => ({ ...old, [key]: e.target.value }))} placeholder={String(Math.round(item.price.sellTkPerKg * kg))} /></label>;
                })}
              </div>
              <p className="mt-2 text-xs text-[var(--pd-admin-muted)]">উদাহরণ: ১ কেজি ৳৩০০ হলে ৫ কেজি ৳১,৩০০ এবং ২০ কেজি ৳৫,২০০ দিতে পারবেন।</p>
            </div>
          </div>
        </AdminFormSection>
        </Pane>
<Pane id="nutrition" active={active}>
          <AdminFormSection title="পুষ্টিমান ও দাম — ইঞ্জিন যা ধরে রেশন বানায়" description="প্যাকেটের (as-fed) ওজনের শতকরা হার। বদলালে “উৎস” ও “প্রমাণের স্তর” দেওয়া বাধ্যতামূলক। প্রকৃত মান সরবরাহকারীর ব্যাচ সার্টিফিকেট (COA) থেকে নিন।">
          <div className="grid gap-3 sm:grid-cols-4">
            <label className={label}>শুষ্ক পদার্থ DM %<input className={input} type="number" step="any" value={dm} onChange={(e) => setDm(e.target.value)} /></label>
            <label className={label}>ক্যালসিয়াম Ca %<input className={input} type="number" step="any" value={ca} onChange={(e) => setCa(e.target.value)} /></label>
            <label className={label}>ফসফরাস P %<input className={input} type="number" step="any" value={p} onChange={(e) => setP(e.target.value)} /></label>
            <label className={label}>ডিফল্ট দাম ৳/কেজি<input className={input} type="number" step="any" value={defaultPrice} onChange={(e) => setDefaultPrice(e.target.value)} /></label>
            <label className={label}>
              প্রমাণের স্তর
              <select className={input} value={evidence} onChange={(e) => setEvidence(e.target.value)}>
                <option value="">—</option>
                {Object.entries(EVIDENCE_BN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className={`${label} sm:col-span-3`}>উৎস (কোথা থেকে মান নিলেন)<input className={input} value={sourceNote} onChange={(e) => setSourceNote(e.target.value)} placeholder="যেমন: সরবরাহকারী COA ব্যাচ #123, নভেম্বর ২০২৬" /></label>
          </div>
          <p className="text-xs text-[var(--pd-admin-muted)]">
            ডিফল্ট দাম শুধু তখন ব্যবহার হয় যখন “মূল দাম তালিকা”য় এই পণ্যের অনুমোদিত দাম নেই (তখন খামারিকে “আনুমানিক” দেখায়)।
            এখন চালু দাম: ৳{fmt(sell)}/কেজি {item.price.estimated ? "(ডিফল্ট)" : "(অ্যাডমিন-নিশ্চিত)"} — <a className="text-[#ff6c2f] hover:underline" href={PRICES_HREF}>দাম বদলাতে মূল দাম তালিকায় যান</a>।
          </p>
        </AdminFormSection>
        </Pane>
<Pane id="dose" active={active}>
          <AdminFormSection title="ডোজ — ইঞ্জিন যে মাত্রা রেশনে বসায়" description={item.kind === "GAP_FILL" ? "এই পণ্যের মাত্রা নির্দিষ্ট নয়: প্রতিটি রেশনের Ca/P ঘাটতি দেখে ফিড ইঞ্জিন নিজে ঠিক করে (সর্বোচ্চ সীমা সহ)। তাই এখানে ডোজ-তালিকা নেই।" : "সারি অনুযায়ী গ্রাম/দিন। ওজন বা দুধ বাড়লে ডোজ কমতে পারে না।"}>
          {isGuru ? (
            <div className="space-y-2">
              <div className="text-sm font-medium">গরুর ওজন অনুযায়ী (এই ওজন থেকে উপরে)</div>
              {fatt.map((b, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                  <label className={label}>ওজন (কেজি) থেকে<input className={input} type="number" step="any" value={b.minKg} onChange={(e) => setFatt((r) => r.map((x, k) => (k === i ? { ...x, minKg: e.target.value } : x)))} /></label>
                  <label className={label}>গ্রাম/দিন<input className={input} type="number" step="any" value={b.grams} onChange={(e) => setFatt((r) => r.map((x, k) => (k === i ? { ...x, grams: e.target.value } : x)))} /></label>
                  <button type="button" aria-label="সারি মুছুন" className="rounded-lg border border-[var(--pd-admin-border)] p-2 hover:border-red-500 hover:text-red-600" onClick={() => setFatt((r) => r.filter((_, k) => k !== i))}><Trash2 className="size-4" /></button>
                </div>
              ))}
              <AdminActionButton variant="secondary" onClick={() => setFatt((r) => [...r, { minKg: "", grams: "" }])}><Plus className="size-4" aria-hidden />সারি যোগ করুন</AdminActionButton>
              <p className="text-xs text-[var(--pd-admin-muted)]">সবচেয়ে কম ওজনের সারির নিচে কোনো গরুকে এই পণ্য দেওয়া হয় না।</p>
            </div>
          ) : null}
          {isDudh ? (
            <div className="space-y-3">
              <div className="space-y-2">
                <div className="text-sm font-medium">দৈনিক দুধ অনুযায়ী (এই লিটার পর্যন্ত)</div>
                {dairy.map((b, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                    <label className={label}>লিটার পর্যন্ত {i === dairy.length - 1 ? "(শেষ সারি: ফাঁকা = এর বেশি সব)" : ""}<input className={input} type="number" step="any" value={b.maxLitres} onChange={(e) => setDairy((r) => r.map((x, k) => (k === i ? { ...x, maxLitres: e.target.value } : x)))} /></label>
                    <label className={label}>গ্রাম/দিন<input className={input} type="number" step="any" value={b.grams} onChange={(e) => setDairy((r) => r.map((x, k) => (k === i ? { ...x, grams: e.target.value } : x)))} /></label>
                    <button type="button" aria-label="সারি মুছুন" className="rounded-lg border border-[var(--pd-admin-border)] p-2 hover:border-red-500 hover:text-red-600" onClick={() => setDairy((r) => r.filter((_, k) => k !== i))}><Trash2 className="size-4" /></button>
                  </div>
                ))}
                <AdminActionButton variant="secondary" onClick={() => setDairy((r) => [...r, { maxLitres: "", grams: "" }])}><Plus className="size-4" aria-hidden />সারি যোগ করুন</AdminActionButton>
              </div>
              <label className={`${label} max-w-xs`}>দুধ ছাড়া / গর্ভবতী গাভী ও বকনা — গ্রাম/দিন<input className={input} type="number" step="any" value={nonLact} onChange={(e) => setNonLact(e.target.value)} /></label>
              <p className="text-xs text-[var(--pd-admin-muted)]">এই পণ্যে ক্যালসিয়াম ১%-এর বেশি রাখা যাবে না, কারণ শুষ্ক/গর্ভবতী গাভীকেও দেওয়া হয় (মিল্ক ফিভারের ঝুঁকি)।</p>
            </div>
          ) : null}
        </AdminFormSection>
        </Pane>
<Pane id="recipe" active={active}>
          <AdminFormSection title="১ কেজির রেসিপি ও খরচ — কী দিয়ে বানানো হয়" description="১ কেজি (১০০০ গ্রাম) তৈরি পণ্যে প্রতিটি উপাদান কত গ্রাম। “বাহক” সারিটি বাকি অংশ পূরণ করে ১০০০ গ্রাম পুরো করে। দামগুলো আনুমানিক — প্রস্তুতকারী/সরবরাহকারীর কোটেশন দিয়ে বদলান।">
          <AdminTable>
            <thead className="bg-[#f9f7f7] dark:bg-zinc-900">
              <tr>
                {["#", "উপাদান", "গ্রাম/কেজি", "দাম ৳/কেজি", "খরচ ৳", "কাজ / উদ্দেশ্য", "বাহক", ""].map((h) => (
                  <th key={h} className="px-3 py-2 text-xs font-semibold text-[var(--pd-admin-muted)]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--pd-admin-border)]">
              {recipe.map((r, i) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 tabular-nums">{fmt(i + 1)}</td>
                  <td className="px-3 py-2"><input className={input} value={r.nameBn} onChange={(e) => setRow(i, { nameBn: e.target.value })} aria-label="উপাদানের নাম" /></td>
                  <td className="px-3 py-2">
                    {r.carrier ? <span className="tabular-nums text-[var(--pd-admin-muted)]">{fmt(carrierGrams, 1)} (বাকি)</span> : <input className={`${input} w-24`} type="number" step="any" value={r.grams} onChange={(e) => setRow(i, { grams: e.target.value })} aria-label="গ্রাম প্রতি কেজি" />}
                  </td>
                  <td className="px-3 py-2"><input className={`${input} w-24`} type="number" step="any" value={r.price} onChange={(e) => setRow(i, { price: e.target.value })} aria-label="দাম প্রতি কেজি" /></td>
                  <td className="px-3 py-2 tabular-nums">{fmt(costOf(r), 2)}</td>
                  <td className="px-3 py-2"><input className={input} value={r.purposeBn} onChange={(e) => setRow(i, { purposeBn: e.target.value })} aria-label="উদ্দেশ্য" /></td>
                  <td className="px-3 py-2 text-center">
                    <input type="checkbox" checked={r.carrier} aria-label="বাহক সারি" onChange={(e) => setRecipe((rows) => rows.map((x, k) => ({ ...x, carrier: k === i ? e.target.checked : e.target.checked ? false : x.carrier })))} />
                  </td>
                  <td className="px-3 py-2"><button type="button" aria-label="সারি মুছুন" className="rounded-lg border border-[var(--pd-admin-border)] p-2 hover:border-red-500 hover:text-red-600" onClick={() => setRecipe((rows) => rows.filter((_, k) => k !== i))}><Trash2 className="size-4" /></button></td>
                </tr>
              ))}
              <tr className="bg-[#f9f7f7] font-semibold dark:bg-zinc-900">
                <td className="px-3 py-2" />
                <td className="px-3 py-2">মোট</td>
                <td className={`px-3 py-2 tabular-nums ${Math.abs(totalGrams - 1000) > 1 ? "text-red-600" : ""}`}>{fmt(totalGrams, 1)}</td>
                <td className="px-3 py-2" />
                <td className="px-3 py-2 tabular-nums">{fmt(material, 2)}</td>
                <td className="px-3 py-2" colSpan={3}>{Math.abs(totalGrams - 1000) > 1 ? "মোট ১০০০ গ্রাম হতে হবে" : "কাঁচামাল খরচ ৳/কেজি"}</td>
              </tr>
            </tbody>
          </AdminTable>
          <AdminActionButton variant="secondary" onClick={() => setRecipe((rows) => [...rows, { id: `line_${Date.now().toString(36)}`, nameBn: "", grams: "", price: "", purposeBn: "", carrier: false }])}><Plus className="size-4" aria-hidden />উপাদান যোগ করুন</AdminActionButton>

          <div className="grid gap-3 sm:grid-cols-4">
            <label className={label}>ওভারহেড ৳/কেজি (প্যাকেজিং, শ্রম, বিদ্যুৎ)<input className={input} type="number" step="any" value={overhead} onChange={(e) => setOverhead(e.target.value)} /></label>
            <div className="rounded-lg bg-[var(--pd-admin-primary-soft)] px-3 py-2"><div className="text-[11px] text-[var(--pd-admin-muted)]">মোট খরচ ৳/কেজি</div><div className="text-base font-semibold tabular-nums">{fmt(landed, 2)}</div></div>
            <div className="rounded-lg bg-[var(--pd-admin-primary-soft)] px-3 py-2"><div className="text-[11px] text-[var(--pd-admin-muted)]">বিক্রয়মূল্য ৳/কেজি {item.price.estimated ? "(ডিফল্ট)" : ""}</div><div className="text-base font-semibold tabular-nums">{fmt(sell)}</div></div>
            <div className="rounded-lg bg-[var(--pd-admin-primary-soft)] px-3 py-2"><div className="text-[11px] text-[var(--pd-admin-muted)]">মার্জিন ৳/কেজি</div><div className={`text-base font-semibold tabular-nums ${margin < 0 ? "text-red-600" : ""}`}>{fmt(margin, 2)} ({sell > 0 ? fmt((margin / sell) * 100, 1) : "০"}%)</div></div>
          </div>
          <p className="text-xs text-[var(--pd-admin-muted)]">ডেলিভারি, মার্কেটিং ও মেয়াদোত্তীর্ণ ক্ষতি এই মার্জিনে ধরা নেই।</p>
        </AdminFormSection>
        </Pane>
<Pane id="steps" active={active}>
          <AdminFormSection title="কীভাবে বানানো হয় — উৎপাদনের ধাপ" description="প্রস্তুতকারক কারখানার জন্য অভ্যন্তরীণ নির্দেশনা। প্রতি লাইনে একটি ধাপ।">
          <textarea className={`${area} min-h-[12rem]`} value={steps} onChange={(e) => setSteps(e.target.value)} aria-label="উৎপাদনের ধাপ" />
        </AdminFormSection>
        </Pane>
<Pane id="farmer" active={active}>
          <AdminFormSection title="খামারির নির্দেশনা — কীভাবে খাওয়াবেন ও (সম্ভব হলে) কীভাবে বানাবেন" description="প্রতি লাইনে একটি পয়েন্ট। এই অংশ খামারির জন্য সহজ ভাষায় লিখুন।">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={canMake} onChange={(e) => setCanMake(e.target.checked)} />
            খামারি নিজে ঘরে এটি বানাতে পারবে
          </label>
          <label className={label}>ঘরে বানানো সম্ভব কি না — ব্যাখ্যা<textarea className={area} value={homeNote} onChange={(e) => setHomeNote(e.target.value)} maxLength={1500} /></label>
          {canMake ? <label className={label}>ঘরে বানানোর ধাপ (প্রতি লাইনে একটি)<textarea className={area} value={homeSteps} onChange={(e) => setHomeSteps(e.target.value)} /></label> : null}
          <label className={label}>কীভাবে খাওয়াবেন (প্রতি লাইনে একটি)<textarea className={area} value={howToFeed} onChange={(e) => setHowToFeed(e.target.value)} /></label>
          <label className={label}>সংরক্ষণ<input className={input} value={storage} onChange={(e) => setStorage(e.target.value)} /></label>
          <label className={label}>সতর্কতা (প্রতি লাইনে একটি)<textarea className={area} value={cautions} onChange={(e) => setCautions(e.target.value)} /></label>
        </AdminFormSection>
        </Pane>
          <Pane id="approval" active={active}>
          <AdminFormSection title="পশুচিকিৎসকের অনুমোদন" description="পুষ্টিমান, ডোজ ও রেসিপি যাচাই করে অনুমোদন দিন। সংরক্ষণ করতে নিচের বারে কারণ লিখে “সংরক্ষণ করুন” চাপুন।">
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={approve} onChange={(e) => setApprove(e.target.checked)} />
              <span>আমি পশুচিকিৎসক হিসেবে এই পণ্যের পুষ্টিমান, ডোজ ও রেসিপি যাচাই করেছি — এই অবস্থাকে “ভেট অনুমোদিত” করুন। (না দিলে পুষ্টিমান/ডোজ/রেসিপি বদলালে পণ্য খসড়া হয়ে যাবে।)</span>
            </label>
            {approve ? <label className={label}>অনুমোদনের নোট (ঐচ্ছিক)<input className={input} value={vetNote} onChange={(e) => setVetNote(e.target.value)} placeholder="যেমন: ফিল্ড ট্রায়াল ও COA দেখে অনুমোদিত" /></label> : null}
          </AdminFormSection>
          {item.engineLinked && item.overridden ? (
            <AdminFormSection title="ডিফল্টে ফেরা" description="এই পণ্যের সব পরিবর্তন মুছে প্রথমের (বিল্ট-ইন) মানে ফিরবে। কারণ নিচের বারে লিখতে হবে। লগে রেকর্ড থাকবে।">
              <AdminActionButton type="button" variant="danger" disabled={busy} onClick={() => void revert()}>ডিফল্টে ফিরুন</AdminActionButton>
            </AdminFormSection>
          ) : null}
          {!item.engineLinked && !item.archived ? (
            <AdminFormSection title="আর্কাইভ" description="পণ্যটি তালিকা থেকে সরবে, ইতিহাস থাকবে; যেকোনো সময় পুনরুদ্ধার করা যায়। কারণ নিচের বারে লিখতে হবে।">
              <AdminActionButton type="button" variant="danger" disabled={busy} onClick={() => void revert()}>আর্কাইভ করুন</AdminActionButton>
            </AdminFormSection>
          ) : null}
        </Pane>
          <Pane id="media" active={active}>
            <PdProductMedia code={item.code} />
          </Pane>
          <Pane id="log" active={active}>
          <AdminFormSection title="এই পণ্যের পরিবর্তনের লগ" description={<a className="text-[#ff6c2f] hover:underline" href={AUDIT_HREF}>সব পণ্যের লগ দেখুন</a>}>
        <AdminToastNotice message={audit.error} kind="error" />
        {audit.items && audit.items.length > 0 ? (
          <AdminTable headers={["সময়", "ধরন", "পরিবর্তন", "কারণ"]} rows={audit.items.slice(0, 20).map((a) => [fmtDate(a.at), ACTION_BN[a.action], a.change, a.reason])} />
        ) : (
          <p className="text-sm text-[var(--pd-admin-muted)]">এখনো কোনো পরিবর্তন নেই।</p>
        )}
      </AdminFormSection>
          </Pane>

          <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-4 py-3 shadow-lg">
            <input className={`${input} min-w-[14rem] flex-1`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="পরিবর্তনের কারণ (বাধ্যতামূলক) — কেন বদলাচ্ছেন" aria-label="পরিবর্তনের কারণ" />
            <span className="text-xs text-[var(--pd-admin-muted)]">{dirtyCount > 0 ? `অসংরক্ষিত: ${fmt(dirtyCount)}টি অংশ` : "কোনো অসংরক্ষিত পরিবর্তন নেই"}</span>
            <AdminActionButton type="submit" disabled={busy || dirtyCount === 0}>সংরক্ষণ করুন</AdminActionButton>
          </div>
        </div>
      </form>
    </div>
  );
}

"use client";

import { format } from "date-fns";
import { ArrowLeft, Layers, Lock, LockOpen, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AREA_TYPE, type AreaType } from "@/lib/domain/area-type-constants";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";
import type { AdminAreaDetail, AdminAreaRow } from "@/types/admin-areas";

import { AreaScopeActionDialog } from "./AreaScopeActionDialog";
import { bnNumber, fetchChildAreas } from "./area-api";
import { areaTypeBn } from "./area-labels";

const AREA_TYPES = [
  AREA_TYPE.DIVISION,
  AREA_TYPE.DISTRICT,
  AREA_TYPE.UPAZILA,
  AREA_TYPE.UNION,
  AREA_TYPE.VILLAGE,
  AREA_TYPE.SERVICE_AREA,
] as const;

/** Parent chain (top-down) that each type requires. */
const PARENT_CHAIN: Record<AreaType, AreaType[]> = {
  DIVISION: [],
  DISTRICT: ["DIVISION"],
  UPAZILA: ["DIVISION", "DISTRICT"],
  UNION: ["DIVISION", "DISTRICT", "UPAZILA"],
  VILLAGE: ["DIVISION", "DISTRICT", "UPAZILA", "UNION"],
  SERVICE_AREA: ["DIVISION", "DISTRICT", "UPAZILA", "UNION", "VILLAGE"],
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const inputCls = (invalid = false) =>
  cn(
    "mt-1 block w-full rounded-lg border bg-[var(--pd-admin-surface)] px-3 py-2 text-sm outline-none",
    "focus:border-[#ff6c2f] focus:ring-2 focus:ring-[#ff6c2f]/25 disabled:bg-[var(--pd-admin-app-bg)] disabled:opacity-70",
    invalid ? "border-red-400" : "border-[var(--pd-admin-border)]",
  );

function slugifyHint(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

type Snapshot = {
  name: string;
  nameBn: string;
  slug: string;
  code: string;
  type: AreaType;
  parentId: string;
  sortOrder: string;
  isActive: boolean;
};

function Field({
  label,
  hint,
  error,
  required,
  children,
}: Readonly<{ label: string; hint?: React.ReactNode; error?: string | null; required?: boolean; children: React.ReactNode }>) {
  return (
    <label className="block text-sm font-medium">
      <span>
        {label}
        {required ? <span className="ml-0.5 text-red-500">*</span> : null}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-red-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs font-normal text-[var(--pd-admin-muted)]">{hint}</span>
      ) : null}
    </label>
  );
}

/** One select in the parent chain; loads the children of the level above. */
function ChainSelect({
  levelType,
  parentOfLevel,
  value,
  onChange,
  disabled,
}: Readonly<{
  levelType: AreaType;
  parentOfLevel: string | null;
  value: string;
  onChange: (id: string) => void;
  disabled: boolean;
}>) {
  const [rows, setRows] = useState<AdminAreaRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (disabled) {
      setRows([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void fetchChildAreas(parentOfLevel, levelType)
      .then((r) => {
        if (!cancelled) setRows(r);
      })
      .catch(() => {
        if (!cancelled) setRows([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [levelType, parentOfLevel, disabled]);

  return (
    <label className="block text-sm font-medium">
      {areaTypeBn(levelType)}
      <select value={value} disabled={disabled || loading} onChange={(e) => onChange(e.target.value)} className={inputCls()}>
        <option value="">{loading ? "লোড হচ্ছে…" : `${areaTypeBn(levelType)} বাছুন`}</option>
        {rows.map((r) => (
          <option key={r.id} value={r.id}>
            {r.nameBn ? `${r.nameBn} · ${r.name}` : r.name}
            {r.isActive ? "" : " (নিষ্ক্রিয়)"}
          </option>
        ))}
      </select>
    </label>
  );
}

export type AreaFormProps = {
  mode: "create" | "edit";
  areaId?: string;
};

export function AreaForm({ mode, areaId }: AreaFormProps) {
  const router = useRouter();
  const [loadingArea, setLoadingArea] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadRetryKey, setLoadRetryKey] = useState(0);
  const [detail, setDetail] = useState<AdminAreaDetail | null>(null);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [name, setName] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [slug, setSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(mode === "edit");
  const [slugTouched, setSlugTouched] = useState(false);
  const [code, setCode] = useState("");
  const [type, setType] = useState<AreaType>(AREA_TYPE.DISTRICT);
  const [chain, setChain] = useState<Partial<Record<AreaType, string>>>({});
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [initial, setInitial] = useState<Snapshot | null>(null);

  const requiredChain = PARENT_CHAIN[type];
  const parentType = requiredChain[requiredChain.length - 1];
  const parentId = parentType ? (chain[parentType] ?? "") : "";

  useEffect(() => {
    if (mode !== "edit" || !areaId) return;
    let cancelled = false;
    void (async () => {
      setLoadingArea(true);
      setLoadError(null);
      try {
        const data = await readAdminJson<AdminAreaDetail>(await adminFetch(`/api/admin/areas/${areaId}`));
        if (cancelled) return;
        const a = data.area;
        const nextChain: Partial<Record<AreaType, string>> = {};
        for (const anc of data.ancestors) nextChain[anc.type] = anc.id;
        setDetail(data);
        setName(a.name);
        setNameBn(a.nameBn ?? "");
        setSlug(a.slug);
        setCode(a.code ?? "");
        setType(a.type);
        setChain(nextChain);
        setSortOrder(String(a.sortOrder));
        setIsActive(a.isActive);
        setInitial({
          name: a.name,
          nameBn: a.nameBn ?? "",
          slug: a.slug,
          code: a.code ?? "",
          type: a.type,
          parentId: a.parentId ?? "",
          sortOrder: String(a.sortOrder),
          isActive: a.isActive,
        });
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : "এলাকা লোড করা যায়নি");
      } finally {
        if (!cancelled) setLoadingArea(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, areaId, loadRetryKey]);

  // Create mode: suggest slug from the English name until the admin edits it by hand.
  useEffect(() => {
    if (mode === "create" && !slugTouched) setSlug(slugifyHint(name));
  }, [mode, name, slugTouched]);

  const dirty = useMemo(() => {
    if (mode === "create") return Boolean(name || nameBn || code || slug);
    if (!initial) return false;
    return (
      initial.name !== name ||
      initial.nameBn !== nameBn ||
      initial.slug !== slug ||
      initial.code !== code ||
      initial.type !== type ||
      initial.parentId !== parentId ||
      initial.sortOrder !== sortOrder ||
      initial.isActive !== isActive
    );
  }, [mode, initial, name, nameBn, slug, code, type, parentId, sortOrder, isActive]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const errors = {
    name: name.trim() ? null : "নাম আবশ্যক",
    slug: !slug.trim() ? "স্লাগ আবশ্যক" : SLUG_RE.test(slug.trim()) ? null : "শুধু ছোট হাতের ইংরেজি অক্ষর, সংখ্যা ও হাইফেন (যেমন gopalganj-sadar)",
    parent: parentType && !parentId ? `${areaTypeBn(parentType)} বাছুন` : null,
    sort: Number.isFinite(Number.parseInt(sortOrder, 10)) ? null : "পূর্ণসংখ্যা দিন",
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const setChainLevel = useCallback(
    (level: AreaType, id: string) => {
      setChain((prev) => {
        const next = { ...prev, [level]: id };
        const order = PARENT_CHAIN.SERVICE_AREA;
        for (const deeper of order.slice(order.indexOf(level as never) + 1)) delete next[deeper];
        return next;
      });
    },
    [],
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setFormError(null);
    if (hasErrors) return;

    const sortParsed = Number.parseInt(sortOrder, 10);
    const nameBnPayload = nameBn.trim() === "" ? null : nameBn.trim();

    setSaving(true);
    try {
      if (mode === "create") {
        await readAdminJson<{ area: AdminAreaRow }>(
          await adminFetch("/api/admin/areas", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: name.trim(),
              ...(nameBnPayload === null ? {} : { nameBn: nameBnPayload }),
              slug: slug.trim(),
              ...(code.trim() === "" ? {} : { code: code.trim() }),
              type,
              parentId: parentId === "" ? null : parentId,
              sortOrder: sortParsed,
            }),
          }),
        );
        toast.success("এলাকা তৈরি হয়েছে");
      } else if (areaId) {
        await readAdminJson<{ area: AdminAreaRow }>(
          await adminFetch(`/api/admin/areas/${areaId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: name.trim(),
              nameBn: nameBnPayload,
              slug: slug.trim(),
              code: code.trim() === "" ? null : code.trim(),
              type,
              parentId: parentId === "" ? null : parentId,
              sortOrder: sortParsed,
              isActive,
            }),
          }),
        );
        toast.success("পরিবর্তন সংরক্ষিত হয়েছে");
      }
      setInitial(null);
      router.push("/admin/areas");
      router.refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "সংরক্ষণ ব্যর্থ হয়েছে");
    } finally {
      setSaving(false);
    }
  }

  if (loadingArea) return <AdminLoadingState message="এলাকার তথ্য লোড হচ্ছে…" />;

  if (mode === "edit" && loadError) {
    return (
      <div className="space-y-4">
        <AdminErrorState message={loadError} onRetry={() => setLoadRetryKey((k) => k + 1)} />
        <AdminActionButton href="/admin/areas" variant="secondary">
          ← এলাকা তালিকা
        </AdminActionButton>
      </div>
    );
  }

  const area = detail?.area;
  const pathLabel = [...(detail?.ancestors ?? []).map((a) => a.nameBn ?? a.name), nameBn || name || "…"].join("  ›  ");

  return (
    <form onSubmit={(ev) => void onSubmit(ev)} className="space-y-6" lang="bn" noValidate>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href="/admin/areas" className="inline-flex items-center gap-1.5 text-sm text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]">
            <ArrowLeft className="h-4 w-4" aria-hidden /> এলাকা তালিকা
          </Link>
          <h1 className="pd-admin-page-title mt-2 flex flex-wrap items-center gap-3">
            {mode === "create" ? "নতুন এলাকা" : (nameBn || name || "এলাকা সম্পাদনা")}
            {mode === "edit" && area ? (
              <>
                <AdminBadge variant="neutral">{areaTypeBn(area.type)}</AdminBadge>
                <AdminBadge variant={isActive ? "success" : "neutral"}>{isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}</AdminBadge>
              </>
            ) : null}
          </h1>
          <p className="pd-admin-page-description mt-1">
            {mode === "create"
              ? "বিভাগ, জেলা, উপজেলা, ইউনিয়ন, গ্রাম বা সার্ভিস এরিয়া যোগ করুন। ওপরের স্তর বেছে নিলে প্যারেন্ট ঠিক হবে।"
              : pathLabel}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dirty ? <span className="pd-larkon-pill" data-tone="red">অসংরক্ষিত পরিবর্তন</span> : null}
          <AdminActionButton href="/admin/areas" variant="secondary">
            বাতিল
          </AdminActionButton>
          <AdminActionButton type="submit" variant="primary" disabled={saving || (mode === "edit" && !dirty)}>
            <Save className="h-4 w-4" aria-hidden />
            {saving ? "সংরক্ষণ…" : mode === "create" ? "এলাকা তৈরি" : "পরিবর্তন সংরক্ষণ"}
          </AdminActionButton>
        </div>
      </div>

      {formError ? <AdminErrorState title="সংরক্ষণ ব্যর্থ" message={formError} /> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        {/* Main column */}
        <div className="space-y-6">
          <section className="pd-larkon-panel">
            <div className="pd-larkon-panel-head">
              <h2>নাম ও শনাক্তকরণ</h2>
            </div>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="নাম (ইংরেজি)" required error={submitted ? errors.name : null}>
                  <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls(submitted && !!errors.name)} placeholder="যেমন Gopalganj Sadar" />
                </Field>
                <Field label="নাম (বাংলা)" hint="ঐচ্ছিক — তালিকায় বাংলা নাম আগে দেখায়">
                  <input value={nameBn} onChange={(e) => setNameBn(e.target.value)} className={inputCls()} placeholder="যেমন গোপালগঞ্জ সদর" />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="স্লাগ (URL আইডি)"
                  required
                  error={slugLocked ? null : submitted || slug ? errors.slug : null}
                  hint={
                    mode === "create"
                      ? "ইংরেজি নাম থেকে নিজে থেকে তৈরি হয়; চাইলে বদলান।"
                      : "স্লাগ বদলালে লিংক ও ইন্টিগ্রেশন প্রভাবিত হতে পারে।"
                  }
                >
                  <div className="relative">
                    <input
                      value={slug}
                      disabled={slugLocked}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(e.target.value);
                      }}
                      className={cn(inputCls(!slugLocked && !!errors.slug && (submitted || !!slug)), "pr-10 font-mono text-xs")}
                    />
                    {mode === "edit" ? (
                      <button
                        type="button"
                        className="absolute right-2 top-1/2 mt-0.5 -translate-y-1/2 text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]"
                        aria-label={slugLocked ? "স্লাগ সম্পাদনা চালু করুন" : "স্লাগ লক করুন"}
                        onClick={() => setSlugLocked((v) => !v)}
                      >
                        {slugLocked ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
                      </button>
                    ) : null}
                  </div>
                </Field>
                <Field label="কোড" hint="ঐচ্ছিক — BBS বা অভ্যন্তরীণ কোড">
                  <input value={code} onChange={(e) => setCode(e.target.value)} className={inputCls()} placeholder="যেমন 3032" />
                </Field>
              </div>
            </div>
          </section>

          <section className="pd-larkon-panel">
            <div className="pd-larkon-panel-head">
              <h2>ধরন ও অবস্থান</h2>
              <span className="text-xs text-[var(--pd-admin-muted)]">বিভাগ → জেলা → উপজেলা → ইউনিয়ন → গ্রাম</span>
            </div>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="ধরন" required>
                  <select
                    value={type}
                    onChange={(e) => {
                      setType(e.target.value as AreaType);
                      setChain({});
                    }}
                    className={inputCls()}
                  >
                    {AREA_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {areaTypeBn(t)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="সাজানোর ক্রম" error={submitted ? errors.sort : null} hint="ছোট সংখ্যা আগে দেখায়">
                  <input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className={inputCls(submitted && !!errors.sort)} />
                </Field>
              </div>

              {requiredChain.length > 0 ? (
                <div>
                  <p className="text-sm font-medium">প্যারেন্ট অবস্থান</p>
                  <div className="mt-1 grid gap-4 sm:grid-cols-2">
                    {requiredChain.map((level, i) => {
                      const above = i === 0 ? null : (chain[requiredChain[i - 1]!] ?? "");
                      return (
                        <ChainSelect
                          key={`${type}-${level}`}
                          levelType={level}
                          parentOfLevel={above === "" ? null : above}
                          disabled={i > 0 && !above}
                          value={chain[level] ?? ""}
                          onChange={(id) => setChainLevel(level, id)}
                        />
                      );
                    })}
                  </div>
                  {submitted && errors.parent ? <p className="mt-1 text-xs text-red-600">{errors.parent}</p> : null}
                </div>
              ) : (
                <p className="rounded-lg bg-[var(--pd-admin-app-bg)] px-3 py-2 text-sm text-[var(--pd-admin-muted)]">
                  বিভাগ সবচেয়ে ওপরের স্তর — কোনো প্যারেন্ট লাগে না।
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Side column */}
        <aside className="space-y-6 lg:sticky lg:top-4 lg:self-start">
          <section className="pd-larkon-panel">
            <div className="pd-larkon-panel-head">
              <h2>অবস্থা</h2>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive((v) => !v)}
              className="flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--pd-admin-border)] px-4 py-3 text-left"
            >
              <span>
                <span className="block text-sm font-semibold">{isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}</span>
                <span className="block text-xs text-[var(--pd-admin-muted)]">
                  {isActive ? "সেবা মেলানো ও সিলেক্টরে দেখাবে" : "ডাটাবেসে থাকবে, সিলেক্টরে দেখাবে না"}
                </span>
              </span>
              <span
                aria-hidden
                className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", isActive ? "bg-[#ff6c2f]" : "bg-zinc-300")}
              >
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", isActive ? "left-[1.375rem]" : "left-0.5")} />
              </span>
            </button>
          </section>

          {mode === "edit" && area && detail ? (
            <section className="pd-larkon-panel">
              <div className="pd-larkon-panel-head">
                <h2>সারসংক্ষেপ</h2>
              </div>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-[var(--pd-admin-muted)]">সরাসরি শাখা</dt>
                  <dd className="font-semibold tabular-nums">{bnNumber(area._count.children)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[var(--pd-admin-muted)]">অধীনস্থ মোট</dt>
                  <dd className="font-semibold tabular-nums">
                    {bnNumber(detail.descendants.total)}
                    <span className="font-normal text-[var(--pd-admin-muted)]"> (সক্রিয় {bnNumber(detail.descendants.active)})</span>
                  </dd>
                </div>
                {Object.entries(detail.descendants.byType).map(([t, n]) => (
                  <div key={t} className="flex justify-between gap-3 text-xs">
                    <dt className="text-[var(--pd-admin-muted)]">— {areaTypeBn(t)}</dt>
                    <dd className="tabular-nums">{bnNumber(n ?? 0)}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-3 border-t border-dashed border-[var(--pd-admin-border)] pt-3 text-xs">
                  <dt className="text-[var(--pd-admin-muted)]">তৈরি</dt>
                  <dd>{format(new Date(area.createdAt), "dd/MM/yyyy HH:mm")}</dd>
                </div>
                <div className="flex justify-between gap-3 text-xs">
                  <dt className="text-[var(--pd-admin-muted)]">আপডেট</dt>
                  <dd>{format(new Date(area.updatedAt), "dd/MM/yyyy HH:mm")}</dd>
                </div>
              </dl>
              {detail.descendants.total > 0 ? (
                <AdminActionButton type="button" variant="secondary" className="mt-4 w-full" onClick={() => setScopeOpen(true)}>
                  <Layers className="h-4 w-4" aria-hidden /> অধীনস্থসহ সক্রিয়/নিষ্ক্রিয়
                </AdminActionButton>
              ) : null}
            </section>
          ) : null}
        </aside>
      </div>

      {scopeOpen && area ? (
        <AreaScopeActionDialog
          scope={area}
          initialActive={!area.isActive}
          onClose={() => setScopeOpen(false)}
          onDone={() => {
            setScopeOpen(false);
            setLoadRetryKey((k) => k + 1);
          }}
        />
      ) : null}
    </form>
  );
}

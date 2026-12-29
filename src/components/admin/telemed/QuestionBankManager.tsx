"use client";



import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { khInputClass, khLabelClass } from "@/components/admin/knowledge-hub/styles";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";

type Species = { code: string; label: string };
type Cat = { id: string; code: string; title: string; sortOrder: number; isActive: boolean };
type Item = {
  id: string;
  code: string;
  categoryId: string;
  text: string;
  type: string;
  options: string[];
  unit: string | null;
  answerKey: string | null;
  species: string[];
  flags?: { options?: string[]; above?: number; below?: number } | null;
  sortOrder: number;
  isActive: boolean;
};
type SetRow = { id: string; title: string; itemCodes: string[]; sortOrder: number; isActive: boolean };
type GroupRow = Species & { id: string; speciesCodes: string[]; sortOrder: number; isActive: boolean };
type TermKind = "SIGN" | "DISEASE" | "TEST";
type TermRow = { id: string; kind: TermKind; code: string; label: string; groups: string[]; sortOrder: number; isActive: boolean };
type TermDraft = { id: string | null; kind: TermKind; label: string; groups: string[]; sortOrder: string; isActive: boolean };
const TERM_LABEL: Record<TermKind, string> = { SIGN: "লক্ষণ", DISEASE: "রোগ", TEST: "পরীক্ষা" };
type Bank = { speciesGroups: GroupRow[]; speciesCatalog: Species[]; categories: Cat[]; items: Item[]; sets: SetRow[]; terms: TermRow[] };
type GroupDraft = { id: string | null; code: string; label: string; speciesCodes: string[]; sortOrder: string; isActive: boolean };

type ItemDraft = {
  id: string | null;
  code: string;
  categoryId: string;
  text: string;
  type: string;
  options: string;
  unit: string;
  answerKey: string;
  species: string[];
  flags: string[];
  above: string;
  below: string;
  sortOrder: string;
  isActive: boolean;
};
type CatDraft = { id: string | null; code: string; title: string; sortOrder: string; isActive: boolean };
type SetDraft = { id: string | null; title: string; itemCodes: string[]; sortOrder: string; isActive: boolean };

const TYPE_LABEL: Record<string, string> = {
  single: "একটি বাছাই",
  multi: "একাধিক বাছাই",
  number: "সংখ্যা",
  text: "লেখা",
};
type Tab = "items" | "categories" | "sets" | "groups" | "terms";

const slugCode = (v: string) => v.trim().toLowerCase().replace(/[\s-]+/g, "_");

async function call(path: string, method: string, body?: unknown) {
  return readAdminJson(
    await adminFetch(`/api/admin/telemed-question-bank${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
}

function Actions({ onEdit, onToggle, onDelete, active }: { onEdit: () => void; onToggle: () => void; onDelete: () => void; active: boolean }) {
  const base = "text-sm font-medium hover:underline";
  return (
    <span className="flex flex-wrap gap-3">
      <button type="button" className={cn(base, "text-emerald-800 dark:text-emerald-400")} onClick={onEdit}>
        সম্পাদনা
      </button>
      <button type="button" className={cn(base, "text-zinc-600 dark:text-zinc-400")} onClick={onToggle}>
        {active ? "বন্ধ করুন" : "চালু করুন"}
      </button>
      <button type="button" className={cn(base, "text-rose-700 dark:text-rose-400")} onClick={onDelete}>
        মুছুন
      </button>
    </span>
  );
}

export function QuestionBankManager() {
  const [bank, setBank] = useState<Bank | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("items");
  const [catFilter, setCatFilter] = useState("");
  const [speciesFilter, setSpeciesFilter] = useState("");
  const [query, setQuery] = useState("");
  const [itemDraft, setItemDraft] = useState<ItemDraft | null>(null);
  const [catDraft, setCatDraft] = useState<CatDraft | null>(null);
  const [setDraft, setSetDraft] = useState<SetDraft | null>(null);
  const [groupDraft, setGroupDraft] = useState<GroupDraft | null>(null);
  const [termDraft, setTermDraft] = useState<TermDraft | null>(null);
  const [termKind, setTermKind] = useState<TermKind>("SIGN");
  const [termGroup, setTermGroup] = useState("");
  const [setPick, setSetPick] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setBank(await readAdminJson<Bank>(await adminFetch("/api/admin/telemed-question-bank")));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const speciesLabel = useMemo(() => new Map((bank?.speciesGroups ?? []).map((s) => [s.code, s.label])), [bank]);

  const visibleItems = useMemo(() => {
    const q = query.trim();
    return (bank?.items ?? []).filter((i) => (!catFilter || i.categoryId === catFilter) &&
      (!speciesFilter || i.species.length === 0 || i.species.includes(speciesFilter)) &&
      (!q || i.text.includes(q) || i.code.includes(q.toLowerCase())));
  }, [bank, catFilter, speciesFilter, query]);

  function closeForms() {
    setItemDraft(null);
    setCatDraft(null);
    setSetDraft(null);
    setGroupDraft(null);
    setTermDraft(null);
    setFormError(null);
  }

  async function run(fn: () => Promise<unknown>, failMsg: string, onDone?: () => void) {
    setSaving(true);
    setFormError(null);
    setError(null);
    try {
      await fn();
      onDone?.();
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : failMsg;
      if (itemDraft || catDraft || setDraft) setFormError(msg);
      else setError(msg);
    } finally {
      setSaving(false);
    }
  }

  const saveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemDraft) return;
    const d = itemDraft;
    const choice = d.type === "single" || d.type === "multi";
    const body = {
      ...(d.id ? {} : { code: slugCode(d.code) }),
      categoryId: d.categoryId,
      text: d.text.trim(),
      type: d.type,
      options: choice ? d.options.split("\n").map((x) => x.trim()).filter(Boolean) : [],
      unit: d.type === "number" ? d.unit.trim() || null : null,
      answerKey: d.answerKey.trim() ? slugCode(d.answerKey) : null,
      species: d.species,
      flags: choice ? { options: d.flags.filter((v) => d.options.split("\n").map((x) => x.trim()).includes(v)) }
        : d.type === "number" ? {
          ...(d.above.trim() ? { above: Number(d.above) } : {}),
          ...(d.below.trim() ? { below: Number(d.below) } : {}),
        } : null,
      sortOrder: Number(d.sortOrder) || 0,
      isActive: d.isActive,
    };
    void run(() => (d.id ? call(`/items/${d.id}`, "PATCH", body) : call("/items", "POST", body)), "সংরক্ষণ ব্যর্থ", closeForms);
  };
  const saveCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catDraft) return;
    const d = catDraft;
    const body = { ...(d.id ? {} : { code: slugCode(d.code) }), title: d.title.trim(), sortOrder: Number(d.sortOrder) || 0, isActive: d.isActive };
    void run(() => (d.id ? call(`/categories/${d.id}`, "PATCH", body) : call("/categories", "POST", body)), "সংরক্ষণ ব্যর্থ", closeForms);
  };
  const saveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupDraft) return;
    const d = groupDraft;
    const body = { ...(d.id ? {} : { code: slugCode(d.code) }), label: d.label.trim(), speciesCodes: d.speciesCodes, sortOrder: Number(d.sortOrder) || 0, isActive: d.isActive };
    void run(() => (d.id ? call(`/groups/${d.id}`, "PATCH", body) : call("/groups", "POST", body)), "সংরক্ষণ ব্যর্থ", closeForms);
  };
  const saveTerm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!termDraft) return;
    const d = termDraft;
    const body = { ...(d.id ? {} : { kind: d.kind, code: `${d.kind.toLowerCase()}_x${Date.now().toString(36)}` }), label: d.label.trim(), groups: d.groups, sortOrder: Number(d.sortOrder) || 0, isActive: d.isActive };
    void run(() => (d.id ? call(`/terms/${d.id}`, "PATCH", body) : call("/terms", "POST", body)), "সংরক্ষণ ব্যর্থ", closeForms);
  };
  const saveSet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!setDraft) return;
    const d = setDraft;
    const body = { title: d.title.trim(), itemCodes: d.itemCodes, sortOrder: Number(d.sortOrder) || 0, isActive: d.isActive };
    void run(() => (d.id ? call(`/sets/${d.id}`, "PATCH", body) : call("/sets", "POST", body)), "সংরক্ষণ ব্যর্থ", closeForms);
  };

  const toggle = (kind: "items" | "categories" | "sets" | "groups" | "terms", id: string, isActive: boolean) =>
    void run(() => call(`/${kind}/${id}`, "PATCH", { isActive: !isActive }), "আপডেট ব্যর্থ");
  const remove = async (kind: "items" | "categories" | "sets" | "groups" | "terms", id: string, label: string) => {
    if (!(await adminConfirm({ message: `“${label}” মুছে ফেলবেন? আগে পাঠানো প্রশ্নপত্রে কোনো প্রভাব পড়বে না।`, confirmLabel: "মুছুন", danger: true }))) return;
    void run(() => call(`/${kind}/${id}`, "DELETE"), "মোছা যায়নি");
  };

  if (loading && !bank) return <AdminLoadingState message="প্রশ্নভাণ্ডার লোড হচ্ছে…" />;
  if (error && !bank) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!bank) return null;

  const emptyItem = (): ItemDraft => ({
    id: null,
    code: "",
    categoryId: catFilter || bank.categories[0]?.id || "",
    text: "",
    type: "single",
    options: "",
    unit: "",
    answerKey: "",
    species: [],
    flags: [],
    above: "",
    below: "",
    sortOrder: "100",
    isActive: true,
  });
  const tabBtn = (t: Tab, label: string) => (
    <button
      type="button"
      onClick={() => {
        setTab(t);
        closeForms();
      }}
      className={cn(
        "whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium",
        tab === t ? "border-emerald-700 text-emerald-800 dark:text-emerald-400" : "border-transparent text-zinc-700 hover:border-zinc-300 dark:text-zinc-300",
      )}
    >
      {label}
    </button>
  );
  const checkbox = "flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300";
  const card = "rounded-xl border border-zinc-200 bg-[var(--pd-admin-surface)] p-4 dark:border-zinc-800";

  return (
    <div className="space-y-5" lang="bn">
      <AdminToastNotice message={formError} kind="error" onDismiss={() => setFormError(null)} />
      <AdminToastNotice message={error} kind="error" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabBtn("items", "প্রশ্ন")}
          {tabBtn("categories", "বিভাগ")}
          {tabBtn("sets", "দ্রুত সেট")}
          {tabBtn("groups", "প্রজাতি গ্রুপ")}
          {tabBtn("terms", "রোগ ও লক্ষণ")}
        </div>
        <AdminActionButton
          type="button"
          variant="primary"
          onClick={() => {
            closeForms();
            if (tab === "items") setItemDraft(emptyItem());
            else if (tab === "categories") setCatDraft({ id: null, code: "", title: "", sortOrder: "100", isActive: true });
            else if (tab === "terms") setTermDraft({ id: null, kind: termKind, label: "", groups: termGroup ? [termGroup] : [], sortOrder: "100", isActive: true });
            else if (tab === "groups") setGroupDraft({ id: null, code: "", label: "", speciesCodes: [], sortOrder: "100", isActive: true });
            else setSetDraft({ id: null, title: "", itemCodes: [], sortOrder: "100", isActive: true });
          }}
        >
          {tab === "items" ? "নতুন প্রশ্ন" : tab === "categories" ? "নতুন বিভাগ" : tab === "groups" ? "নতুন গ্রুপ" : tab === "terms" ? `নতুন ${TERM_LABEL[termKind]}` : "নতুন সেট"}
        </AdminActionButton>
      </div>

      {itemDraft ? (
        <form onSubmit={saveItem}>
          <AdminFormSection title={itemDraft.id ? "প্রশ্ন সম্পাদনা" : "নতুন প্রশ্ন"}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={khLabelClass()}>
                কোড (ইংরেজি, পরে বদলানো যায় না) <span className="text-rose-600">*</span>
                <input required value={itemDraft.code} onChange={(e) => setItemDraft({ ...itemDraft, code: e.target.value })} className={cn(khInputClass(), "font-mono")} placeholder="f_new_question" disabled={saving || Boolean(itemDraft.id)} />
              </label>
              <label className={khLabelClass()}>
                বিভাগ <span className="text-rose-600">*</span>
                <select required value={itemDraft.categoryId} onChange={(e) => setItemDraft({ ...itemDraft, categoryId: e.target.value })} className={khInputClass()} disabled={saving}>
                  {bank.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className={cn(khLabelClass(), "sm:col-span-2")}>
                প্রশ্ন <span className="text-rose-600">*</span>
                <input required maxLength={200} value={itemDraft.text} onChange={(e) => setItemDraft({ ...itemDraft, text: e.target.value })} className={khInputClass()} disabled={saving} />
              </label>
              <label className={khLabelClass()}>
                উত্তরের ধরন
                <select value={itemDraft.type} onChange={(e) => setItemDraft({ ...itemDraft, type: e.target.value })} className={khInputClass()} disabled={saving}>
                  {Object.entries(TYPE_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className={khLabelClass()}>
                ক্রম নম্বর (ছোট আগে)
                <input type="number" min={0} value={itemDraft.sortOrder} onChange={(e) => setItemDraft({ ...itemDraft, sortOrder: e.target.value })} className={khInputClass()} disabled={saving} />
              </label>
              {itemDraft.type === "single" || itemDraft.type === "multi" ? (
                <label className={cn(khLabelClass(), "sm:col-span-2")}>
                  বিকল্প (প্রতি লাইনে একটি, ২ থেকে ১২টি) <span className="text-rose-600">*</span>
                  <textarea rows={5} value={itemDraft.options} onChange={(e) => setItemDraft({ ...itemDraft, options: e.target.value })} className={khInputClass()} disabled={saving} />
                </label>
              ) : null}
              {itemDraft.type === "number" ? (
                <label className={khLabelClass()}>
                  একক (যেমন কেজি, লিটার)
                  <input maxLength={20} value={itemDraft.unit} onChange={(e) => setItemDraft({ ...itemDraft, unit: e.target.value })} className={khInputClass()} disabled={saving} />
                </label>
              ) : null}
              {itemDraft.type === "single" || itemDraft.type === "multi" ? (
                <fieldset className="sm:col-span-2">
                  <legend className={khLabelClass()}>লক্ষণীয় বিকল্প</legend>
                  {[...new Set(itemDraft.options.split("\n").map((x) => x.trim()).filter(Boolean))].map((option) => (
                    <label key={option} className={checkbox}>
                      <input type="checkbox" disabled={saving} checked={itemDraft.flags.includes(option)}
                        onChange={(e) => setItemDraft({ ...itemDraft, flags: e.target.checked
                          ? [...itemDraft.flags, option] : itemDraft.flags.filter((x) => x !== option) })} />
                      {option}
                    </label>
                  ))}
                </fieldset>
              ) : null}
              {itemDraft.type === "number" ? (
                <>
                  <label className={khLabelClass()}>এর বেশি হলে লক্ষণীয়
                    <input type="number" step="any" value={itemDraft.above} onChange={(e) =>
                      setItemDraft({ ...itemDraft, above: e.target.value })} className={khInputClass()} disabled={saving} />
                  </label>
                  <label className={khLabelClass()}>এর কম হলে লক্ষণীয়
                    <input type="number" step="any" value={itemDraft.below} onChange={(e) =>
                      setItemDraft({ ...itemDraft, below: e.target.value })} className={khInputClass()} disabled={saving} />
                  </label>
                </>
              ) : null}
              <label className={khLabelClass()}>
                প্রেসক্রিপশনের ঘর (ঐচ্ছিক)
                <input value={itemDraft.answerKey} onChange={(e) => setItemDraft({ ...itemDraft, answerKey: e.target.value })} className={cn(khInputClass(), "font-mono")} placeholder="weight_kg" disabled={saving} />
                <span className="mt-1 block text-xs font-normal text-zinc-500">
                  animal_name, species, breed, age_months, weight_kg, sex, temperature_f — এই নামে দিলে উত্তর প্রেসক্রিপশনে নিজে থেকে বসবে।
                </span>
              </label>
            </div>
            <fieldset className="mt-4">
              <legend className="text-sm font-medium text-zinc-700 dark:text-zinc-300">কোন প্রজাতির জন্য (কিছু না বাছলে সবার জন্য সাধারণ প্রশ্ন)</legend>
              <div className="mt-2 flex flex-wrap gap-4">
                {bank.speciesGroups.map((s) => (
                  <label key={s.code} className={checkbox}>
                    <input
                      type="checkbox"
                      checked={itemDraft.species.includes(s.code)}
                      onChange={(e) => setItemDraft({ ...itemDraft, species: e.target.checked ? [...itemDraft.species, s.code] : itemDraft.species.filter((x) => x !== s.code) })}
                      disabled={saving}
                    />
                    {s.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className={cn(checkbox, "mt-4")}>
              <input type="checkbox" checked={itemDraft.isActive} onChange={(e) => setItemDraft({ ...itemDraft, isActive: e.target.checked })} disabled={saving} />
              অ্যাপে দেখান
            </label>
            <div className="mt-4 flex flex-wrap gap-3">
              <AdminActionButton type="submit" variant="primary" disabled={saving}>
                {saving ? "সংরক্ষণ…" : "সংরক্ষণ"}
              </AdminActionButton>
              <AdminActionButton type="button" variant="ghost" onClick={closeForms} disabled={saving}>
                বাতিল
              </AdminActionButton>
            </div>
          </AdminFormSection>
        </form>
      ) : null}

      {catDraft ? (
        <form onSubmit={saveCat}>
          <AdminFormSection title={catDraft.id ? "বিভাগ সম্পাদনা" : "নতুন বিভাগ"}>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={khLabelClass()}>
                কোড (ইংরেজি) <span className="text-rose-600">*</span>
                <input required value={catDraft.code} onChange={(e) => setCatDraft({ ...catDraft, code: e.target.value })} className={cn(khInputClass(), "font-mono")} disabled={saving || Boolean(catDraft.id)} />
              </label>
              <label className={khLabelClass()}>
                নাম <span className="text-rose-600">*</span>
                <input required maxLength={80} value={catDraft.title} onChange={(e) => setCatDraft({ ...catDraft, title: e.target.value })} className={khInputClass()} disabled={saving} />
              </label>
              <label className={khLabelClass()}>
                ক্রম নম্বর
                <input type="number" min={0} value={catDraft.sortOrder} onChange={(e) => setCatDraft({ ...catDraft, sortOrder: e.target.value })} className={khInputClass()} disabled={saving} />
              </label>
            </div>
            <label className={cn(checkbox, "mt-4")}>
              <input type="checkbox" checked={catDraft.isActive} onChange={(e) => setCatDraft({ ...catDraft, isActive: e.target.checked })} disabled={saving} />
              অ্যাপে দেখান
            </label>
            <div className="mt-4 flex gap-3">
              <AdminActionButton type="submit" variant="primary" disabled={saving}>
                {saving ? "সংরক্ষণ…" : "সংরক্ষণ"}
              </AdminActionButton>
              <AdminActionButton type="button" variant="ghost" onClick={closeForms} disabled={saving}>
                বাতিল
              </AdminActionButton>
            </div>
          </AdminFormSection>
        </form>
      ) : null}

      {setDraft ? (
        <form onSubmit={saveSet}>
          <AdminFormSection title={setDraft.id ? "সেট সম্পাদনা" : "নতুন দ্রুত সেট"}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={khLabelClass()}>
                সেটের নাম <span className="text-rose-600">*</span>
                <input required maxLength={80} value={setDraft.title} onChange={(e) => setSetDraft({ ...setDraft, title: e.target.value })} className={khInputClass()} disabled={saving} />
              </label>
              <label className={khLabelClass()}>
                ক্রম নম্বর
                <input type="number" min={0} value={setDraft.sortOrder} onChange={(e) => setSetDraft({ ...setDraft, sortOrder: e.target.value })} className={khInputClass()} disabled={saving} />
              </label>
            </div>
            <p className="mt-4 text-sm font-medium text-zinc-700 dark:text-zinc-300">প্রশ্ন বাছাই ({setDraft.itemCodes.length}টি, সর্বোচ্চ ৩০)</p>
            <input value={setPick} onChange={(e) => setSetPick(e.target.value)} placeholder="প্রশ্ন খুঁজুন" className={cn(khInputClass(), "mt-2")} />
            <ul className="mt-2 max-h-72 divide-y divide-zinc-200 overflow-y-auto rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {bank.items
                .filter((i) => !setPick.trim() || i.text.includes(setPick.trim()) || i.code.includes(setPick.trim().toLowerCase()))
                .map((i) => (
                  <li key={i.id}>
                    <label className={cn(checkbox, "px-3 py-2")}>
                      <input
                        type="checkbox"
                        checked={setDraft.itemCodes.includes(i.code)}
                        onChange={(e) => setSetDraft({ ...setDraft, itemCodes: e.target.checked ? [...setDraft.itemCodes, i.code] : setDraft.itemCodes.filter((x) => x !== i.code) })}
                        disabled={saving}
                      />
                      <span>
                        {i.text} <span className="font-mono text-xs text-zinc-500">{i.code}</span>
                      </span>
                    </label>
                  </li>
                ))}
            </ul>
            <label className={cn(checkbox, "mt-4")}>
              <input type="checkbox" checked={setDraft.isActive} onChange={(e) => setSetDraft({ ...setDraft, isActive: e.target.checked })} disabled={saving} />
              অ্যাপে দেখান
            </label>
            <div className="mt-4 flex gap-3">
              <AdminActionButton type="submit" variant="primary" disabled={saving || setDraft.itemCodes.length === 0}>
                {saving ? "সংরক্ষণ…" : "সংরক্ষণ"}
              </AdminActionButton>
              <AdminActionButton type="button" variant="ghost" onClick={closeForms} disabled={saving}>
                বাতিল
              </AdminActionButton>
            </div>
          </AdminFormSection>
        </form>
      ) : null}

      {groupDraft ? (
        <form onSubmit={saveGroup}>
          <AdminFormSection title={groupDraft.id ? "প্রজাতি গ্রুপ সম্পাদনা" : "নতুন প্রজাতি গ্রুপ"}>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={khLabelClass()}>
                কোড (ইংরেজি) <span className="text-rose-600">*</span>
                <input required value={groupDraft.code} onChange={(e) => setGroupDraft({ ...groupDraft, code: e.target.value })} className={cn(khInputClass(), "font-mono")} disabled={saving || Boolean(groupDraft.id)} />
              </label>
              <label className={khLabelClass()}>
                নাম <span className="text-rose-600">*</span>
                <input required maxLength={60} value={groupDraft.label} onChange={(e) => setGroupDraft({ ...groupDraft, label: e.target.value })} className={khInputClass()} disabled={saving} />
              </label>
              <label className={khLabelClass()}>
                ক্রম নম্বর
                <input type="number" min={0} value={groupDraft.sortOrder} onChange={(e) => setGroupDraft({ ...groupDraft, sortOrder: e.target.value })} className={khInputClass()} disabled={saving} />
              </label>
            </div>
            <p className={cn(khLabelClass(), "mt-4")}>এই গ্রুপে কোন কোন প্রজাতি পড়বে</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {bank.speciesCatalog.map((sp) => (
                <label key={sp.code} className={checkbox}>
                  <input
                    type="checkbox"
                    checked={groupDraft.speciesCodes.includes(sp.code)}
                    onChange={(e) => setGroupDraft({ ...groupDraft, speciesCodes: e.target.checked ? [...groupDraft.speciesCodes, sp.code] : groupDraft.speciesCodes.filter((x) => x !== sp.code) })}
                    disabled={saving}
                  />
                  {sp.label}
                </label>
              ))}
            </div>
            <label className={cn(checkbox, "mt-4")}>
              <input type="checkbox" checked={groupDraft.isActive} onChange={(e) => setGroupDraft({ ...groupDraft, isActive: e.target.checked })} disabled={saving} />
              অ্যাপে দেখান
            </label>
            <div className="mt-4 flex gap-3">
              <AdminActionButton type="submit" variant="primary" disabled={saving}>
                {saving ? "সংরক্ষণ…" : "সংরক্ষণ"}
              </AdminActionButton>
              <AdminActionButton type="button" variant="ghost" onClick={closeForms} disabled={saving}>
                বাতিল
              </AdminActionButton>
            </div>
          </AdminFormSection>
        </form>
      ) : null}

      {termDraft ? (
        <form onSubmit={saveTerm}>
          <AdminFormSection title={termDraft.id ? `${TERM_LABEL[termDraft.kind]} সম্পাদনা` : `নতুন ${TERM_LABEL[termDraft.kind]}`}>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={khLabelClass()}>
                নাম <span className="text-rose-600">*</span>
                <input required maxLength={120} value={termDraft.label} onChange={(e) => setTermDraft({ ...termDraft, label: e.target.value })} className={khInputClass()} disabled={saving} />
              </label>
              <label className={khLabelClass()}>
                ধরন
                <select value={termDraft.kind} onChange={(e) => setTermDraft({ ...termDraft, kind: e.target.value as TermKind })} className={khInputClass()} disabled={saving || Boolean(termDraft.id)}>
                  {(Object.keys(TERM_LABEL) as TermKind[]).map((k) => (
                    <option key={k} value={k}>
                      {TERM_LABEL[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={khLabelClass()}>
                ক্রম নম্বর
                <input type="number" min={0} value={termDraft.sortOrder} onChange={(e) => setTermDraft({ ...termDraft, sortOrder: e.target.value })} className={khInputClass()} disabled={saving} />
              </label>
            </div>
            <p className={cn(khLabelClass(), "mt-4")}>কোন কোন প্রজাতির জন্য (কিছু না বাছলে সব প্রজাতিতে দেখাবে)</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-4">
              {bank.speciesGroups.map((g) => (
                <label key={g.code} className={checkbox}>
                  <input
                    type="checkbox"
                    checked={termDraft.groups.includes(g.code)}
                    onChange={(e) => setTermDraft({ ...termDraft, groups: e.target.checked ? [...termDraft.groups, g.code] : termDraft.groups.filter((x) => x !== g.code) })}
                    disabled={saving}
                  />
                  {g.label}
                </label>
              ))}
            </div>
            <label className={cn(checkbox, "mt-4")}>
              <input type="checkbox" checked={termDraft.isActive} onChange={(e) => setTermDraft({ ...termDraft, isActive: e.target.checked })} disabled={saving} />
              অ্যাপে দেখান
            </label>
            <div className="mt-4 flex gap-3">
              <AdminActionButton type="submit" variant="primary" disabled={saving}>
                {saving ? "সংরক্ষণ…" : "সংরক্ষণ"}
              </AdminActionButton>
              <AdminActionButton type="button" variant="ghost" onClick={closeForms} disabled={saving}>
                বাতিল
              </AdminActionButton>
            </div>
          </AdminFormSection>
        </form>
      ) : null}

      {tab === "items" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => setSpeciesFilter("")} aria-pressed={!speciesFilter}
              className={cn("rounded-full px-3 py-1 text-sm", !speciesFilter && "bg-emerald-100 dark:bg-emerald-900")}>সব</button>
            {bank.speciesGroups.map((g) => (
              <button type="button" key={g.code} onClick={() => setSpeciesFilter(g.code)} aria-pressed={speciesFilter === g.code}
                className={cn("rounded-full px-3 py-1 text-sm", speciesFilter === g.code && "bg-emerald-100 dark:bg-emerald-900")}>{g.label}</button>
            ))}
          </div>

          <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800">
            {visibleItems.length === 0 ? <p className="text-sm text-zinc-500">কোনো প্রশ্ন পাওয়া যায়নি।</p> : null}
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="bg-emerald-50 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">
                <tr>{["কোড", "প্রশ্ন", "ধরন", "প্রজাতি", "উত্তর-কী", "লক্ষণীয় যখন", "অবস্থা", "কাজ"].map((h) =>
                  <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {visibleItems.map((i) => (
                <tr key={i.id}>
                  <td className="px-3 py-2 font-mono">{i.code}</td>
                  <td className="px-3 py-2">{i.text}</td>
                  <td className="px-3 py-2">{TYPE_LABEL[i.type] ?? i.type}</td>
                  <td className="px-3 py-2">{i.species.length ? i.species.map((s) => speciesLabel.get(s) ?? s).join(", ") : "সব"}</td>
                  <td className="px-3 py-2 font-mono">{i.answerKey ?? "—"}</td>
                  <td className="px-3 py-2">{[
                    ...(i.flags?.options ?? []),
                    ...(i.flags?.above != null ? [`বেশি: ${i.flags.above}`] : []),
                    ...(i.flags?.below != null ? [`কম: ${i.flags.below}`] : []),
                  ].join(", ") || "—"}</td>
                  <td className="px-3 py-2">{i.isActive ? "সক্রিয়" : "বন্ধ"}</td>
                  <td className="px-3 py-2">
                  <Actions
                    active={i.isActive}
                    onEdit={() => {
                      closeForms();
                      setItemDraft({ id: i.id, code: i.code, categoryId: i.categoryId, text: i.text, type: i.type, options: i.options.join("\n"), unit: i.unit ?? "", answerKey: i.answerKey ?? "", species: i.species, flags: i.flags?.options ?? [], above: i.flags?.above?.toString() ?? "", below: i.flags?.below?.toString() ?? "", sortOrder: String(i.sortOrder), isActive: i.isActive });
                    }}
                    onToggle={() => toggle("items", i.id, i.isActive)}
                    onDelete={() => void remove("items", i.id, i.text)}
                  />
                  </td>
                </tr>
              ))}
              </tbody>
            </table>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer text-zinc-600">বিভাগ বা প্রশ্ন খুঁজুন</summary>
          <div className="flex flex-wrap gap-3">
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className={cn(khInputClass(), "sm:max-w-xs")}>
              <option value="">সব বিভাগ</option>
              {bank.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="প্রশ্ন বা কোড খুঁজুন" className={cn(khInputClass(), "sm:max-w-sm")} />
          </div>
          </details>
        </div>
      ) : null}

      {tab === "categories" ? (
        <div className={card}>
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {bank.categories.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="text-sm">
                  <span className="font-medium">{c.title}</span>{" "}
                  <span className="text-zinc-500">
                    <span className="font-mono text-xs">{c.code}</span> · {bank.items.filter((i) => i.categoryId === c.id).length}টি প্রশ্ন
                  </span>
                  {!c.isActive ? (
                    <span className="ms-2">
                      <AdminBadge variant="neutral">বন্ধ</AdminBadge>
                    </span>
                  ) : null}
                </span>
                <Actions
                  active={c.isActive}
                  onEdit={() => {
                    closeForms();
                    setCatDraft({ id: c.id, code: c.code, title: c.title, sortOrder: String(c.sortOrder), isActive: c.isActive });
                  }}
                  onToggle={() => toggle("categories", c.id, c.isActive)}
                  onDelete={() => void remove("categories", c.id, c.title)}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tab === "terms" ? (
        <div className={card}>
          <p className="mb-3 text-xs text-zinc-500">প্রেসক্রিপশনে ডাক্তার যে লক্ষণ, রোগ ও পরীক্ষা বেছে নেন সেই তালিকা। প্রজাতি না বাছলে সব প্রাণীর জন্য দেখায়।</p>
          <div className="mb-3 flex flex-wrap gap-2">
            {(Object.keys(TERM_LABEL) as TermKind[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTermKind(k)}
                className={cn("rounded-full px-3 py-1 text-sm font-medium", termKind === k ? "bg-emerald-700 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300")}
              >
                {TERM_LABEL[k]} ({bank.terms.filter((t) => t.kind === k).length})
              </button>
            ))}
            <select value={termGroup} onChange={(e) => setTermGroup(e.target.value)} className={cn(khInputClass(), "max-w-48")}>
              <option value="">সব প্রজাতি</option>
              {bank.speciesGroups.map((g) => (
                <option key={g.code} value={g.code}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {bank.terms
              .filter((t) => t.kind === termKind && (!termGroup || t.groups.length === 0 || t.groups.includes(termGroup)))
              .map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="text-sm">
                    <span className="font-medium">{t.label}</span>
                    <span className="ms-2 text-xs text-zinc-500">{t.groups.length === 0 ? "সব প্রজাতি" : t.groups.map((c) => speciesLabel.get(c) ?? c).join(", ")}</span>
                    {!t.isActive ? (
                      <span className="ms-2">
                        <AdminBadge variant="neutral">বন্ধ</AdminBadge>
                      </span>
                    ) : null}
                  </span>
                  <Actions
                    active={t.isActive}
                    onEdit={() => {
                      closeForms();
                      setTermDraft({ id: t.id, kind: t.kind, label: t.label, groups: t.groups, sortOrder: String(t.sortOrder), isActive: t.isActive });
                    }}
                    onToggle={() => toggle("terms", t.id, t.isActive)}
                    onDelete={() => void remove("terms", t.id, t.label)}
                  />
                </li>
              ))}
          </ul>
        </div>
      ) : null}

      {tab === "groups" ? (
        <div className={card}>
          <p className="mb-2 text-xs text-zinc-500">প্রশ্নভাণ্ডারের “কোন প্রজাতির জন্য” এই গ্রুপগুলো দিয়ে ঠিক হয়। অ্যাপে ডাক্তার প্রজাতি বাছলে সেটি যে গ্রুপে পড়ে সেই গ্রুপের প্রশ্ন দেখায়।</p>
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {bank.speciesGroups.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="text-sm">
                  <span className="font-medium">{g.label}</span> <span className="font-mono text-xs text-zinc-500">{g.code}</span>
                  <span className="block text-xs text-zinc-500">{g.speciesCodes.length === 0 ? "কোনো প্রজাতি বাছা নেই" : g.speciesCodes.map((c) => bank.speciesCatalog.find((x) => x.code === c)?.label ?? c).join(", ")}</span>
                  {!g.isActive ? (
                    <span className="ms-2">
                      <AdminBadge variant="neutral">বন্ধ</AdminBadge>
                    </span>
                  ) : null}
                </span>
                <Actions
                  active={g.isActive}
                  onEdit={() => {
                    closeForms();
                    setGroupDraft({ id: g.id, code: g.code, label: g.label, speciesCodes: g.speciesCodes, sortOrder: String(g.sortOrder), isActive: g.isActive });
                  }}
                  onToggle={() => toggle("groups", g.id, g.isActive)}
                  onDelete={() => void remove("groups", g.id, g.label)}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tab === "sets" ? (
        <div className={card}>
          {bank.sets.length === 0 ? <p className="text-sm text-zinc-500">কোনো সেট নেই।</p> : null}
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {bank.sets.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="text-sm">
                  <span className="font-medium">{s.title}</span> <span className="text-zinc-500">· {s.itemCodes.length}টি প্রশ্ন</span>
                  {!s.isActive ? (
                    <span className="ms-2">
                      <AdminBadge variant="neutral">বন্ধ</AdminBadge>
                    </span>
                  ) : null}
                </span>
                <Actions
                  active={s.isActive}
                  onEdit={() => {
                    closeForms();
                    setSetDraft({ id: s.id, title: s.title, itemCodes: s.itemCodes, sortOrder: String(s.sortOrder), isActive: s.isActive });
                  }}
                  onToggle={() => toggle("sets", s.id, s.isActive)}
                  onDelete={() => void remove("sets", s.id, s.title)}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

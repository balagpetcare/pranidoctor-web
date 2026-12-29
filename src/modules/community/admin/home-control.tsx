"use client";

import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminToast } from "@/lib/admin/toast";

import { communityApi, useCommunity, type HomeConfig, type Section } from "./client";
import { cardClass, Choice, inputClass, LoadState, Switch, useFormat } from "./ui";

const SOURCES: Record<string, [string, string]> = {
  COURSES: ["প্রকাশিত কোর্স, নতুন আগে", "Published courses, newest first"], DOCTORS: ["যাচাই করা ডাক্তার, রেটিং অনুযায়ী", "Verified doctors, by rating"],
  TECHNICIANS: ["এআই টেকনিশিয়ান, রেটিং অনুযায়ী", "AI technicians, by rating"], SHOP_CATEGORIES: ["শপের ক্যাটাগরি", "Shop categories"],
  DOCTOR_TOPICS: ["বিষয় অনুযায়ী সেরা ডাক্তার", "Top doctors per topic"], HAAT: ["হাটের নতুন তালিকা", "New Haat listings"], SHOP_PRODUCTS: ["শপে মজুদ পণ্য", "In-stock shop products"],
};

/** What the phone will show: the same rule the server uses to place sections between posts. */
export function previewRhythm(titles: string[], everyN: number, startAfter: number, posts = 10): string[] {
  const out: string[] = [];
  const place = (count: number) => {
    if (!titles.length || count < startAfter || (count - startAfter) % everyN !== 0) return;
    const slot = (count - startAfter) / everyN;
    if (titles.length > 1 || slot === 0) out.push(titles[slot % titles.length]!);
  };
  place(0);
  for (let i = 1; i <= posts; i += 1) {
    out.push("");
    place(i);
  }
  return out;
}

export default function HomeControl() {
  const state = useCommunity<HomeConfig>("home-sections");
  const [draft, setDraft] = useState<HomeConfig | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const { pick, n } = useFormat();
  const config = draft ?? state.data;

  const edit = (index: number, patch: Partial<Section>) => config && setDraft({ ...config, sections: config.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)) });
  const move = (from: number, to: number) => {
    if (!config || to < 0 || to >= config.sections.length || from === to) return;
    const sections = [...config.sections];
    sections.splice(to, 0, ...sections.splice(from, 1));
    setDraft({ ...config, sections });
  };
  const rule = (key: "everyN" | "startAfter", value: number) => config && setDraft({ ...config, rule: { ...config.rule, [key]: value } });
  const save = async () => {
    if (!config) return;
    setSaving(true);
    try {
      await communityApi("home-sections", "PUT", config);
      await state.reload();
      setDraft(null);
      adminToast.success(pick("হোম সেকশন সংরক্ষণ হয়েছে।", "Home sections saved."));
    } catch (cause) {
      adminToast.error(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title={pick("হোম সেকশন নিয়ন্ত্রণ", "Home section control")}
        description={pick("অ্যাপ আপডেট ছাড়াই সেকশনের ক্রম, সংখ্যা ও দেখানোর শর্ত বদলান।", "Change order, counts and audience without an app update.")}
        actions={
          <>
            <AdminActionButton type="button" variant="secondary" disabled={!draft || saving} onClick={() => setDraft(null)}>{pick("পরিবর্তন বাতিল", "Discard changes")}</AdminActionButton>
            <AdminActionButton type="button" disabled={!draft || saving} onClick={() => void save()}>{saving ? pick("সংরক্ষণ হচ্ছে…", "Saving…") : pick("সংরক্ষণ করুন", "Save")}</AdminActionButton>
          </>
        }
      />
      <LoadState state={state}>
        {() => config && (
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <AdminTable caption={pick("হোম সেকশন", "Home sections")}>
              <thead className="bg-[var(--pd-admin-app-bg)]">
                <tr>{[pick("ক্রম", "Order"), pick("সেকশন", "Section"), pick("সংখ্যা", "Items"), pick("কাদের দেখাবে", "Shown to"), pick("চালু", "On")].map((h) => <th key={h} scope="col" className="px-3 py-3 text-[0.8125rem] font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[var(--pd-admin-border)]">
                {config.sections.map((s, i) => (
                  <tr
                    key={s.id} draggable onDragStart={() => setDragged(i)} onDragEnd={() => setDragged(null)} onDragOver={(e) => e.preventDefault()}
                    onDrop={() => { if (dragged !== null) move(dragged, i); setDragged(null); }}
                    className={dragged === i ? "opacity-40" : s.enabled ? undefined : "opacity-70"}
                  >
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="inline-flex items-center gap-1">
                        <GripVertical className="h-4 w-4 cursor-grab text-[var(--pd-admin-muted)]" aria-hidden />
                        <button type="button" className="pd-area-page-btn" disabled={i === 0} aria-label={`${s.title}: ${pick("উপরে নিন", "move up")}`} onClick={() => move(i, i - 1)}><ArrowUp className="h-4 w-4" aria-hidden /></button>
                        <button type="button" className="pd-area-page-btn" disabled={i === config.sections.length - 1} aria-label={`${s.title}: ${pick("নিচে নিন", "move down")}`} onClick={() => move(i, i + 1)}><ArrowDown className="h-4 w-4" aria-hidden /></button>
                      </span>
                    </td>
                    <td className="min-w-56 px-3 py-2.5">
                      <input className={`${inputClass} w-full font-medium`} value={s.title} maxLength={80} aria-label={pick("সেকশনের নাম", "Section title")} onChange={(e) => edit(i, { title: e.target.value })} />
                      <p className="mt-1 text-xs text-[var(--pd-admin-muted)]">{SOURCES[s.source] ? pick(...SOURCES[s.source]!) : s.source}</p>
                    </td>
                    <td className="px-3 py-2.5"><input className={`${inputClass} w-20`} type="number" min={1} max={20} value={s.itemCount} aria-label={`${s.title}: ${pick("কয়টি কার্ড", "number of cards")}`} onChange={(e) => edit(i, { itemCount: Number(e.target.value) })} /></td>
                    <td className="px-3 py-2.5">
                      <select className={inputClass} value={s.audience} aria-label={`${s.title}: ${pick("কাদের দেখাবে", "audience")}`} onChange={(e) => edit(i, { audience: e.target.value })}>
                        <option value="EVERYONE">{pick("সবাই", "Everyone")}</option>
                        <option value="FARM_OWNERS">{pick("খামার আছে এমন", "Farm owners")}</option>
                        <option value="DOCTORS">{pick("ডাক্তার", "Doctors")}</option>
                      </select>
                    </td>
                    <td className="px-3 py-2.5"><Switch checked={s.enabled} label={s.title} onChange={(enabled) => edit(i, { enabled })} /></td>
                  </tr>
                ))}
              </tbody>
            </AdminTable>
            <aside className={`${cardClass} space-y-4`}>
              <h2 className="text-base font-semibold">{pick("ফিডে বসানোর নিয়ম", "Placement in the feed")}</h2>
              <Choice label={pick("প্রথম সেকশন", "First section")} value={String(config.rule.startAfter)} onChange={(v) => rule("startAfter", Number(v))} options={[0, 1, 2, 3, 4, 5].map((x) => [String(x), x === 0 ? pick("একদম শুরুতে", "At the very top") : `${n(x)} ${pick("টি পোস্টের পর", "posts in")}`] as const)} />
              <Choice label={pick("এরপর প্রতিবার", "Then every")} value={String(config.rule.everyN)} onChange={(v) => rule("everyN", Number(v))} options={[1, 2, 3, 4, 5, 6, 8, 10].map((x) => [String(x), `${n(x)} ${pick("টি পোস্টের পর", "posts")}`] as const)} />
              <div>
                <p className="mb-2 text-xs font-medium text-[var(--pd-admin-muted)]">{pick("ফোনে যেমন দেখাবে (কার্ড না থাকা সেকশন বাদ যাবে)", "On the phone (sections with no cards are skipped)")}</p>
                <ol className="space-y-1">
                  {previewRhythm(config.sections.filter((s) => s.enabled).map((s) => s.title), config.rule.everyN, config.rule.startAfter).map((title, i) => (
                    <li key={i} className={`rounded px-2 text-xs ${title ? "bg-[#ff6c2f]/15 py-1.5 font-semibold" : "bg-[var(--pd-admin-app-bg)] py-1 text-[var(--pd-admin-muted)]"}`}>{title || pick("পোস্ট", "Post")}</li>
                  ))}
                </ol>
              </div>
            </aside>
          </div>
        )}
      </LoadState>
    </>
  );
}

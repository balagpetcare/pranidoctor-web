"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

import { apiGet, apiSend, inputCls, smallBtn, useApi, useFlash, type DewormCatalog } from "./api";
import { Field } from "../vaccination/ui";

const FAMILIES: Array<{ code: string; nameBn: string }> = [
  { code: "CATTLE", nameBn: "গরু/মহিষ" },
  { code: "SMALL_RUMINANT", nameBn: "ছাগল/ভেড়া" },
  { code: "POULTRY", nameBn: "পোল্ট্রি" },
  { code: "PET", nameBn: "কুকুর/বিড়াল" },
  { code: "HORSE", nameBn: "ঘোড়া" },
];

type RotationStep = { stepNo: number; drugClass: string };
type RotationPlan = { id: string; targetCode: string; speciesFamily: string; isActive: boolean; noteInternal: string | null; steps: RotationStep[] };

export function DewormingRotation() {
  const cat = useApi<DewormCatalog>("/catalog");
  const plans = useApi<{ plans: RotationPlan[] }>("/rotation");
  const { msg, msgKind, setMsg, busy, run } = useFlash();

  const [targetCode, setTargetCode] = useState<string>("");
  const [family, setFamily] = useState<string>("CATTLE");
  const [steps, setSteps] = useState<string[]>([]);
  const [candidates, setCandidates] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState("");

  const targets = useMemo(() => cat.data?.targets.filter((t) => t.status !== "ARCHIVED") ?? [], [cat.data]);
  useEffect(() => {
    if (!targetCode && targets.length > 0) setTargetCode(targets[0].code);
  }, [targets, targetCode]);

  const currentPlan = useMemo(
    () => plans.data?.plans.find((p) => p.targetCode === targetCode && p.speciesFamily === family) ?? null,
    [plans.data, targetCode, family],
  );
  useEffect(() => {
    setSteps(currentPlan ? currentPlan.steps.map((s) => s.drugClass) : []);
    setNote(currentPlan?.noteInternal ?? "");
  }, [currentPlan]);

  useEffect(() => {
    if (!targetCode || !family) return;
    void apiGet<{ candidates: string[] }>(`/rotation/candidates?targetCode=${encodeURIComponent(targetCode)}&speciesFamily=${encodeURIComponent(family)}`)
      .then((r) => setCandidates(r.candidates))
      .catch(() => setCandidates([]));
  }, [targetCode, family]);

  if (cat.error || plans.error) return <AdminErrorState message={(cat.error ?? plans.error) as string} onRetry={() => { void cat.reload(); void plans.reload(); }} />;
  if (!cat.data || !plans.data) return <AdminLoadingState />;

  const available = candidates.filter((c) => !steps.includes(c));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= steps.length) return;
    const next = [...steps];
    [next[i], next[j]] = [next[j], next[i]];
    setSteps(next);
  };
  const removeAt = (i: number) => setSteps(steps.filter((_, idx) => idx !== i));
  const add = () => {
    if (!picked || steps.includes(picked)) return;
    setSteps([...steps, picked]);
    setPicked("");
  };

  const save = () =>
    run(
      () =>
        apiSend("/rotation", "POST", {
          targetCode,
          speciesFamily: family,
          steps: steps.map((drugClass, idx) => ({ stepNo: idx + 1, drugClass })),
          noteInternal: note.trim() || null,
        }),
      "রোটেশন পরিকল্পনা সংরক্ষিত হয়েছে",
      plans.reload,
    );

  const clearPlan = async () => {
    if (!currentPlan) { setSteps([]); return; }
    if (!(await adminConfirm("এই প্রজাতির জন্য পুরো রোটেশন পরিকল্পনা মুছবেন? এরপর এই গ্রুপে ওষুধ ঘোরানো বন্ধ হয়ে যাবে (আগের মতো সব ব্র্যান্ড দেখানো চলবে)।"))) return;
    void run(() => apiSend(`/rotation/${currentPlan.id}`, "DELETE"), "মুছে ফেলা হয়েছে", plans.reload);
  };

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="ওষুধ ঘোরানোর (রোটেশন) পরিকল্পনা"
        description="প্রতিটা টার্গেট + প্রজাতির জন্য ওষুধ-শ্রেণির একটা ক্রম ঠিক করুন (যেমন: বেনজিমিডাজল → ম্যাক্রোসাইক্লিক ল্যাকটোন → লেভামিসোল → আবার বেনজিমিডাজল)। প্রতিটা প্রাণীর সর্বশেষ দেওয়া ওষুধের শ্রেণি দেখে ইঞ্জিন নিজেই পরের ধাপ বেছে নেবে। গর্ভবতী/দুগ্ধবতী অবস্থায় যে ধাপের কোনো নিরাপদ ওষুধ নেই, সেটি স্বয়ংক্রিয়ভাবে বাদ পড়ে পরের ধাপে চলে যায় — অবস্থাভেদে আলাদা ক্রম লেখার দরকার নেই। কোনো ক্রম না থাকলে আগের মতোই (ঘোরানো ছাড়া) ওষুধ সাজেস্ট হবে।"
      />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />

      <AdminFormSection title="টার্গেট ও প্রজাতি বাছুন">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="টার্গেট">
            <select className={inputCls} value={targetCode} onChange={(e) => setTargetCode(e.target.value)}>
              {targets.map((t) => (
                <option key={t.code} value={t.code}>{t.nameBn}</option>
              ))}
            </select>
          </Field>
          <Field label="প্রজাতি">
            <select className={inputCls} value={family} onChange={(e) => setFamily(e.target.value)}>
              {FAMILIES.map((f) => (
                <option key={f.code} value={f.code}>{f.nameBn}</option>
              ))}
            </select>
          </Field>
        </div>
      </AdminFormSection>

      <AdminFormSection
        title="ঘোরানোর ক্রম"
        description={steps.length === 0 ? "এখনো কোনো ক্রম নেই — নিচ থেকে ওষুধ-শ্রেণি যোগ করুন।" : "ওপর-নিচ তীর দিয়ে ক্রম সাজান। সর্বশেষ ধাপের পর আবার ১ম ধাপ থেকে শুরু হবে।"}
      >
        <div className="space-y-2">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] p-2 text-sm">
              <span className="w-6 text-center font-semibold">{i + 1}</span>
              <span className="flex-1">{s}</span>
              <button type="button" className={smallBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label="ওপরে"><ArrowUp className="size-4" /></button>
              <button type="button" className={smallBtn} disabled={i === steps.length - 1} onClick={() => move(i, 1)} aria-label="নিচে"><ArrowDown className="size-4" /></button>
              <button type="button" className={smallBtn} onClick={() => removeAt(i)} aria-label="বাদ দিন"><Trash2 className="size-4" /></button>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="ওষুধ-শ্রেণি যোগ করুন" hint={available.length === 0 ? "এই টার্গেট/প্রজাতিতে যাচাইকৃত প্রোডাক্টে নতুন কোনো শ্রেণি নেই।" : undefined}>
            <select className={inputCls} value={picked} onChange={(e) => setPicked(e.target.value)}>
              <option value="">বাছাই করুন</option>
              {available.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>
          <AdminActionButton disabled={!picked} onClick={add}>যোগ করুন</AdminActionButton>
        </div>

        <div className="mt-4">
          <Field label="অভ্যন্তরীণ নোট (ঐচ্ছিক)">
            <textarea className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <AdminActionButton disabled={busy || steps.length === 0} onClick={() => void save()}>সংরক্ষণ করুন</AdminActionButton>
          {currentPlan ? (
            <button type="button" className={smallBtn} disabled={busy} onClick={() => void clearPlan()}>এই পরিকল্পনা মুছুন</button>
          ) : null}
        </div>
      </AdminFormSection>
    </div>
  );
}

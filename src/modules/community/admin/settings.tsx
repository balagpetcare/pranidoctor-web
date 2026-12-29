"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminToast } from "@/lib/admin/toast";

import { communityApi, useCommunity, type SettingsReply } from "./client";
import { cardClass, DecisionDialog, inputClass, LoadState, Switch, useFormat, type Decision } from "./ui";

type Field = { key: string; bn: string; en: string; hintBn?: string; hintEn?: string; min: number; max: number; step?: number };
type View = "switches" | "revenue" | "messaging" | "video";
const GROUPS: { view: View; bn: string; en: string; fields: Field[] }[] = [
  { view: "revenue", bn: "কোর্সের নিয়ম", en: "Course rules", fields: [
    { key: "gatewayFeePercent", bn: "গেটওয়ে ফি (%)", en: "Gateway fee (%)", hintBn: "এটি বাদ দিয়ে বাকিটা ভাগ হয়। EPS চুক্তির হার দিন।", hintEn: "Taken off before the split. Enter your EPS contract rate.", min: 0, max: 20, step: 0.01 },
    { key: "minFreeLessons", bn: "অন্তত কয়টি ফ্রি পাঠ", en: "Minimum free lessons", hintBn: "০ মানে বাধ্যবাধকতা নেই।", hintEn: "0 means no minimum.", min: 0, max: 50 },
    { key: "maxFreeLessons", bn: "সর্বোচ্চ কয়টি ফ্রি পাঠ", en: "Maximum free lessons", hintBn: "০ মানে সীমা নেই।", hintEn: "0 means no limit.", min: 0, max: 200 },
  ] },
  { view: "messaging", bn: "বার্তা ও অভিযোগ", en: "Messages and reports", fields: [
    { key: "newConversationsPerDay", bn: "দিনে কয়টি নতুন কথোপকথন", en: "New conversations per day", min: 1, max: 500 },
    { key: "newAccountConversationsPerDay", bn: "৭ দিনের কম পুরনো অ্যাকাউন্টে", en: "For accounts younger than 7 days", min: 0, max: 500 },
    { key: "messageRetentionDays", bn: "বার্তা কত দিন রাখা হবে", en: "Days messages are kept", hintBn: "৭৩০ দিনের (২ বছর) কম দেওয়া যায় না।", hintEn: "Cannot be below 730 (2 years).", min: 730, max: 3650 },
    { key: "autoHideReports", bn: "কয়টি অভিযোগে পোস্ট লুকাবে", en: "Reports that hide a post", min: 1, max: 100 },
  ] },
  { view: "video", bn: "ভিডিও সংরক্ষণ", en: "Video storage", fields: [
    { key: "popularViews", bn: "জনপ্রিয়: কত ভিউ", en: "Popular: views", min: 1, max: 1_000_000 },
    { key: "popularDays", bn: "জনপ্রিয়: কত দিনে", en: "Popular: within days", min: 1, max: 90 },
    { key: "popularLikes", bn: "অথবা কত লাইক", en: "Or likes", min: 1, max: 1_000_000 },
    { key: "lowTierViews", bn: "কম দেখা: কত ভিউয়ের নিচে", en: "Low: fewer views than", min: 0, max: 1_000_000 },
    { key: "lowTierDays", bn: "কম দেখা: কত দিনে", en: "Low: within days", min: 7, max: 365 },
    { key: "originalRetentionDays", bn: "মূল ভিডিও কত দিন থাকবে", en: "Days the original is kept", min: 7, max: 365 },
  ] },
];

const TITLES: Record<View, [string, string, string, string]> = {
  switches: ["জরুরি সুইচ", "Switches", "কমিউনিটি ও এর প্রতিটি অংশ এখান থেকে চালু-বন্ধ করা যায়। বন্ধ করলে কোনো তথ্য মোছে না।", "Turn the community and each part of it on or off here. Switching off never deletes anything."],
  revenue: ["কোর্সের আয় ও নিয়ম", "Course revenue and rules", "ডাক্তার ও প্ল্যাটফর্মের ভাগ, গেটওয়ে ফি এবং ফ্রি পাঠের নিয়ম।", "The doctor and platform split, the gateway fee and the free-lesson rules."],
  messaging: ["বার্তার সীমা", "Message limits", "স্প্যাম ঠেকাতে নতুন কথোপকথনের সীমা, অভিযোগে লুকানো এবং বার্তা রাখার মেয়াদ।", "Limits that keep spam out, when reports hide a post, and how long messages are kept."],
  video: ["ভিডিও সংরক্ষণ", "Video storage", "কম দেখা ভিডিও থেকে জায়গা বাঁচানোর নিয়ম। বন্ধ থাকলে কিছুই মোছে না।", "How storage is saved on videos few people watch. Nothing is deleted while it is off."],
};
const SWITCHES: { key: string; bn: string; en: string; hintBn: string; hintEn: string; view: View }[] = [
  { key: "postingEnabled", bn: "নতুন পোস্ট দেওয়া", en: "New posts", hintBn: "বন্ধ করলে সবার পোস্ট দেওয়া থামে। আগের পোস্ট থাকে।", hintEn: "Off stops everybody posting. Existing posts stay.", view: "switches" },
  { key: "commentsEnabled", bn: "মন্তব্য করা", en: "Comments", hintBn: "বন্ধ করলে সবার মন্তব্য করা থামে।", hintEn: "Off stops everybody commenting.", view: "switches" },
  { key: "messagingEnabled", bn: "বার্তা পাঠানো", en: "Sending messages", hintBn: "বন্ধ করলে নতুন বার্তা ও নতুন কথোপকথন থামে। পুরনো বার্তা পড়া যায়।", hintEn: "Off stops new messages and conversations. Old ones can still be read.", view: "switches" },
  { key: "courseSalesEnabled", bn: "কোর্স কেনা", en: "Course purchases", hintBn: "বন্ধ করলে নতুন কেনা থামে। যারা কিনেছেন তাদের দেখা চলে।", hintEn: "Off stops new purchases. Buyers keep their access.", view: "switches" },
];

export default function SettingsAdmin({ view = "switches" }: Readonly<{ view?: View }>) {
  const state = useCommunity<SettingsReply>("settings");
  const [draft, setDraft] = useState<Record<string, number | boolean>>({});
  const [percent, setPercent] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [decision, setDecision] = useState<Decision | null>(null);
  const { pick, n, when } = useFormat();
  const dirty = Object.keys(draft).length > 0;
  const save = async () => {
    setSaving(true);
    try {
      await communityApi("settings", "PUT", draft);
      await state.reload();
      setDraft({});
      adminToast.success(pick("সেটিং সংরক্ষণ হয়েছে।", "Settings saved."));
    } catch (cause) {
      adminToast.error(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSaving(false);
    }
  };
  const flip = (key: string, next: boolean) => {
    const known = SWITCHES.find((x) => x.key === key);
    const text: [string, string] = key === "enabled"
      ? next ? [pick("কমিউনিটি চালু করবেন?", "Turn the community on?"), pick("অ্যাপে উঠান, পাঠশালা ও বার্তা সবার জন্য খুলে যাবে।", "Feed, courses and messages open for everyone in the apps.")] : [pick("কমিউনিটি বন্ধ করবেন?", "Turn the community off?"), pick("অ্যাপ থেকে সরে যাবে। কোনো তথ্য মুছবে না।", "It disappears from the apps. Nothing is deleted.")]
      : known
        ? next ? [`${pick(known.bn, known.en)} ${pick("আবার চালু করবেন?", "— switch back on?")}`, pick("সবার জন্য আবার খুলে যাবে।", "It opens again for everybody.")] : [`${pick(known.bn, known.en)} ${pick("বন্ধ করবেন?", "— switch off?")}`, pick(known.hintBn, known.hintEn)]
        : next ? [pick("পুরনো ভিডিও ফাইল মোছা চালু করবেন?", "Start deleting old video files?"), pick("কম দেখা ভিডিওর ৪৮০ ও ৭২০ এবং পুরনো মূল ফাইল প্রতিদিন মুছবে। মোছা ফাইল ফেরানো যায় না।", "Each day, 480p and 720p of low-view videos and old originals are deleted. Deleted files cannot be recovered.")] : [pick("ভিডিও ফাইল মোছা বন্ধ করবেন?", "Stop deleting video files?"), pick("সব ফাইল থেকে যাবে, জায়গা বেশি লাগবে।", "All files stay and use more storage.")];
    setDecision({ title: text[0], message: text[1], confirm: pick("নিশ্চিত করুন", "Confirm"), danger: (key === "mediaTieringEnabled" && next) || (key !== "enabled" && !next && known !== undefined), run: () => communityApi("settings", "PUT", { [key]: next }), done: pick("সংরক্ষণ হয়েছে।", "Saved.") });
  };
  return (
    <>
      <AdminPageHeader
        title={pick(TITLES[view][0], TITLES[view][1])}
        description={pick(TITLES[view][2], TITLES[view][3])}
        actions={<><AdminActionButton type="button" variant="secondary" disabled={!dirty || saving} onClick={() => setDraft({})}>{pick("পরিবর্তন বাতিল", "Discard changes")}</AdminActionButton><AdminActionButton type="button" disabled={!dirty || saving} onClick={() => void save()}>{saving ? pick("সংরক্ষণ হচ্ছে…", "Saving…") : pick("সংরক্ষণ করুন", "Save")}</AdminActionButton></>}
      />
      <LoadState state={state}>
        {(d) => {
          const doctor = percent ?? d.split.doctorPercent;
          const locked = d.env === "true" || d.env === "false";
          return (
            <div className="space-y-5">
              {view === "switches" || view === "video" ? (
                <section className={`${cardClass} divide-y divide-[var(--pd-admin-border)]`}>
                  {(view === "switches"
                    ? [
                        { key: "enabled", title: pick("অ্যাপে কমিউনিটি", "Community in the apps"), hint: locked ? pick("সার্ভারের COMMUNITY_ENABLED সেটিং এটি ঠিক করে রেখেছে।", "Fixed by COMMUNITY_ENABLED on the server.") : pick("বন্ধ থাকলে কেউ দেখতে পায় না, কিন্তু এখানে সব প্রস্তুত করা যায়।", "While off nobody sees it, but you can prepare everything here.") },
                        ...SWITCHES.map((x) => ({ key: x.key, title: pick(x.bn, x.en), hint: pick(x.hintBn, x.hintEn) })),
                      ]
                    : [{ key: "mediaTieringEnabled", title: pick("পুরনো ভিডিও ফাইল মুছে জায়গা বাঁচানো", "Delete old video files to save space"), hint: pick("বন্ধ থাকলে শুধু হিসাব হয়, কিছু মোছে না।", "While off it only calculates; nothing is deleted.") }]
                  ).map(({ key, title, hint }) => {
                    const on = key === "enabled" && locked ? d.env === "true" : d.values[key] === true;
                    return <div key={key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"><div><p className="font-medium">{title}</p><p className="text-sm text-[var(--pd-admin-muted)]">{hint}</p></div><div className="flex items-center gap-3"><span className={`text-xs font-semibold ${on ? "text-emerald-700 dark:text-emerald-300" : "text-[var(--pd-admin-muted)]"}`}>{on ? pick("চালু", "On") : pick("বন্ধ", "Off")}</span><Switch checked={on} label={title} disabled={key === "enabled" && locked} onChange={(next) => flip(key, next)} /></div></div>;
                  })}
                  {view === "switches" ? (
                    <div className="flex items-center justify-between gap-4 py-3 last:pb-0"><div><p className="font-medium">{pick("নতুন ডাক্তারের বার্তা শুরুতে চালু", "Messages on by default for doctors")}</p><p className="text-sm text-[var(--pd-admin-muted)]">{pick("প্রত্যেক ডাক্তার নিজে বদলাতে পারেন।", "Each doctor can change it.")}</p></div><Switch checked={(draft.messagingDefault ?? d.values.messagingDefault) === true} label={pick("বার্তা শুরুতে চালু", "Messages on by default")} onChange={(v) => setDraft({ ...draft, messagingDefault: v })} /></div>
                  ) : null}
                </section>
              ) : null}
              {view === "revenue" ? (
              <section className={cardClass}>
                <h2 className="text-base font-semibold">{pick("কোর্সের আয়ের ভাগ", "Course revenue split")}</h2>
                <p className="mb-4 text-sm text-[var(--pd-admin-muted)]">{pick("নতুন ভাগ শুধু এরপরের বিক্রিতে লাগে। আগের অর্ডার বদলায় না।", "A new split applies to later sales only. Past orders never change.")}</p>
                <div className="flex flex-wrap items-end gap-4">
                  <label className="flex flex-col gap-1 text-sm font-medium">{pick("ডাক্তারের অংশ (%)", "Doctor's share (%)")}<input className={`${inputClass} w-32`} type="number" min={0} max={100} value={doctor} onChange={(e) => setPercent(Number(e.target.value))} /></label>
                  <p className="pb-2 text-sm">{pick("প্ল্যাটফর্ম পাবে", "Platform gets")} <strong>{n(100 - doctor)}%</strong></p>
                  <AdminActionButton type="button" disabled={doctor === d.split.doctorPercent || doctor < 0 || doctor > 100} onClick={() => setDecision({ title: pick("আয়ের ভাগ বদলাবেন?", "Change the split?"), message: `${pick("ডাক্তার", "Doctor")} ${n(doctor)}% · ${pick("প্ল্যাটফর্ম", "Platform")} ${n(100 - doctor)}%`, confirm: pick("বদলান", "Change"), reason: "required", run: ({ reason }) => communityApi("revenue-split", "PUT", { doctorPercent: doctor, reason }).then(() => setPercent(null)), done: pick("আয়ের ভাগ বদলেছে।", "Split changed.") })}>{pick("ভাগ বদলান", "Change split")}</AdminActionButton>
                </div>
                {d.history.length ? <ul className="mt-4 space-y-1 border-t border-[var(--pd-admin-border)] pt-3 text-xs text-[var(--pd-admin-muted)]">{d.history.slice(0, 5).map((h) => <li key={h.id}>{when(h.effectiveFrom)}: {n(h.doctorPercent)}/{n(h.platformPercent)}{h.reason ? ` — ${h.reason}` : ""}</li>)}</ul> : null}
              </section>
              ) : null}
              {GROUPS.filter((g) => g.view === view).map((g) => (
                <section key={g.en} className={cardClass}>
                  <h2 className="mb-4 text-base font-semibold">{pick(g.bn, g.en)}</h2>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {g.fields.map((f) => (
                      <label key={f.key} className="flex flex-col gap-1 text-sm font-medium">
                        {pick(f.bn, f.en)}
                        <input className={inputClass} type="number" min={f.min} max={f.max} step={f.step ?? 1} value={Number(draft[f.key] ?? d.values[f.key] ?? 0)} onChange={(e) => setDraft({ ...draft, [f.key]: Number(e.target.value) })} />
                        {f.hintBn ? <span className="text-xs font-normal text-[var(--pd-admin-muted)]">{pick(f.hintBn, f.hintEn ?? "")}</span> : null}
                      </label>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          );
        }}
      </LoadState>
      {decision ? <DecisionDialog decision={decision} onClose={() => setDecision(null)} onDone={() => void state.reload()} /> : null}
    </>
  );
}

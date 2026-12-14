"use client";

export type Repro = { early: string; mid: string; late: string; lactation: string };

const TONE: Record<string, string> = {
  ALLOWED: "border-emerald-300 bg-emerald-50 text-emerald-800",
  DEFER: "border-amber-300 bg-amber-50 text-amber-800",
  CONTRAINDICATED: "border-red-300 bg-red-50 text-red-700",
  UNKNOWN: "border-zinc-200 bg-zinc-50 text-zinc-500",
};
const MARK: Record<string, string> = { ALLOWED: "✓", DEFER: "⏸", CONTRAINDICATED: "✕", UNKNOWN: "?" };
const WORD: Record<string, string> = { ALLOWED: "অনুমোদিত", DEFER: "স্থগিত (প্রসব/দুধ ছাড়ার পর)", CONTRAINDICATED: "নিষিদ্ধ", UNKNOWN: "ঠিক হয়নি — অ্যাপে আটকানো" };
const tone = (v: string) => TONE[v] ?? TONE.UNKNOWN;
const mark = (v: string) => MARK[v] ?? "?";

/** Which pregnancy thirds the label allows, as one line: "সব ভাগে", "মিড, লেট", or null when none. */
export function safeStagesText(r: Repro): string | null {
  const on = [r.early === "ALLOWED" && "আর্লি", r.mid === "ALLOWED" && "মিড", r.late === "ALLOWED" && "লেট"].filter(Boolean) as string[];
  if (on.length === 3) return "সব ভাগে";
  return on.length ? on.join(", ") : null;
}

/**
 * Pregnancy (early / mid / late third) and lactation policy of one brand, colour coded.
 * compact = four tiny chips for crowded rows; full = labelled chips with a "গর্ভ-নিরাপদ" highlight.
 */
export function ReproBadges({ repro, compact = false }: { repro: Repro | null | undefined; compact?: boolean }) {
  if (!repro) return null;
  const items: Array<[string, string, string]> = [
    [compact ? "আ" : "আর্লি", repro.early, "গর্ভের প্রথম ভাগ"],
    [compact ? "ম" : "মিড", repro.mid, "গর্ভের মাঝের ভাগ"],
    [compact ? "ল" : "লেট", repro.late, "গর্ভের শেষ ভাগ"],
    [compact ? "দু" : "দুগ্ধ", repro.lactation, "দুগ্ধবতী অবস্থা"],
  ];
  const safe = safeStagesText(repro);
  return (
    <span className={`inline-flex flex-wrap items-center ${compact ? "gap-0.5" : "gap-1"}`}>
      {!compact && safe && <span className="rounded-md border border-emerald-400 bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-900">🤰 গর্ভ-নিরাপদ: {safe}</span>}
      {items.map(([label, v, full]) => (
        <span key={label} title={`${full}: ${WORD[v] ?? WORD.UNKNOWN}`} className={`rounded border ${compact ? "px-1 text-[10px]" : "px-1.5 py-0.5 text-[11px]"} ${tone(v)}`}>
          {label}{compact ? "" : " "}{mark(v)}
        </span>
      ))}
    </span>
  );
}

export function ReproLegend() {
  return (
    <p className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--pd-admin-muted)]">
      <span>গর্ভ-ভাগ ও দুগ্ধ:</span>
      {Object.keys(WORD).map((k) => <span key={k} className={`rounded border px-1.5 ${tone(k)}`}>{mark(k)} {WORD[k]}</span>)}
    </p>
  );
}

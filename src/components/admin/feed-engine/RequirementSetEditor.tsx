"use client";

import { ArrowLeft, Copy, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { adminToast as toast } from "@/lib/admin/toast";
import { useEffect, useMemo, useState } from "react";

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
  MOVE_CONFIRM,
  BAND_TABLES,
  MATRIX,
  NEXT_MOVES,
  PREWEANING_SCALARS,
  PURPOSES,
  REFERENCES,
  SCALAR_GROUPS,
  SETS_HREF,
  STATUS_BN,
  STATUS_VARIANT,
  diff,
  fillMissing,
  filledPaths,
  getPath,
  pathLabel,
  quickChecks,
  setPath,
  type Field,
  type Obj,
  type SetRow,
  type SetsResp,
  type SetStatus,
} from "./coefficient-fields";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

const input = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm disabled:opacity-60";
const cell = "w-20 rounded-md border border-[var(--pd-admin-border)] bg-transparent px-2 py-1 text-sm disabled:opacity-60";
const JSON_HEADERS = { "Content-Type": "application/json" };
const clone = (o: Obj): Obj => JSON.parse(JSON.stringify(o)) as Obj;
const shown = (v: unknown) => (v === undefined || v === null || v === "" ? "—" : String(v));

export function RequirementSetEditor({ id, fromId }: Readonly<{ id: string | null; fromId?: string | null }>) {
  const [data, setData] = useState<SetsResp | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const r = await readAdminJson<SetsResp>(await adminFetch("/api/admin/feed-engine/requirement-sets"));
        if (live) setData(r);
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : "লোড করা যায়নি");
      }
    })();
    return () => {
      live = false;
    };
  }, []);
  if (error) return <AdminErrorState message={error} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;
  const row = id ? data.items.find((s) => s.id === id) : undefined;
  if (id && !row) return <AdminErrorState message="এই সহগ-সেট পাওয়া যায়নি।" />;
  const source = fromId ? data.items.find((s) => s.id === fromId) : undefined;
  return <Form key={id ?? `new-${fromId ?? ""}`} data={data} row={row ?? null} source={source ?? null} />;
}

function Form({ data, row, source }: Readonly<{ data: SetsResp; row: SetRow | null; source: SetRow | null }>) {
  const router = useRouter();
  const active = data.items.find((s) => s.status === "ACTIVE") ?? null;
  const editable = row === null || row.status === "DRAFT";
  const stored = row?.coefficients ?? source?.coefficients ?? null;
  const start = useMemo(() => (stored ? fillMissing(data.template, stored) : data.template), [stored, data.template]);
  const filled = useMemo(() => new Set(stored ? filledPaths(stored, start) : []), [stored, start]);
  const baseline = active && active.id !== row?.id ? active.coefficients : (row?.coefficients ?? data.template);
  const baselineName = active && active.id !== row?.id ? `চালু সংস্করণ ${active.versionNo}` : row ? "সংরক্ষিত মান" : "টেমপ্লেট";

  const [coef, setCoef] = useState<Obj>(() => clone(start));
  const [note, setNote] = useState(row?.sourceNote ?? source?.sourceNote ?? "");
  const [resetKey, setResetKey] = useState(0);
  const [jsonMode, setJsonMode] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [busy, setBusy] = useState(false);

  const changes = useMemo(() => diff(baseline, coef), [baseline, coef]);
  const changed = useMemo(() => new Set(changes.map((c) => c.path)), [changes]);
  const checks = useMemo(() => quickChecks(coef), [coef]);

  const set = (path: string, v: unknown) => setCoef((c) => setPath(c, path, v));
  const num = (e: React.ChangeEvent<HTMLInputElement>): number | "" => (e.target.value === "" ? "" : Number(e.target.value));
  const mark = (path: string) => (filled.has(path) && changed.has(path) ? " !border-amber-500 bg-amber-50" : changed.has(path) ? " !border-[#ff6c2f] bg-[#fff7f2]" : "");

  async function save() {
    setBusy(true);
    try {
      const body = row ? { action: "update", coefficients: coef, sourceNote: note || undefined } : { coefficients: coef, sourceNote: note || undefined };
      await readAdminJson(
        await adminFetch(row ? `/api/admin/feed-engine/requirement-sets/${row.id}` : "/api/admin/feed-engine/requirement-sets", {
          method: row ? "PATCH" : "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify(body),
        }),
      );
      if (row) toast.success("খসড়া হালনাগাদ হয়েছে");
      else {
        toast.success("নতুন খসড়া তৈরি হয়েছে");
        router.push(SETS_HREF);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "সংরক্ষণ হয়নি");
    } finally {
      setBusy(false);
    }
  }

  async function move(to: SetStatus) {
    if (!row) return;
    const ask = MOVE_CONFIRM[to];
    if (ask && !(await adminConfirm(ask))) return;
    setBusy(true);
    try {
      await readAdminJson(await adminFetch(`/api/admin/feed-engine/requirement-sets/${row.id}`, { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify({ action: "move", to }) }));
      toast.success(`অবস্থা “${STATUS_BN[to]}” হয়েছে`);
      router.push(SETS_HREF);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ব্যর্থ হয়েছে");
      setBusy(false);
    }
  }

  function applyJson() {
    try {
      const v: unknown = JSON.parse(jsonText);
      if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error();
      setCoef(v as Obj);
      setResetKey((k) => k + 1);
      setJsonMode(false);
      toast.success("JSON প্রয়োগ হয়েছে — সংরক্ষণ করুন");
    } catch {
      toast.error("JSON সঠিক নয়");
    }
  }

  const fieldInput = (f: Field) => (
    <label key={f.path} className="block text-xs font-medium text-[var(--pd-admin-muted)]">
      {f.label}
      <div className="mt-1 flex items-center gap-2">
        <input
          key={`${resetKey}-${f.path}`}
          className={input + mark(f.path)}
          type="number"
          step={f.step ?? "any"}
          disabled={!editable}
          defaultValue={String(getPath(coef, f.path) ?? "")}
          onChange={(e) => set(f.path, num(e))}
        />
        {f.unit ? <span className="whitespace-nowrap text-[0.6875rem]">{f.unit}</span> : null}
      </div>
      {f.ref ? <span className="mt-0.5 block text-[0.6875rem] font-normal">রেফারেন্স: {f.ref}</span> : null}
    </label>
  );

  const rowsOf = (path: string): Obj[] => (Array.isArray(getPath(coef, path)) ? (getPath(coef, path) as Obj[]) : []);
  const addRow = (path: string, blank: Obj) => set(path, [...rowsOf(path), blank]);
  const delRow = (path: string, i: number) => {
    set(path, rowsOf(path).filter((_, j) => j !== i));
    setResetKey((k) => k + 1);
  };

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title={row ? `সহগ-সেট — সংস্করণ ${row.versionNo}` : source ? `নতুন সহগ-সেট (সংস্করণ ${source.versionNo} থেকে কপি)` : "নতুন সহগ-সেট"}
        description={row ? undefined : "নিচের সংখ্যাগুলো পশুখাদ্য বিশেষজ্ঞ/ICAR উৎস যাচাই করে বসান। কমলা বর্ডারের ঘরগুলো তুলনার ভিত্তি থেকে আলাদা। সংরক্ষণের সময় সার্ভার সীমা ও ধারাবাহিকতা যাচাই করে।"}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {row ? <AdminBadge variant={STATUS_VARIANT[row.status]}>{STATUS_BN[row.status]}</AdminBadge> : <AdminBadge variant="neutral">নতুন খসড়া</AdminBadge>}
            <AdminActionButton variant="secondary" href={SETS_HREF}>
              <ArrowLeft className="mr-1 inline size-4" aria-hidden />
              তালিকায় ফিরুন
            </AdminActionButton>
          </div>
        }
      />

      {!editable && row ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>এটি “{STATUS_BN[row.status]}” সেট, তাই বদলানো যায় না। বদলাতে চাইলে কপি করে নতুন খসড়া বানান।</span>
          <AdminActionButton onClick={() => router.push(`${SETS_HREF}/new?from=${row.id}`)}>
            <Copy className="mr-1 inline size-4" aria-hidden />
            কপি করে নতুন সংস্করণ
          </AdminActionButton>
        </div>
      ) : null}
      {row && NEXT_MOVES[row.status].length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-[var(--pd-admin-muted)]">অবস্থা পরিবর্তন:</span>
          {NEXT_MOVES[row.status].map((m) => (
            <AdminActionButton key={m.to} variant={m.primary ? "primary" : "secondary"} disabled={busy} onClick={() => void move(m.to)}>
              {m.label}
            </AdminActionButton>
          ))}
        </div>
      ) : null}

      {filled.size > 0 ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          এই সেটে {filled.size}টি সংখ্যা সংরক্ষিত ছিল না (পুরোনো সংস্করণে এই সহগগুলো ছিল না — যেমন দানা সর্বোচ্চ, দৈনিক বৃদ্ধির সীমা)। সেগুলো DRAFT টেমপ্লেট থেকে বসানো হয়েছে এবং <b>হলুদ</b> ঘরে দেখানো আছে। ডাক্তার যাচাই করে ঠিক করুন, তারপর {editable ? "“খসড়া হালনাগাদ” চাপুন" : "কপি করে নতুন সংস্করণ বানান"}।
        </div>
      ) : null}

      <AdminFormSection title="পরিচয় ও উৎস">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-xs font-medium text-[var(--pd-admin-muted)]">
            সংস্করণের নাম
            <input key={`${resetKey}-version`} className={input + mark("version")} disabled={!editable} defaultValue={String(getPath(coef, "version") ?? "")} onChange={(e) => set("version", e.target.value)} placeholder="যেমন VET-2026-12-A" />
          </label>
          <label className="block text-xs font-medium text-[var(--pd-admin-muted)] sm:col-span-2">
            উৎস/নোট (কোন সারণি/পরামর্শ থেকে, কে যাচাই করেছেন)
            <input className={input} disabled={!editable} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="যেমন ICAR 2013 সারণি ৩; ডা. … যাচাই করেছেন" />
          </label>
        </div>
      </AdminFormSection>

      {SCALAR_GROUPS.map((g) => (
        <AdminFormSection key={g.id} title={g.title} description={g.description}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{g.fields.map(fieldInput)}</div>
          {g.id === "pregnancy" ? (
            <div className="mt-4 space-y-2">
              <div className="text-sm font-medium">গর্ভাবস্থার বাড়তি চাহিদা (দিন অনুযায়ী; মাঝের দিনে রৈখিক হিসাব)</div>
              <AdminTable
                headers={["গর্ভধারণের পর দিন", "ME (Mcal/দিন)", "প্রোটিন (গ্রাম/দিন)", "DM (কেজি/দিন)", ""]}
                rows={rowsOf("pregnancyTable").map((r, i) => [
                  ...(["day", "meMcal", "cpG", "dmKg"] as const).map((k) => (
                    <input key={`${resetKey}-${i}-${k}`} className={cell + mark(`pregnancyTable.${i}.${k}`)} type="number" step="any" disabled={!editable} defaultValue={String(r[k] ?? "")} onChange={(e) => set(`pregnancyTable.${i}.${k}`, num(e))} />
                  )),
                  editable ? <button key="d" type="button" aria-label="সারি মুছুন" className="text-red-600" onClick={() => delRow("pregnancyTable", i)}><Trash2 className="size-4" /></button> : "",
                ])}
              />
              {editable ? (
                <AdminActionButton type="button" variant="secondary" onClick={() => { addRow("pregnancyTable", { day: 0, meMcal: 0, cpG: 0, dmKg: 0 }); setResetKey((k) => k + 1); }}>
                  <Plus className="mr-1 inline size-4" aria-hidden />সারি যোগ
                </AdminActionButton>
              ) : null}
            </div>
          ) : null}
        </AdminFormSection>
      ))}

      <AdminFormSection title="প্রাণীর ধরন অনুযায়ী সীমা" description="প্রতিটি ধরনের জন্য আলাদা সংখ্যা। “দানা সর্বোচ্চ” হলো অ্যাসিডোসিস সুরক্ষা — ইঞ্জিন এর বেশি দানা কখনো দেয় না, এবং আঁশ কমপক্ষে (১০০ − দানা সর্বোচ্চ)% থাকে।">
        <AdminTable
          headers={["প্রাণীর ধরন", ...MATRIX.map((m) => `${m.label} (${m.unit})`)]}
          rows={PURPOSES.map(([k, name]) => [
            <span key="n" className="font-medium">{name}</span>,
            ...MATRIX.map((m) => {
              const path = m.breed ? `${m.path}.${k}.${m.breed}` : `${m.path}.${k}`;
              return (
                <input key={`${resetKey}-${path}`} className={cell + mark(path)} type="number" step={m.step} disabled={!editable} defaultValue={String(getPath(coef, path) ?? "")} onChange={(e) => set(path, num(e))} title={m.ref} />
              );
            }),
          ])}
        />
        <p className="mt-2 text-xs text-[var(--pd-admin-muted)]">ঘরের উপর মাউস রাখলে রেফারেন্স দেখা যায়।</p>
      </AdminFormSection>

      <AdminFormSection title="বাছুরের সূচি (৩ মাসের কম)" description="শালদুধ, দুধ, স্টার্টার ও দুধ ছাড়ার নিয়ম।">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{PREWEANING_SCALARS.map(fieldInput)}</div>
        {BAND_TABLES.map((b) => (
          <div key={b.path} className="mt-5 space-y-2">
            <div className="text-sm font-medium">{b.title} <span className="text-xs font-normal text-[var(--pd-admin-muted)]">({b.unit}; বয়স ক্রমে বাড়তে হবে)</span></div>
            <AdminTable
              headers={["বয়স (দিন থেকে)", "মান", ""]}
              rows={rowsOf(b.path).map((r, i) => [
                <input key={`${resetKey}-${i}-d`} className={cell + mark(`${b.path}.${i}.fromDay`)} type="number" step="1" disabled={!editable} defaultValue={String(r.fromDay ?? "")} onChange={(e) => set(`${b.path}.${i}.fromDay`, num(e))} />,
                <input key={`${resetKey}-${i}-v`} className={cell + mark(`${b.path}.${i}.value`)} type="number" step="any" disabled={!editable} defaultValue={String(r.value ?? "")} onChange={(e) => set(`${b.path}.${i}.value`, num(e))} />,
                editable ? <button key="x" type="button" aria-label="সারি মুছুন" className="text-red-600" onClick={() => delRow(b.path, i)}><Trash2 className="size-4" /></button> : "",
              ])}
            />
            {editable ? (
              <AdminActionButton type="button" variant="secondary" onClick={() => { addRow(b.path, { fromDay: 0, value: 0 }); setResetKey((k) => k + 1); }}>
                <Plus className="mr-1 inline size-4" aria-hidden />সারি যোগ
              </AdminActionButton>
            ) : null}
          </div>
        ))}
      </AdminFormSection>

      <AdminFormSection title="পরিবর্তনের সারাংশ" description={`${baselineName}-এর সাথে তুলনা।`}>
        {checks.length > 0 ? (
          <ul className="mb-3 list-disc space-y-1 pl-5 text-sm text-red-700">
            {checks.map((c) => (<li key={c}>{c}</li>))}
          </ul>
        ) : (
          <p className="mb-3 text-sm text-emerald-800">ঝটপট যাচাইয়ে কোনো অসংগতি পাওয়া যায়নি (চূড়ান্ত যাচাই সার্ভারে হয়)।</p>
        )}
        {changes.length === 0 ? (
          <p className="text-sm text-[var(--pd-admin-muted)]">কোনো পরিবর্তন নেই।</p>
        ) : (
          <AdminTable headers={["সহগ", "আগে", "এখন"]} rows={changes.slice(0, 80).map((c) => [pathLabel(c.path), shown(c.before), <b key="a">{shown(c.after)}</b>])} />
        )}
      </AdminFormSection>

      {editable ? (
        <AdminFormSection title="সংরক্ষণ">
          <div className="flex flex-wrap gap-2">
            <AdminActionButton type="button" disabled={busy} onClick={() => void save()}>{row ? "খসড়া হালনাগাদ" : "খসড়া তৈরি করুন"}</AdminActionButton>
            <AdminActionButton href={SETS_HREF} variant="secondary">বাতিল</AdminActionButton>
            <AdminActionButton type="button" variant="ghost" onClick={() => { setJsonText(JSON.stringify(coef, null, 2)); setJsonMode((v) => !v); }}>উন্নত: JSON দেখুন/বদলান</AdminActionButton>
          </div>
          {jsonMode ? (
            <div className="mt-3 space-y-2">
              <textarea className={`${input} h-72 font-mono text-xs`} value={jsonText} onChange={(e) => setJsonText(e.target.value)} />
              <AdminActionButton type="button" variant="secondary" onClick={applyJson}>JSON প্রয়োগ করুন</AdminActionButton>
            </div>
          ) : null}
        </AdminFormSection>
      ) : null}

      <AdminFormSection title="রেফারেন্স">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {REFERENCES.map((r) => (<li key={r}>{r}</li>))}
        </ul>
      </AdminFormSection>
    </div>
  );
}

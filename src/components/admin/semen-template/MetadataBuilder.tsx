"use client";

import { Lock, Plus, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminIconButton } from "@/components/admin-ui/AdminRowActions";
import { adminHintClass, adminInputClass } from "@/components/admin-ui/form-styles";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { isCatalogTag, readTemplateTags } from "@/lib/admin-semen/template-tags";

type Row = { clientKey: string; k: string; v: string };

const newRow = (k = "", v = ""): Row => ({ clientKey: crypto.randomUUID(), k, v });

function rowsToJson(rows: Row[]): string {
  const obj: Record<string, string> = {};
  for (const r of rows) {
    const key = r.k.trim();
    if (key) obj[key] = r.v;
  }
  return Object.keys(obj).length === 0 ? "" : JSON.stringify(obj, null, 2);
}

export type MetadataBuilderProps = Readonly<{
  valueJson: string;
  onChange: (jsonText: string) => void;
  disabled?: boolean;
}>;

/** Edits template tags in whichever shape they are stored: see `readTemplateTags`. */
export function MetadataBuilder({ valueJson, onChange, disabled }: MetadataBuilderProps) {
  const { pick } = useAdminI18n();
  const value = useMemo(() => readTemplateTags(valueJson), [valueJson]);

  if (value.kind === "list") {
    return <TagList tags={value.tags} onChange={(tags) => onChange(JSON.stringify(tags, null, 2))} disabled={disabled} />;
  }
  if (value.kind === "opaque") {
    return (
      <div className="space-y-2">
        <p className="text-sm text-[var(--pd-admin-muted)]">
          {pick(
            "এই ট্যাগগুলো এখান থেকে সম্পাদনা করা যায় না। সংরক্ষণ করলে যেমন আছে তেমনই থাকবে।",
            "These tags cannot be edited here. Saving keeps them exactly as they are.",
          )}
        </p>
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-[var(--pd-admin-app-bg)] p-3 text-xs">{valueJson}</pre>
      </div>
    );
  }
  return <KeyValueRows valueJson={valueJson} onChange={onChange} disabled={disabled} />;
}

function TagList({
  tags,
  onChange,
  disabled,
}: Readonly<{ tags: string[]; onChange: (tags: string[]) => void; disabled?: boolean }>) {
  const { pick } = useAdminI18n();
  const [text, setText] = useState("");
  const next = text.trim();

  function add() {
    if (!next || tags.includes(next)) return;
    onChange([...tags, next]);
    setText("");
  }

  return (
    <div className="space-y-3">
      <ul className="flex flex-wrap gap-2">
        {tags.map((tag, i) => (
          <li
            key={`${tag}-${i}`}
            className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-app-bg)] px-2.5 py-1 text-xs"
          >
            <span className="break-all">{tag}</span>
            {isCatalogTag(tag) ? (
              <Lock
                className="size-3 shrink-0 text-[var(--pd-admin-muted)]"
                aria-label={pick("ক্যাটালগের ট্যাগ, মোছা যায় না", "Catalogue tag, cannot be removed")}
              />
            ) : (
              <button
                type="button"
                className="shrink-0 rounded text-[var(--pd-admin-muted)] hover:text-red-600 disabled:opacity-50"
                disabled={disabled}
                onClick={() => onChange(tags.filter((_, idx) => idx !== i))}
                aria-label={pick(`“${tag}” মুছুন`, `Remove “${tag}”`)}
              >
                <X className="size-3.5" aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="flex max-w-md gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // Enter adds the tag; it must not submit the whole template.
            add();
          }}
          className={adminInputClass()}
          disabled={disabled}
          aria-label={pick("নতুন ট্যাগ", "New tag")}
          placeholder={pick("যেমন: tier:premium", "e.g. tier:premium")}
        />
        <AdminActionButton variant="secondary" disabled={disabled || !next} onClick={add}>
          <Plus className="size-4" aria-hidden />
          {pick("যোগ", "Add")}
        </AdminActionButton>
      </div>
      <p className={adminHintClass}>
        {pick(
          "তালার চিহ্ন দেওয়া ট্যাগ দিয়ে ক্যাটালগ এই টেমপ্লেটকে চেনে, তাই সেগুলো মোছা যায় না।",
          "The catalogue finds this template by its locked tags, so they cannot be removed.",
        )}
      </p>
    </div>
  );
}

function KeyValueRows({ valueJson, onChange, disabled }: MetadataBuilderProps) {
  const { pick } = useAdminI18n();
  const [rows, setRows] = useState<Row[]>(() => rowsFrom(valueJson));
  const lastEmittedRef = useRef(valueJson);

  function emit(next: Row[]) {
    const json = rowsToJson(next);
    lastEmittedRef.current = json;
    setRows(next);
    onChange(json);
  }

  // Only a value that did not come from these rows (a loaded template) replaces them.
  useEffect(() => {
    if (valueJson === lastEmittedRef.current) return;
    lastEmittedRef.current = valueJson;
    queueMicrotask(() => setRows(rowsFrom(valueJson)));
  }, [valueJson]);

  const duplicates = useMemo(() => {
    const keys = rows.map((r) => r.k.trim()).filter(Boolean);
    return [...new Set(keys.filter((k, i) => keys.indexOf(k) !== i))];
  }, [rows]);

  const patch = (i: number, change: Partial<Row>) => emit(rows.map((r, idx) => (idx === i ? { ...r, ...change } : r)));

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={r.clientKey} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2rem] items-center gap-2">
            <input
              value={r.k}
              onChange={(e) => patch(i, { k: e.target.value })}
              className={adminInputClass()}
              disabled={disabled}
              aria-label={pick(`সারি ${i + 1}, নাম`, `Row ${i + 1}, name`)}
              aria-invalid={duplicates.includes(r.k.trim()) || undefined}
              placeholder={pick("নাম, যেমন tier", "Name, e.g. tier")}
            />
            <input
              value={r.v}
              onChange={(e) => patch(i, { v: e.target.value })}
              className={adminInputClass()}
              disabled={disabled}
              aria-label={pick(`সারি ${i + 1}, মান`, `Row ${i + 1}, value`)}
              placeholder={pick("মান, যেমন premium", "Value, e.g. premium")}
            />
            <AdminIconButton
              icon={Trash2}
              tone="danger"
              label={pick(`সারি ${i + 1} মুছুন`, `Remove row ${i + 1}`)}
              disabled={disabled || rows.length <= 1}
              onClick={() => emit(rows.filter((_, idx) => idx !== i))}
            />
          </div>
        ))}
      </div>
      {duplicates.length > 0 ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {pick(`একই নাম দুবার আছে: ${duplicates.join(", ")}`, `The same name is used twice: ${duplicates.join(", ")}`)}
        </p>
      ) : null}
      <AdminActionButton variant="secondary" disabled={disabled} onClick={() => emit([...rows, newRow()])}>
        <Plus className="size-4" aria-hidden />
        {pick("সারি যোগ করুন", "Add a row")}
      </AdminActionButton>
    </div>
  );
}

function rowsFrom(json: string): Row[] {
  const value = readTemplateTags(json);
  const rows = value.kind === "object" ? value.entries.map(([k, v]) => newRow(k, v)) : [];
  return rows.length > 0 ? rows : [newRow()];
}

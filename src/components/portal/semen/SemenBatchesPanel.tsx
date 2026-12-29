"use client";

import { Inbox, Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { semenApi, type BatchRow, type BullRow, type ProductionSummary } from "@/lib/portal/semen-api";

import {
  ActionLink,
  Alert,
  Card,
  Empty,
  Field,
  PageHeader,
  StatusPill,
  Table,
  Toolbar,
  fmtDate,
  fmtNumber,
  inputClass,
  selectClass,
  useStepUpAction,
} from "@/components/portal/portal-ui";

const STATUSES = ["", "PENDING_VERIFICATION", "APPROVED", "REJECTED", "EXPIRED", "WITHDRAWN"];

type Draft = {
  batchNo: string;
  bullId: string;
  producedOn: string;
  expiresOn: string;
  strawsTotal: string;
  motilityPostThaw: string;
};

function draftFrom(batch: BatchRow | null): Draft {
  return {
    batchNo: batch?.batchNo ?? "",
    bullId: batch?.bullId ?? "",
    producedOn: batch?.producedOn ? batch.producedOn.slice(0, 10) : "",
    expiresOn: batch?.expiresOn ? batch.expiresOn.slice(0, 10) : "",
    strawsTotal: typeof batch?.strawsTotal === "number" ? String(batch.strawsTotal) : "",
    motilityPostThaw: "",
  };
}

function BatchForm({
  batch,
  bulls,
  onDone,
  onCancel,
}: Readonly<{ batch: BatchRow | null; bulls: BullRow[]; onDone: () => void; onCancel: () => void }>) {
  const { t } = useAdminI18n();
  const [draft, setDraft] = useState<Draft>(() => draftFrom(batch));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const stepUp = useStepUpAction();
  const editing = batch !== null;
  const needsReason = editing && batch.status !== "PENDING_VERIFICATION";

  async function save() {
    setBusy(true);
    setError(null);
    setMessage(null);
    const body: Record<string, unknown> = {};
    if (!editing || draft.batchNo.trim() !== batch.batchNo) {
      if (draft.batchNo.trim()) body.batchNo = draft.batchNo.trim();
    }
    if (!editing || draft.bullId !== (batch.bullId ?? "")) {
      if (draft.bullId) body.bullId = draft.bullId;
    }
    if (draft.producedOn) body.producedOn = new Date(`${draft.producedOn}T00:00:00Z`).toISOString();
    if (draft.expiresOn) body.expiresOn = new Date(`${draft.expiresOn}T00:00:00Z`).toISOString();
    if (draft.strawsTotal.trim()) body.strawsTotal = Number(draft.strawsTotal);
    if (draft.motilityPostThaw.trim()) body.motilityPostThaw = Number(draft.motilityPostThaw);
    if (editing && reason.trim()) body.reason = reason.trim();
    if (editing && Object.keys(body).every((k) => k === "reason")) {
      setBusy(false);
      setError(t("portal.semen.batches.changed"));
      return;
    }
    const r = editing ? await semenApi.updateBatch(batch.batchId, body) : await semenApi.createBatch(body);
    setBusy(false);
    if (!r.ok) {
      setError(r.code === "STEP_UP_REQUIRED" ? t("portal.semen.batches.stepUp") : r.message);
      return;
    }
    setMessage(
      editing
        ? "changeId" in r.data
          ? t("portal.semen.batches.sentReview")
          : t("portal.semen.batches.saved")
        : t("portal.semen.batches.created"),
    );
    onDone();
  }

  return (
    <Card
      className="mb-4"
      title={editing ? t("portal.semen.batches.edit", { no: batch.batchNo }) : t("portal.semen.batches.addTitle")}
    >
      {stepUp.dialog}
      <Alert message={error} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label={t("portal.semen.batches.fieldNo")}>
          <input className={inputClass} value={draft.batchNo} onChange={(e) => setDraft({ ...draft, batchNo: e.target.value })} />
        </Field>
        <Field label={t("portal.semen.batches.fieldBull")}>
          <select className={selectClass} value={draft.bullId} onChange={(e) => setDraft({ ...draft, bullId: e.target.value })}>
            <option value="">{t("portal.semen.batches.notLinked")}</option>
            {bulls.map((bull) => (
              <option key={bull.bullId} value={bull.bullId}>
                {bull.code}
                {bull.name ? ` Â· ${bull.name}` : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("portal.semen.batches.fieldProduced")}>
          <input type="date" className={inputClass} value={draft.producedOn} onChange={(e) => setDraft({ ...draft, producedOn: e.target.value })} />
        </Field>
        <Field label={t("portal.semen.batches.fieldExpires")}>
          <input type="date" className={inputClass} value={draft.expiresOn} onChange={(e) => setDraft({ ...draft, expiresOn: e.target.value })} />
        </Field>
        <Field label={t("portal.semen.batches.fieldStraws")}>
          <input
            type="number"
            min={1}
            className={inputClass}
            value={draft.strawsTotal}
            onChange={(e) => setDraft({ ...draft, strawsTotal: e.target.value })}
          />
        </Field>
        <Field label={t("portal.semen.batches.fieldMotility")}>
          <input
            type="number"
            min={0}
            max={100}
            className={inputClass}
            value={draft.motilityPostThaw}
            onChange={(e) => setDraft({ ...draft, motilityPostThaw: e.target.value })}
          />
        </Field>
        {editing ? (
          <Field
            label={needsReason ? t("portal.semen.bulls.reasonRequired") : t("portal.semen.bulls.reasonOptional")}
          >
            <textarea className={inputClass} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        ) : null}
      </div>
      {message ? <Alert message={message} tone="ok" /> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="portal-button" disabled={busy} onClick={() => void save()}>
          {busy
            ? t("portal.common.saving")
            : needsReason
              ? t("portal.semen.bulls.sendReview")
              : t("portal.common.save")}
        </button>
        <button type="button" className="portal-button portal-button-secondary" onClick={onCancel}>
          {t("portal.common.close")}
        </button>
      </div>
    </Card>
  );
}

/** Batches, plus the month-by-bull production summary the council asks for. */
export function SemenBatchesPanel() {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<BatchRow[] | null>(null);
  const [bulls, setBulls] = useState<BullRow[]>([]);
  const [production, setProduction] = useState<ProductionSummary | null>(null);
  const [months, setMonths] = useState(6);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<BatchRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    void Promise.all([
      semenApi.batches({ ...(status ? { status } : {}) }),
      semenApi.bulls({ page: 1 }),
      semenApi.production(months),
    ]).then(([batches, bullList, summary]) => {
      if (!alive) return;
      if (batches.ok) setRows(batches.data.items);
      else setError(batches.message);
      if (bullList.ok) setBulls(bullList.data.items);
      if (summary.ok) setProduction(summary.data);
    });
    return () => {
      alive = false;
    };
  }, [status, months, attempt]);

  const maxMonth = Math.max(1, ...(production?.months.map((m) => m.total) ?? [1]));

  return (
    <section>
      <PageHeader
        eyebrow={t("portal.nav.groupProduction")}
        title={t("portal.semen.batches.title")}
        description={t("portal.semen.batches.body")}
        actions={
          <button type="button" className="portal-button" onClick={() => { setCreating(true); setEditing(null); }}>
            <Plus size={16} aria-hidden="true" />
            {t("portal.semen.batches.add")}
          </button>
        }
      />

      <Alert message={error} />

      {creating ? (
        <BatchForm batch={null} bulls={bulls} onDone={() => { setCreating(false); reload(); }} onCancel={() => setCreating(false)} />
      ) : null}
      {editing ? (
        <BatchForm
          key={editing.batchId}
          batch={editing}
          bulls={bulls}
          onDone={() => { setEditing(null); reload(); }}
          onCancel={() => setEditing(null)}
        />
      ) : null}

      <Toolbar>
        <Field label={t("portal.common.status")}>
          <select className={selectClass} value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === "" ? t("portal.common.all") : s.replaceAll("_", " ").toLowerCase()}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("portal.semen.batches.window")}>
          <select className={selectClass} value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            {[3, 6, 12, 24].map((m) => (
              <option key={m} value={m}>
                {t("portal.semen.batches.lastMonths", { count: m })}
              </option>
            ))}
          </select>
        </Field>
      </Toolbar>

      {rows === null ? (
        /* A failed read sets the alert above; leaving the loader up would claim the data is still coming. */
        error ? null : <p className="portal-note">{t("portal.common.loading")}</p>
      ) : rows.length === 0 ? (
        <Empty icon={Inbox}>{t("portal.semen.batches.empty")}</Empty>
      ) : (
        <Table
          head={[
            t("portal.semen.batches.colBatch"),
            t("portal.semen.batches.colBull"),
            t("portal.semen.batches.colProduced"),
            t("portal.semen.batches.colExpires"),
            t("portal.semen.batches.colStraws"),
            t("portal.semen.batches.colProducedTotal"),
            t("portal.semen.batches.colInStock"),
            t("portal.common.status"),
            "",
          ]}
        >
          {rows.map((batch) => (
            <tr key={batch.batchId}>
              <td className="portal-cell-strong">{batch.batchNo}</td>
              <td>{batch.bullCode ?? "â€”"}</td>
              <td>{fmtDate(batch.producedOn)}</td>
              <td>{fmtDate(batch.expiresOn)}</td>
              <td className="portal-cell-num">{fmtNumber(batch.strawsTotal)}</td>
              <td className="portal-cell-num">{fmtNumber(batch.producedTotal)}</td>
              <td className="portal-cell-num">{fmtNumber(batch.balance)}</td>
              <td>
                <StatusPill status={batch.status} />
              </td>
              <td className="portal-cell-actions">
                <span className="portal-action-row">
                  <ActionLink
                    onClick={() => { setCreating(false); setEditing(batch); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  >
                    {batch.status === "PENDING_VERIFICATION"
                      ? t("portal.common.edit")
                      : t("portal.semen.bulls.propose")}
                  </ActionLink>
                </span>
              </td>
            </tr>
          ))}
        </Table>
      )}

      {production ? (
        <div className="mt-6">
          <div className="portal-section-head">
            <h2 className="portal-section-title">{t("portal.semen.batches.production")}</h2>
          </div>
          {production.months.length === 0 ? (
            <Empty icon={Inbox}>{t("portal.semen.batches.noProduction")}</Empty>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
              {production.months.map((month) => (
                <div key={month.month} className="portal-card portal-card-body">
                  <div className="mb-2 flex items-baseline justify-between gap-3">
                    <h3 className="portal-card-title">{month.month}</h3>
                    <span className="portal-note">
                      {t("portal.semen.batches.straws", { count: fmtNumber(month.total) })}
                    </span>
                  </div>
                  <div
                    className="mb-3 h-2 rounded-full"
                    style={{ width: `${Math.max(4, Math.round((month.total / maxMonth) * 100))}%`, background: "var(--portal-primary)" }}
                    aria-hidden="true"
                  />
                  {month.byBull.length === 0 ? (
                    <p className="portal-note">{t("portal.semen.batches.nothingThisMonth")}</p>
                  ) : (
                    <ul className="grid gap-1 text-sm">
                      {month.byBull.map((row) => (
                        <li key={`${month.month}-${row.bullId ?? "none"}`} className="flex justify-between gap-2">
                          <span>{row.bullCode ?? t("portal.semen.batches.noBull")}</span>
                          <span className="portal-note">
                            {t("portal.semen.batches.perBull", {
                              straws: fmtNumber(row.straws),
                              batches: row.batches,
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}

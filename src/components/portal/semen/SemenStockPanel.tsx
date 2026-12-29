"use client";

import { Inbox, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { semenApi, type BatchRow, type LedgerRow, type StockRow } from "@/lib/portal/semen-api";

import { usePortalPermission } from "./SemenPageFrame";
import {
  Alert,
  Card,
  Empty,
  Field,
  Notice,
  PageHeader,
  Pagination,
  Segmented,
  StatusPill,
  Table,
  Toolbar,
  fmtDate,
  fmtDateTime,
  fmtNumber,
  inputClass,
  selectClass,
  useStepUpAction,
} from "@/components/portal/portal-ui";

type Mode = "PRODUCE" | "CORRECTION" | "WRITEOFF";

const MODE_COPY: Record<Mode, { titleKey: AdminMessageKey; actionKey: AdminMessageKey; hintKey: AdminMessageKey }> = {
  PRODUCE: {
    titleKey: "portal.semen.stock.produceTitle",
    actionKey: "portal.semen.stock.produceAction",
    hintKey: "portal.semen.stock.produceHint",
  },
  CORRECTION: {
    titleKey: "portal.semen.stock.correctionTitle",
    actionKey: "portal.semen.stock.correctionAction",
    hintKey: "portal.semen.stock.correctionHint",
  },
  WRITEOFF: {
    titleKey: "portal.semen.stock.writeOffTitle",
    actionKey: "portal.semen.stock.writeOffAction",
    hintKey: "portal.semen.stock.writeOffHint",
  },
};

/**
 * Central stock. A movement is the only way a balance changes, so every action here posts one, and correction
 * and write-off ask for a fresh email code (the backend refuses them without it).
 */
export function SemenStockPanel() {
  const { t } = useAdminI18n();
  const [stock, setStock] = useState<StockRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [ledger, setLedger] = useState<LedgerRow[] | null>(null);
  const [ledgerTotal, setLedgerTotal] = useState(0);
  const [ledgerBatch, setLedgerBatch] = useState("");
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState<Mode>("PRODUCE");
  const [form, setForm] = useState({ batchId: "", straws: "", direction: "IN", kind: "EXPIRED", reason: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const stepUp = useStepUpAction();
  const canManage = usePortalPermission("semen.stock.manage");

  useEffect(() => {
    let alive = true;
    void Promise.all([
      semenApi.stock(),
      semenApi.batches({}),
      semenApi.ledger({ ...(ledgerBatch ? { batchId: ledgerBatch } : {}), page }),
    ]).then(([stockResult, batchResult, ledgerResult]) => {
      if (!alive) return;
      if (stockResult.ok) {
        setStock(stockResult.data.items);
        setTotal(stockResult.data.totalStraws);
        setError(null);
      } else {
        setError(stockResult.message);
      }
      if (batchResult.ok) setBatches(batchResult.data.items);
      if (ledgerResult.ok) {
        setLedger(ledgerResult.data.items);
        setLedgerTotal(ledgerResult.data.total);
      } else {
        setLedger([]);
        setLedgerTotal(0);
      }
    });
    return () => {
      alive = false;
    };
  }, [ledgerBatch, page, attempt]);

  async function post() {
    const straws = Number(form.straws);
    if (!form.batchId || !Number.isFinite(straws) || straws < 1 || form.reason.trim().length < 3) {
      setError(t("portal.semen.stock.invalid"));
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    const reason = form.reason.trim();
    const r =
      mode === "PRODUCE"
        ? await semenApi.produce({ batchId: form.batchId, straws, reason })
        : mode === "CORRECTION"
          ? await semenApi.correct({ batchId: form.batchId, straws, direction: form.direction === "OUT" ? "OUT" : "IN", reason })
          : await semenApi.writeOff({ batchId: form.batchId, straws, kind: form.kind === "DAMAGED" ? "DAMAGED" : "EXPIRED", reason });
    setBusy(false);
    if (!r.ok) {
      setError(
        r.code === "STEP_UP_REQUIRED"
          ? t("portal.semen.stock.stepUp")
          : r.code === "INSUFFICIENT_CENTRAL_STOCK"
            ? t("portal.semen.stock.insufficient")
            : r.message,
      );
      return;
    }
    setMessage(
      r.data.replayed
        ? t("portal.semen.stock.replayed")
        : t("portal.semen.stock.done", {
            action: t(MODE_COPY[mode].actionKey),
            balance: fmtNumber(r.data.balanceAfter),
          }),
    );
    setForm({ ...form, straws: "", reason: "" });
    reload();
  }

  const ledgerPages = Math.max(1, Math.ceil(ledgerTotal / 50));

  return (
    <section>
      {stepUp.dialog}
      <PageHeader
        eyebrow={t("portal.nav.groupProduction")}
        title={t("portal.semen.stock.title")}
        description={t("portal.semen.stock.body", { straws: fmtNumber(total), batches: stock?.length ?? 0 })}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={reload}>
            <RefreshCw size={15} aria-hidden="true" />
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />
      <Alert message={message} tone="ok" />

      {stock === null ? (
        <p className="portal-note">{t("portal.common.loading")}</p>
      ) : stock.length === 0 ? (
        <Empty icon={Inbox}>{t("portal.semen.stock.empty")}</Empty>
      ) : (
        <Table
          head={[
            t("portal.semen.stock.colBatch"),
            t("portal.semen.stock.colBull"),
            t("portal.semen.stock.colExpires"),
            t("portal.semen.stock.colProduced"),
            t("portal.semen.stock.colIssued"),
            t("portal.semen.stock.colInStock"),
            t("portal.common.status"),
          ]}
        >
          {stock.map((row) => (
            <tr key={row.batchId}>
              <td className="portal-cell-strong">{row.batchNo}</td>
              <td>{row.bullCode ?? "â€”"}</td>
              <td>{fmtDate(row.expiresOn)}</td>
              <td className="portal-cell-num">{fmtNumber(row.producedTotal)}</td>
              <td className="portal-cell-num">{fmtNumber(row.issuedTotal)}</td>
              <td className="portal-cell-num">{fmtNumber(row.balance)}</td>
              <td>
                <StatusPill status={row.status} />
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Card className="mt-6" title={t(MODE_COPY[mode].titleKey)} subtitle={t(MODE_COPY[mode].hintKey)}>
        {canManage ? null : <Notice message={t("portal.semen.stock.readOnly")} tone="info" />}
        <Segmented
          value={mode}
          onChange={(next) => {
            setMode(next);
            setError(null);
            setMessage(null);
          }}
          options={(Object.keys(MODE_COPY) as Mode[]).map((key) => ({ value: key, label: t(MODE_COPY[key].titleKey) }))}
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t("portal.semen.stock.fieldBatch")}>
            <select className={selectClass} value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
              <option value="">{t("portal.semen.stock.chooseBatch")}</option>
              {batches.map((batch) => (
                <option key={batch.batchId} value={batch.batchId}>
                  {batch.batchNo}
                  {batch.bullCode ? ` Â· ${batch.bullCode}` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("portal.semen.stock.fieldStraws")}>
            <input
              type="number"
              min={1}
              className={inputClass}
              value={form.straws}
              onChange={(e) => setForm({ ...form, straws: e.target.value })}
            />
          </Field>
          {mode === "CORRECTION" ? (
            <Field label={t("portal.semen.stock.fieldDirection")}>
              <select className={selectClass} value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })}>
                <option value="IN">{t("portal.semen.stock.directionIn")}</option>
                <option value="OUT">{t("portal.semen.stock.directionOut")}</option>
              </select>
            </Field>
          ) : null}
          {mode === "WRITEOFF" ? (
            <Field label={t("portal.semen.stock.fieldKind")}>
              <select className={selectClass} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                <option value="EXPIRED">{t("portal.semen.stock.kindExpired")}</option>
                <option value="DAMAGED">{t("portal.semen.stock.kindDamaged")}</option>
              </select>
            </Field>
          ) : null}
          <Field label={mode === "PRODUCE" ? t("portal.semen.stock.fieldNote") : t("portal.semen.stock.fieldReason")}>
            <input
              className={inputClass}
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder={mode === "PRODUCE" ? t("portal.semen.stock.notePh") : t("portal.semen.stock.reasonPh")}
            />
          </Field>
        </div>
        <div className="mt-4">
          <button type="button" className="portal-button" disabled={busy || !canManage} onClick={() => stepUp.run(() => void post())}>
            {busy ? t("portal.semen.stock.posting") : t(MODE_COPY[mode].actionKey)}
          </button>
        </div>
      </Card>

      <div className="mt-6">
        <Toolbar>
          <h2 className="portal-toolbar-title">{t("portal.semen.stock.ledger")}</h2>
          <Field label={t("portal.semen.stock.filterBatch")}>
            <select
              className={selectClass}
              value={ledgerBatch}
              onChange={(e) => { setLedgerBatch(e.target.value); setPage(1); }}
            >
              <option value="">{t("portal.semen.stock.allBatches")}</option>
              {batches.map((batch) => (
                <option key={batch.batchId} value={batch.batchId}>
                  {batch.batchNo}
                </option>
              ))}
            </select>
          </Field>
        </Toolbar>
        {ledger === null ? (
          <p className="portal-note">{t("portal.common.loading")}</p>
        ) : ledger.length === 0 ? (
          <Empty icon={Inbox}>{t("portal.semen.stock.noMovements")}</Empty>
        ) : (
          <Table
            head={[
              t("portal.semen.stock.colWhen"),
              t("portal.semen.stock.colBatch"),
              t("portal.semen.stock.colMovement"),
              t("portal.semen.stock.colChange"),
              t("portal.semen.stock.colBalanceAfter"),
              t("portal.semen.stock.colReason"),
              t("portal.semen.stock.colBy"),
            ]}
          >
            {ledger.map((row) => (
              <tr key={row.movementId}>
                <td>{fmtDateTime(row.createdAt)}</td>
                <td className="portal-cell-strong">{row.batchNo}</td>
                <td>{row.type.replaceAll("_", " ").toLowerCase()}</td>
                <td className="portal-cell-num" style={{ color: row.quantityDelta < 0 ? "var(--portal-danger)" : "var(--portal-ok)" }}>
                  {row.quantityDelta > 0 ? "+" : ""}
                  {fmtNumber(row.quantityDelta)}
                </td>
                <td className="portal-cell-num">{fmtNumber(row.balanceAfter)}</td>
                <td>{row.reason}</td>
                <td className="portal-cell-sub">{row.actorRole.toLowerCase()}</td>
              </tr>
            ))}
          </Table>
        )}
        <Pagination
          page={page}
          pages={ledgerPages}
          onPrev={() => setPage((p) => p - 1)}
          onNext={() => setPage((p) => p + 1)}
        />
      </div>
    </section>
  );
}

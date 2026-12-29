"use client";

import { Inbox, RefreshCw, Search, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import {
  semenApi,
  type IssueRow,
  type StockRow,
  type TechnicianActivityFilter,
  type TechnicianFilters,
  type TechnicianListPage,
  type TechnicianStatusFilter,
  type TechnicianStockFilter,
  type TechnicianSummary,
} from "@/lib/portal/semen-api";

import { usePortalPermission } from "./SemenPageFrame";
import { RiskChips, Since, TechnicianLink, areaLine } from "./technician-ui";
import {
  ActionLink,
  Alert,
  Card,
  Empty,
  Field,
  PageHeader,
  Pagination,
  Segmented,
  Stat,
  StatusPill,
  Table,
  Toolbar,
  fmtDateTime,
  fmtNumber,
  inputClass,
  selectClass,
  useStepUpAction,
} from "@/components/portal/portal-ui";

const ISSUE_STATUSES = ["", "IN_TRANSIT", "CONFIRMED", "DISPUTED", "CANCELLED"];

const STATUS_OPTIONS: { value: "" | TechnicianStatusFilter; key: AdminMessageKey }[] = [
  { value: "", key: "portal.common.all" },
  { value: "ACTIVE", key: "portal.semen.tech.filterActive" },
  { value: "REQUESTED", key: "portal.semen.tech.filterRequested" },
  { value: "INVITED", key: "portal.semen.tech.filterInvited" },
  { value: "SUSPENDED", key: "portal.semen.tech.filterSuspended" },
  { value: "ENDED", key: "portal.semen.tech.filterEnded" },
];

const STOCK_OPTIONS: { value: "" | TechnicianStockFilter; key: AdminMessageKey }[] = [
  { value: "", key: "portal.semen.tech.anyStock" },
  { value: "OK", key: "portal.semen.tech.stockOk" },
  { value: "LOW", key: "portal.semen.tech.stockLow" },
  { value: "EMPTY", key: "portal.semen.tech.stockEmpty" },
];

const ACTIVITY_OPTIONS: { value: "" | TechnicianActivityFilter; key: AdminMessageKey }[] = [
  { value: "", key: "portal.semen.tech.anyActivity" },
  { value: "TODAY", key: "portal.semen.tech.actToday" },
  { value: "7D", key: "portal.semen.tech.act7d" },
  { value: "30D", key: "portal.semen.tech.act30d" },
  { value: "IDLE_14D", key: "portal.semen.tech.actIdle" },
];

const PAGE_SIZE = 25;

/** The filter set as it lives in the URL, so a supervisor can send a colleague the exact view they are looking at. */
type FilterState = {
  q: string;
  status: "" | TechnicianStatusFilter;
  district: string;
  upazila: string;
  stock: "" | TechnicianStockFilter;
  activity: "" | TechnicianActivityFilter;
  hasOpenIssue: boolean;
  page: number;
};

const EMPTY_FILTERS: FilterState = {
  q: "",
  status: "",
  district: "",
  upazila: "",
  stock: "",
  activity: "",
  hasOpenIssue: false,
  page: 1,
};

const toApiFilters = (state: FilterState): TechnicianFilters => ({
  ...(state.q.trim() ? { q: state.q.trim() } : {}),
  ...(state.status ? { status: state.status } : {}),
  ...(state.district ? { district: state.district } : {}),
  ...(state.upazila ? { upazila: state.upazila } : {}),
  ...(state.stock ? { stock: state.stock } : {}),
  ...(state.activity ? { activity: state.activity } : {}),
  ...(state.hasOpenIssue ? { hasOpenIssue: true } : {}),
  page: state.page,
  pageSize: PAGE_SIZE,
});

/** Reads the filter set back off the address bar. Anything unrecognised is dropped rather than sent onward. */
function fromSearch(search: string): FilterState {
  const params = new URLSearchParams(search);
  const status = params.get("status") ?? "";
  const stock = params.get("stock") ?? "";
  const activity = params.get("activity") ?? "";
  const page = Number(params.get("page") ?? "1");
  return {
    q: params.get("q") ?? "",
    status: STATUS_OPTIONS.some((option) => option.value === status) ? (status as "" | TechnicianStatusFilter) : "",
    district: params.get("district") ?? "",
    upazila: params.get("upazila") ?? "",
    stock: STOCK_OPTIONS.some((option) => option.value === stock) ? (stock as "" | TechnicianStockFilter) : "",
    activity: ACTIVITY_OPTIONS.some((option) => option.value === activity)
      ? (activity as "" | TechnicianActivityFilter)
      : "",
    hasOpenIssue: params.get("issue") === "1",
    page: Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1,
  };
}

function toSearch(state: FilterState): string {
  const params = new URLSearchParams();
  if (state.q.trim()) params.set("q", state.q.trim());
  if (state.status) params.set("status", state.status);
  if (state.district) params.set("district", state.district);
  if (state.upazila) params.set("upazila", state.upazila);
  if (state.stock) params.set("stock", state.stock);
  if (state.activity) params.set("activity", state.activity);
  if (state.hasOpenIssue) params.set("issue", "1");
  if (state.page > 1) params.set("page", String(state.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

/**
 * The field-team register.
 *
 * One screen answers the six questions a company rep actually opens it for: who is active, where they are, which
 * bull is running out, who has gone quiet, what is still in transit, and who is waiting on the company to answer.
 * Rows arrive risk-sorted from the server, so the technician who needs a call is at the top without anyone setting
 * a sort control first.
 *
 * Nothing here suspends or deletes anybody. Suspension and removal are requests the platform reviews; the buttons
 * say so, and the request lane below the register shows what happened to each one.
 */
export function SemenTechniciansPanel() {
  const { t } = useAdminI18n();
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [list, setList] = useState<TechnicianListPage | null>(null);
  const [summary, setSummary] = useState<TechnicianSummary | null>(null);
  const [issues, setIssues] = useState<IssueRow[] | null>(null);
  const [stock, setStock] = useState<StockRow[]>([]);
  const [activeChoices, setActiveChoices] = useState<{ linkId: string; label: string }[]>([]);
  const [issueStatus, setIssueStatus] = useState("");
  const [invite, setInvite] = useState({ technicianEmail: "", internalCode: "", note: "" });
  const [issue, setIssue] = useState({ linkId: "", batchId: "", straws: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const stepUp = useStepUpAction();
  const canManage = usePortalPermission("semen.technicians.manage");
  const canDispatch = usePortalPermission("semen.dispatch");

  // The address bar is read once, on mount: reading it during render would make the server and the client disagree
  // about the first paint, and every filter here is a client concern anyway.
  const hydrated = useRef(false);
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    const next = fromSearch(window.location.search);
    setFilters((current) => ({ ...current, ...next }));
  }, []);

  // The search box is debounced so a five-letter name is one request, not five.
  const [searchDraft, setSearchDraft] = useState("");
  useEffect(() => {
    if (!hydrated.current) return;
    const handle = window.setTimeout(() => {
      setFilters((current) => (current.q === searchDraft ? current : { ...current, q: searchDraft, page: 1 }));
    }, 320);
    return () => window.clearTimeout(handle);
  }, [searchDraft]);

  useEffect(() => {
    if (!hydrated.current) return;
    const next = toSearch(filters);
    window.history.replaceState(null, "", `${window.location.pathname}${next}`);
  }, [filters]);

  useEffect(() => {
    let alive = true;
    void Promise.all([
      semenApi.technicians(toApiFilters(filters)),
      semenApi.technicianSummary(),
      semenApi.issues(issueStatus ? { status: issueStatus } : {}),
      semenApi.stock(),
      semenApi.technicians({ status: "ACTIVE", pageSize: 100 }),
    ]).then(([listResult, summaryResult, issueResult, stockResult, choicesResult]) => {
      if (!alive) return;
      if (listResult.ok) setList(listResult.data);
      else setError(listResult.message);
      if (summaryResult.ok) setSummary(summaryResult.data);
      if (issueResult.ok) setIssues(issueResult.data.items);
      else setIssues([]);
      if (stockResult.ok) setStock(stockResult.data.items);
      if (choicesResult.ok) {
        setActiveChoices(
          choicesResult.data.items.map((row) => ({
            linkId: row.linkId,
            label: row.displayName ?? row.internalCode ?? row.linkId,
          })),
        );
      }
    });
    return () => {
      alive = false;
    };
  }, [filters, issueStatus, attempt]);

  const inStock = stock.filter((row) => row.balance > 0);
  const applications = useMemo(
    () => (list?.items ?? []).filter((row) => row.status === "REQUESTED"),
    [list],
  );
  const totalPages = list ? Math.max(1, Math.ceil(list.total / list.pageSize)) : 1;

  function update(patch: Partial<FilterState>) {
    setFilters((current) => ({ ...current, ...patch, page: patch.page ?? 1 }));
  }

  function clearFilters() {
    setSearchDraft("");
    setFilters(EMPTY_FILTERS);
  }

  async function sendInvite() {
    if (!invite.technicianEmail.trim()) {
      setError(t("portal.semen.tech.noEmail"));
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.inviteTechnician({
      technicianEmail: invite.technicianEmail.trim(),
      ...(invite.internalCode.trim() ? { internalCode: invite.internalCode.trim() } : {}),
      ...(invite.note.trim() ? { note: invite.note.trim() } : {}),
    });
    setBusy(false);
    if (!r.ok) {
      setError(r.code === "STEP_UP_REQUIRED" ? t("portal.semen.tech.stepUpInvite") : r.message);
      return;
    }
    setMessage(t("portal.semen.tech.inviteSent"));
    setInvite({ technicianEmail: "", internalCode: "", note: "" });
    reload();
  }

  async function endLink(linkId: string, label: string) {
    const reason = window.prompt(t("portal.semen.tech.endPrompt", { name: label }));
    if (reason === null) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.endLink(linkId, reason.trim());
    setBusy(false);
    if (!r.ok) {
      setError(r.code === "STEP_UP_REQUIRED" ? t("portal.common.stepUpRetry") : r.message);
      return;
    }
    setMessage(t("portal.semen.tech.linkEnded"));
    reload();
  }

  async function requestDecision(linkId: string, label: string, kind: "SUSPEND" | "DELETE") {
    const reason = window.prompt(
      t(kind === "SUSPEND" ? "portal.semen.tech.suspendPrompt" : "portal.semen.tech.removePrompt", { name: label }),
    );
    if (reason === null) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const r =
      kind === "SUSPEND"
        ? await semenApi.requestSuspension(linkId, reason.trim())
        : await semenApi.requestRemoval(linkId, reason.trim());
    setBusy(false);
    if (!r.ok) {
      setError(r.code === "STEP_UP_REQUIRED" ? t("portal.common.stepUpRetry") : r.message);
      return;
    }
    setMessage(t("portal.semen.tech.requestSent"));
    reload();
  }

  async function answerApplication(linkId: string, label: string, accept: boolean) {
    const reason = accept ? undefined : window.prompt(t("portal.semen.tech.declinePrompt", { name: label }));
    if (!accept && reason === null) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.respondToApplication(linkId, accept, reason?.trim() ?? undefined);
    setBusy(false);
    if (!r.ok) {
      setError(r.code === "STEP_UP_REQUIRED" ? t("portal.common.stepUpRetry") : r.message);
      return;
    }
    setMessage(t(accept ? "portal.semen.tech.accepted" : "portal.semen.tech.declined"));
    reload();
  }

  async function sendIssue() {
    const straws = Number(issue.straws);
    if (!issue.linkId || !issue.batchId || !Number.isFinite(straws) || straws < 1) {
      setError(t("portal.semen.tech.invalidIssue"));
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.createIssue({
      linkId: issue.linkId,
      batchId: issue.batchId,
      straws,
      ...(issue.note.trim() ? { note: issue.note.trim() } : {}),
    });
    setBusy(false);
    if (!r.ok) {
      setError(
        r.code === "STEP_UP_REQUIRED"
          ? t("portal.semen.tech.stepUpIssue")
          : r.code === "INSUFFICIENT_CENTRAL_STOCK"
            ? t("portal.semen.tech.issueInsufficient")
            : r.message,
      );
      return;
    }
    setMessage(
      r.data.status === "CONFIRMED" ? t("portal.semen.tech.issueConfirmed") : t("portal.semen.tech.issuePending"),
    );
    setIssue({ ...issue, straws: "", note: "" });
    reload();
  }

  async function cancelIssue(row: IssueRow) {
    const reason = window.prompt(t("portal.semen.tech.cancelPrompt"));
    if (reason === null) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.cancelIssue(row.issueId, reason.trim());
    setBusy(false);
    if (!r.ok) {
      setError(r.code === "STEP_UP_REQUIRED" ? t("portal.common.stepUpRetry") : r.message);
      return;
    }
    setMessage(t("portal.semen.tech.issueCancelled"));
    reload();
  }

  return (
    <section>
      {stepUp.dialog}
      <PageHeader
        eyebrow={t("portal.nav.groupField")}
        title={t("portal.semen.tech.title")}
        description={t("portal.semen.tech.body")}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={reload}>
            <RefreshCw size={15} aria-hidden="true" />
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />
      <Alert message={message} tone="ok" />

      {summary ? (
        <div className="portal-module-grid">
          <Stat
            icon={Users}
            label={t("portal.semen.tech.kpiActive")}
            value={fmtNumber(summary.active)}
            hint={
              summary.invited + summary.requested === 0
                ? t("portal.semen.tech.kpiActiveHintNone")
                : t("portal.semen.tech.kpiActiveHint", {
                    invited: summary.invited,
                    requested: summary.requested,
                  })
            }
          />
          <Stat
            label={t("portal.semen.tech.kpiField")}
            value={fmtNumber(summary.strawsInField)}
            hint={
              summary.expiringStraws > 0
                ? t("portal.semen.tech.kpiFieldExpiring", {
                    straws: summary.expiringStraws,
                    lots: summary.expiringLots,
                  })
                : t("portal.semen.tech.kpiFieldClear")
            }
          />
          <Stat
            label={t("portal.semen.tech.kpiAttention")}
            value={fmtNumber(summary.emptyTechnicians + summary.lowStockTechnicians)}
            hint={t("portal.semen.tech.kpiAttentionHint", {
              empty: summary.emptyTechnicians,
              low: summary.lowStockTechnicians,
            })}
          />
          <Stat
            label={t("portal.semen.tech.kpiIdle")}
            value={fmtNumber(summary.idleTechnicians)}
            hint={t("portal.semen.tech.kpiIdleHint")}
          />
          <Stat
            label={t("portal.semen.tech.kpiTransit")}
            value={fmtNumber(summary.openConsignments)}
            hint={t("portal.semen.tech.kpiTransitHint", { straws: summary.openConsignmentStraws })}
          />
          <Stat
            label={t("portal.semen.tech.kpiRequests")}
            value={fmtNumber(summary.pendingRequests)}
            hint={
              summary.bullsOutOfStock > 0
                ? t("portal.semen.tech.kpiRequestsOutOfStock", { bulls: summary.bullsOutOfStock })
                : t("portal.semen.tech.kpiRequestsNone")
            }
          />
        </div>
      ) : null}

      {applications.length > 0 ? (
        <div className="mt-6">
          <Card title={t("portal.semen.tech.applicationsTitle")} subtitle={t("portal.semen.tech.applicationsBody")}>
            <Table
              bare
              head={[
                t("portal.semen.tech.colTechnician"),
                t("portal.semen.tech.colArea"),
                t("portal.semen.tech.colApplied"),
                t("portal.semen.tech.colApplicationNote"),
                "",
              ]}
            >
              {applications.map((row) => {
                const label = row.displayName ?? row.internalCode ?? t("portal.semen.tech.unnamed");
                return (
                  <tr key={row.linkId}>
                    <td>
                      <TechnicianLink linkId={row.linkId} name={row.displayName} code={row.internalCode} />
                      <span className="portal-cell-sub">{fmtDateTime(row.appliedAt)}</span>
                    </td>
                    <td>{areaLine(row) || "—"}</td>
                    <td>
                      <Since iso={row.appliedAt} />
                    </td>
                    <td className="portal-cell-quote">{row.applicationNote ?? "—"}</td>
                    <td className="portal-cell-actions">
                      <span className="portal-action-row">
                        <ActionLink
                          disabled={busy || !canManage}
                          onClick={() => stepUp.run(() => void answerApplication(row.linkId, label, true))}
                        >
                          {t("portal.semen.tech.accept")}
                        </ActionLink>
                        <ActionLink
                          tone="danger"
                          disabled={busy || !canManage}
                          onClick={() => stepUp.run(() => void answerApplication(row.linkId, label, false))}
                        >
                          {t("portal.semen.tech.decline")}
                        </ActionLink>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </Table>
          </Card>
        </div>
      ) : null}

      <div className="mt-6">
        <Toolbar>
          <div className="portal-field" style={{ minWidth: "16rem" }}>
            <span className="portal-label">{t("portal.common.search")}</span>
            <div className="portal-row">
              <Search size={15} aria-hidden="true" className="portal-muted" />
              <input
                className={inputClass}
                value={searchDraft}
                placeholder={t("portal.semen.tech.phSearch")}
                onChange={(e) => setSearchDraft(e.target.value)}
              />
            </div>
          </div>
          <Field label={t("portal.common.status")}>
            <select
              className={selectClass}
              value={filters.status}
              onChange={(e) => update({ status: e.target.value as "" | TechnicianStatusFilter })}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.key)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("portal.semen.tech.colDistrict")}>
            <select
              className={selectClass}
              value={filters.district}
              onChange={(e) => update({ district: e.target.value, upazila: "" })}
            >
              <option value="">{t("portal.semen.tech.allDistricts")}</option>
              {(list?.facets.districts ?? []).map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("portal.semen.tech.colUpazila")}>
            <select className={selectClass} value={filters.upazila} onChange={(e) => update({ upazila: e.target.value })}>
              <option value="">{t("portal.semen.tech.allUpazilas")}</option>
              {(list?.facets.upazilas ?? []).map((upazila) => (
                <option key={upazila} value={upazila}>
                  {upazila}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("portal.semen.tech.colOnHand")}>
            <select
              className={selectClass}
              value={filters.stock}
              onChange={(e) => update({ stock: e.target.value as "" | TechnicianStockFilter })}
            >
              {STOCK_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.key)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("portal.semen.tech.colLastActive")}>
            <select
              className={selectClass}
              value={filters.activity}
              onChange={(e) => update({ activity: e.target.value as "" | TechnicianActivityFilter })}
            >
              {ACTIVITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.key)}
                </option>
              ))}
            </select>
          </Field>
          <div className="portal-field">
            <span className="portal-label">{t("portal.semen.tech.colOpenIssue")}</span>
            <Segmented
              options={[
                { value: "no", label: t("portal.common.all") },
                { value: "yes", label: t("portal.semen.tech.inTransitOnly") },
              ]}
              value={filters.hasOpenIssue ? "yes" : "no"}
              onChange={(value) => update({ hasOpenIssue: value === "yes" })}
            />
          </div>
          <div className="portal-toolbar-spacer" />
          <button type="button" className="portal-button portal-button-quiet portal-button-sm" onClick={clearFilters}>
            {t("portal.semen.tech.clearFilters")}
          </button>
          <span className="portal-toolbar-note">{t("portal.semen.tech.filterCount", { count: list?.total ?? 0 })}</span>
        </Toolbar>

        {list === null ? (
          <p className="portal-note">{t("portal.common.loading")}</p>
        ) : list.items.length === 0 ? (
          <Empty icon={Inbox} title={t("portal.semen.tech.noMatch")} body={t("portal.semen.tech.noMatchBody")} />
        ) : (
          <>
            <Table
              head={[
                t("portal.semen.tech.colTechnician"),
                t("portal.semen.tech.colArea"),
                t("portal.common.status"),
                t("portal.semen.tech.colRisk"),
                t("portal.semen.tech.colOnHand"),
                t("portal.semen.tech.colServices"),
                t("portal.semen.tech.colLastActive"),
                "",
              ]}
            >
              {list.items.map((row) => {
                const label = row.displayName ?? row.internalCode ?? t("portal.semen.tech.unnamed");
                return (
                  <tr key={row.linkId}>
                    <td>
                      <TechnicianLink linkId={row.linkId} name={row.displayName} code={row.internalCode} />
                      <span className="portal-cell-sub">
                        {row.internalCode
                          ? t("portal.semen.tech.code", { code: row.internalCode })
                          : t("portal.semen.tech.technician", { status: row.technicianStatus.toLowerCase() })}
                      </span>
                    </td>
                    <td>
                      {areaLine(row) || "—"}
                      <span className="portal-cell-sub">
                        {t("portal.semen.tech.bullsHeld", { bulls: row.bullsHeld })}
                      </span>
                    </td>
                    <td>
                      <StatusPill status={row.status} />
                      {row.technicianStatus === "SUSPENDED" && row.status !== "SUSPENDED" ? (
                        <span className="portal-cell-sub">{t("portal.semen.tech.suspendedOnPlatform")}</span>
                      ) : null}
                    </td>
                    <td>
                      <RiskChips risks={row.risks} />
                    </td>
                    <td className="portal-cell-num">
                      {fmtNumber(row.strawsOnHand)}
                      <span className="portal-cell-sub">
                        {t("portal.semen.tech.onHandDetail", {
                          reserved: row.reservedOnHand,
                          expiring: row.expiringStraws,
                        })}
                      </span>
                    </td>
                    <td className="portal-cell-num">{fmtNumber(row.services30d)}</td>
                    <td>
                      <Since iso={row.lastActiveAt} />
                    </td>
                    <td className="portal-cell-actions">
                      <span className="portal-action-row">
                        <Link className="portal-link" href={`/portal/semen/technicians/${encodeURIComponent(row.linkId)}`}>
                          {t("portal.semen.tech.open")}
                        </Link>
                        {canManage && (row.status === "ACTIVE" || row.status === "INVITED") ? (
                          <ActionLink tone="danger" disabled={busy} onClick={() => stepUp.run(() => void endLink(row.linkId, label))}>
                            {t("portal.semen.tech.endLink")}
                          </ActionLink>
                        ) : null}
                        {canManage && row.status === "ACTIVE" ? (
                          <ActionLink disabled={busy} onClick={() => stepUp.run(() => void requestDecision(row.linkId, label, "SUSPEND"))}>
                            {t("portal.semen.tech.requestSuspend")}
                          </ActionLink>
                        ) : null}
                        {canManage && row.status === "ACTIVE" ? (
                          <ActionLink
                            tone="danger"
                            disabled={busy}
                            onClick={() => stepUp.run(() => void requestDecision(row.linkId, label, "DELETE"))}
                          >
                            {t("portal.semen.tech.requestRemove")}
                          </ActionLink>
                        ) : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </Table>
            <Pagination
              page={list.page}
              pages={totalPages}
              onPrev={() => update({ page: Math.max(1, list.page - 1) })}
              onNext={() => update({ page: Math.min(totalPages, list.page + 1) })}
            />
            {list.truncated ? (
              <p className="portal-toolbar-note">{t("portal.semen.tech.truncated")}</p>
            ) : null}
          </>
        )}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title={t("portal.semen.tech.inviteTitle")} subtitle={t("portal.semen.tech.inviteBody")}>
          <div className="grid gap-3">
            <Field label={t("portal.semen.tech.fieldEmail")}>
              <input
                className={inputClass}
                type="email"
                value={invite.technicianEmail}
                onChange={(e) => setInvite({ ...invite, technicianEmail: e.target.value })}
                placeholder={t("portal.semen.tech.phEmail")}
              />
            </Field>
            <Field label={t("portal.semen.tech.fieldInternalCode")}>
              <input
                className={inputClass}
                value={invite.internalCode}
                onChange={(e) => setInvite({ ...invite, internalCode: e.target.value })}
                placeholder={t("portal.semen.tech.phInternalCode")}
              />
            </Field>
            <Field label={t("portal.semen.tech.fieldNote")}>
              <input
                className={inputClass}
                value={invite.note}
                onChange={(e) => setInvite({ ...invite, note: e.target.value })}
              />
            </Field>
          </div>
          <div className="mt-4">
            <button type="button" className="portal-button" disabled={busy || !canManage} onClick={() => stepUp.run(() => void sendInvite())}>
              {busy ? t("portal.semen.tech.sending") : t("portal.semen.tech.sendInvite")}
            </button>
          </div>
        </Card>

        <Card title={t("portal.semen.tech.issueTitle")} subtitle={t("portal.semen.tech.issueBody")}>
          {activeChoices.length === 0 || inStock.length === 0 ? (
            <Empty icon={Inbox}>{t("portal.semen.tech.issueEmpty")}</Empty>
          ) : (
            <>
              <div className="grid gap-3">
                <Field label={t("portal.semen.tech.fieldTechnician")}>
                  <select className={selectClass} value={issue.linkId} onChange={(e) => setIssue({ ...issue, linkId: e.target.value })}>
                    <option value="">{t("portal.semen.tech.chooseTechnician")}</option>
                    {activeChoices.map((row) => (
                      <option key={row.linkId} value={row.linkId}>
                        {row.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("portal.semen.stock.fieldBatch")}>
                  <select className={selectClass} value={issue.batchId} onChange={(e) => setIssue({ ...issue, batchId: e.target.value })}>
                    <option value="">{t("portal.semen.tech.chooseBatch")}</option>
                    {inStock.map((row) => (
                      <option key={row.batchId} value={row.batchId}>
                        {t("portal.semen.tech.inStock", { batch: row.batchNo, balance: fmtNumber(row.balance) })}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("portal.semen.stock.fieldStraws")}>
                  <input
                    type="number"
                    min={1}
                    className={inputClass}
                    value={issue.straws}
                    onChange={(e) => setIssue({ ...issue, straws: e.target.value })}
                  />
                </Field>
                <Field label={t("portal.semen.tech.fieldNote")}>
                  <input
                    className={inputClass}
                    value={issue.note}
                    onChange={(e) => setIssue({ ...issue, note: e.target.value })}
                  />
                </Field>
              </div>
              <div className="mt-4">
                <button type="button" className="portal-button" disabled={busy || !canDispatch} onClick={() => stepUp.run(() => void sendIssue())}>
                  {busy ? t("portal.semen.tech.issuing") : t("portal.semen.tech.issue")}
                </button>
              </div>
            </>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Toolbar>
          <h2 className="portal-toolbar-title">{t("portal.semen.tech.issues")}</h2>
          <Field label={t("portal.common.status")}>
            <select className={selectClass} value={issueStatus} onChange={(e) => setIssueStatus(e.target.value)}>
              {ISSUE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === "" ? t("portal.common.all") : s.replaceAll("_", " ").toLowerCase()}
                </option>
              ))}
            </select>
          </Field>
        </Toolbar>
        {issues === null ? (
          <p className="portal-note">{t("portal.common.loading")}</p>
        ) : issues.length === 0 ? (
          <Empty icon={Inbox}>{t("portal.semen.tech.noIssues")}</Empty>
        ) : (
          <Table
            head={[
              t("portal.semen.tech.colWhen"),
              t("portal.semen.tech.colTechnician"),
              t("portal.semen.stock.colBatch"),
              t("portal.semen.batches.colStraws"),
              t("portal.semen.tech.colConfirmed"),
              t("portal.common.status"),
              "",
            ]}
          >
            {issues.map((row) => (
              <tr key={row.issueId}>
                <td>{fmtDateTime(row.issuedAt)}</td>
                <td>{row.technicianName ?? "—"}</td>
                <td>
                  <span className="portal-cell-strong">{row.batchNo}</span>
                  <span className="portal-cell-sub">{row.bullCode ?? t("portal.semen.tech.noBull")}</span>
                </td>
                <td className="portal-cell-num">{fmtNumber(row.quantityIssued)}</td>
                <td className="portal-cell-num">{row.quantityConfirmed === null ? "—" : fmtNumber(row.quantityConfirmed)}</td>
                <td>
                  <StatusPill status={row.status} />
                  {row.disputeReason ? (
                    <span className="portal-cell-sub" style={{ color: "var(--portal-danger)" }}>
                      {row.disputeReason}
                    </span>
                  ) : null}
                </td>
                <td className="portal-cell-actions">
                  {(row.status === "IN_TRANSIT" || row.status === "DISPUTED") && canDispatch ? (
                    <span className="portal-action-row">
                      <ActionLink tone="danger" disabled={busy} onClick={() => stepUp.run(() => void cancelIssue(row))}>
                        {t("portal.common.cancel")}
                      </ActionLink>
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </section>
  );
}

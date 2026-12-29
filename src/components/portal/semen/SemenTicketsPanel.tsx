"use client";

import { Inbox, RefreshCw, Send } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { portalFetch, post } from "@/lib/portal/api";

import { usePortalPermission } from "./SemenPageFrame";
import { Alert, Card, Empty, Field, Loading, PageHeader, StatusPill, Table, fmtDateTime, inputClass } from "@/components/portal/portal-ui";

type Ticket = {
  id: string;
  subject: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
  slaDueAt: string | null;
};

/** The company's own support threads: what was raised, what state it is in, and a form to open another. */
export function SemenTicketsPanel() {
  const { t } = useAdminI18n();
  const canWrite = usePortalPermission("support.ticket.write");
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    portalFetch<{ items: Ticket[] }>("semen/tickets").then((r) => {
      if (!alive) return;
      if (r.ok) {
        setTickets(r.data.items);
        setError(null);
      } else {
        setError(r.message);
      }
    });
    return () => {
      alive = false;
    };
  }, [attempt]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await post("semen/tickets", { subject, description, priority: "MEDIUM" });
    setBusy(false);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    setSubject("");
    setDescription("");
    setMessage(t("portal.tickets.done"));
    reload();
  }

  return (
    <section>
      <PageHeader
        eyebrow={t("portal.nav.groupAdministration")}
        title={t("portal.page.semenTickets")}
        description={t("portal.semen.tickets.body")}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={reload}>
            <RefreshCw size={15} aria-hidden="true" />
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />
      <Alert message={message} tone="ok" />

      {tickets === null ? (
        error ? null : <Loading />
      ) : tickets.length === 0 ? (
        <Empty
          icon={Inbox}
          title={t("portal.semen.tickets.emptyTitle")}
          body={t("portal.semen.tickets.emptyBody")}
        />
      ) : (
        <Table
          head={[
            t("portal.semen.tickets.colSubject"),
            t("portal.semen.tickets.colStatus"),
            t("portal.semen.tickets.colPriority"),
            t("portal.semen.tickets.colRaised"),
            t("portal.semen.tickets.colUpdated"),
          ]}
        >
          {tickets.map((ticket) => (
            <tr key={ticket.id}>
              <td>
                <span className="portal-cell-strong">{ticket.subject}</span>
                <span className="portal-cell-sub">{ticket.id}</span>
              </td>
              <td>
                <StatusPill status={ticket.status} />
              </td>
              <td>
                <StatusPill status={ticket.priority} />
              </td>
              <td className="portal-cell-sub">{fmtDateTime(ticket.createdAt)}</td>
              <td className="portal-cell-sub">{fmtDateTime(ticket.updatedAt)}</td>
            </tr>
          ))}
        </Table>
      )}

      <div className="mt-4">
        <Card title={t("portal.tickets.open")}>
          {canWrite ? (
            <form className="grid gap-3" onSubmit={submit}>
              <Field label={t("portal.tickets.subject")}>
                <input
                  required
                  minLength={3}
                  maxLength={200}
                  className={inputClass}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </Field>
              <Field label={t("portal.tickets.describe")}>
                <textarea
                  required
                  minLength={5}
                  maxLength={5000}
                  rows={5}
                  className={inputClass}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </Field>
              <div>
                <button
                  type="submit"
                  className="portal-button"
                  disabled={busy || !subject.trim() || !description.trim()}
                >
                  <Send size={15} aria-hidden="true" />
                  {t("portal.tickets.submit")}
                </button>
              </div>
            </form>
          ) : (
            <p className="portal-note">{t("portal.semen.tickets.noWrite")}</p>
          )}
        </Card>
      </div>
    </section>
  );
}

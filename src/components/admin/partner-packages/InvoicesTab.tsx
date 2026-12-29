"use client";

import { Banknote, Check, Undo2, X } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { RowMenu, technicianDate, TechnicianSearch, TechnicianTabs, useAdminList } from "@/components/admin/ai-technicians/technician-ui";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { Field } from "./Field";
import { PagedTable } from "./PagedTable";
import { PageModal } from "./PageModal";
import { INVOICE_STATUS, METHOD_NAMES, monthName, PACKAGES_URL, useSave, type Invoice, type Paged } from "./shared";

type Filter = "SUBMITTED" | "DUE" | "PAID" | "WAIVED" | "DUPLICATE" | "ALL";
type Action = "APPROVE" | "REJECT" | "WAIVE" | "RECORD";

const muted = "block text-xs text-[var(--pd-admin-muted)]";

export function InvoicesTab({ duplicates, onChanged }: Readonly<{ duplicates: number; onChanged: () => Promise<void> }>) {
  const { lang, pick, n } = useAdminI18n();
  const [filter, setFilter] = useState<Filter>("SUBMITTED");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<{ invoice: Invoice; action: Action } | null>(null);

  const params = new URLSearchParams({ page: String(page) });
  if (filter !== "ALL") params.set("status", filter);
  if (q) params.set("q", q);
  const list = useAdminList<Paged<Invoice>>(`${PACKAGES_URL}/invoices?${params}`);

  const method = (code: string | null) => (code ? pick(...(METHOD_NAMES[code] ?? [code, code])) : "");
  const actions = (invoice: Invoice) => {
    const item = (action: Action, label: string, icon: typeof Check, danger = false) => ({
      key: action,
      label,
      icon,
      danger,
      onSelect: () => setOpen({ invoice, action }),
    });
    return [
      ...(invoice.status === "SUBMITTED"
        ? [item("APPROVE", pick("টাকা পাওয়া গেছে", "Payment received"), Check), item("REJECT", pick("পেমেন্ট মেলেনি", "Payment not found"), X, true)]
        : []),
      ...(invoice.status === "DUE" ? [item("RECORD", pick("টাকা জমা লিখুন", "Record a payment"), Banknote)] : []),
      ...(invoice.status === "DUE" && invoice.type === "MONTHLY" ? [item("WAIVE", pick("বিল মওকুফ", "Waive the bill"), Undo2)] : []),
    ];
  };

  return (
    <AdminCard flush>
      <div className="space-y-4 border-b border-[var(--pd-admin-border)] px-6 py-4">
        <TechnicianTabs
          label={pick("অবস্থা অনুযায়ী দেখুন", "Filter by status")}
          value={filter}
          onChange={(next) => {
            setFilter(next);
            setPage(1);
          }}
          tabs={[
            { key: "SUBMITTED", label: pick("যাচাই বাকি", "To confirm") },
            { key: "DUE", label: pick("বাকি", "Due") },
            { key: "PAID", label: pick("পরিশোধিত", "Paid") },
            { key: "WAIVED", label: pick("মওকুফ", "Waived") },
            ...(duplicates > 0 ? [{ key: "DUPLICATE" as const, label: pick("দুবার টাকা এসেছে", "Paid twice"), count: duplicates }] : []),
            { key: "ALL", label: pick("সব", "All") },
          ]}
        />
        <TechnicianSearch
          applied={q}
          placeholder={pick("নাম, ফোন, বিল বা ট্রানজেকশন নম্বর", "Name, phone, bill or transaction number")}
          onApply={(next) => {
            setQ(next);
            setPage(1);
          }}
        />
      </div>
      <PagedTable
        list={list}
        caption={pick("বিলের তালিকা", "Bills")}
        empty={pick("এখানে কোনো বিল নেই", "No bills here")}
        onPage={setPage}
        headers={[
          pick("সেবাদাতা", "Partner"),
          pick("বিল", "Bill"),
          pick("টাকা", "Amount"),
          pick("পেমেন্ট", "Payment"),
          pick("অবস্থা", "Status"),
          pick("কাজ", "Actions"),
        ]}
        row={(i) => [
          <span key="who" className="block min-w-[10rem]">
            <span className="font-medium">{i.partnerName ?? pick("নাম দেওয়া হয়নি", "No name given")}</span>
            <span className={muted}>{i.partnerPhone ?? pick("ফোন নেই", "No phone")}</span>
          </span>,
          <span key="bill" className="block min-w-[9rem]">
            {i.type === "PACKAGE"
              ? (pick(i.packageNameBn ?? "প্যাকেজ", i.packageNameEn ?? "Package"))
              : pick(`মাসিক বিল, ${monthName(i.month, lang)}`, `Monthly bill, ${monthName(i.month, lang)}`)}
            <span className={muted}>{i.invoiceNo}</span>
          </span>,
          <span key="amount" className="whitespace-nowrap font-semibold tabular-nums">৳ {n(i.amountBdt)}</span>,
          <span key="payment" className="block min-w-[9rem]">
            {method(i.method) || "—"}
            {i.trxRef ? <span className={`${muted} break-all`}>{i.trxRef}</span> : null}
            {i.payerNumber ? <span className={muted}>{pick("যে নম্বর থেকে: ", "From: ")}{i.payerNumber}</span> : null}
            {i.duplicatePayments > 0 ? (
              <span className="block text-xs text-red-600 dark:text-red-400">
                {pick("আরেকটি অনলাইন পেমেন্ট এসেছে, টাকা ফেরত দিন", "A second online payment arrived. Return it.")}
              </span>
            ) : null}
          </span>,
          <span key="status" className="flex flex-col items-start gap-1">
            <AdminBadge variant={i.overdue ? "danger" : INVOICE_STATUS[i.status].variant}>
              {i.overdue && i.status === "DUE" ? pick("সময় পেরিয়েছে", "Overdue") : pick(...INVOICE_STATUS[i.status].words)}
            </AdminBadge>
            <span className={`${muted} whitespace-nowrap`}>
              {i.paidAt
                ? technicianDate(i.paidAt, lang)
                : i.dueAt
                  ? pick(`শেষ সময় ${technicianDate(i.dueAt, lang)}`, `Due by ${technicianDate(i.dueAt, lang)}`)
                  : technicianDate(i.submittedAt ?? i.createdAt, lang)}
            </span>
          </span>,
          <RowMenu key="menu" label={pick("বিলের কাজ", "Bill actions")} items={actions(i)} />,
        ]}
      />
      {open ? (
        <DecisionModal
          {...open}
          onClose={() => setOpen(null)}
          onDone={async () => {
            setOpen(null);
            await Promise.all([list.reload(), onChanged()]);
          }}
        />
      ) : null}
    </AdminCard>
  );
}

function DecisionModal({
  invoice,
  action,
  onClose,
  onDone,
}: Readonly<{ invoice: Invoice; action: Action; onClose: () => void; onDone: () => Promise<void> }>) {
  const { pick, n } = useAdminI18n();
  const { busy, save } = useSave();
  const [note, setNote] = useState("");
  const [method, setMethod] = useState("BKASH");
  const [trxRef, setTrxRef] = useState("");

  const text = {
    APPROVE: {
      title: pick("টাকা পাওয়া গেছে?", "Has the payment arrived?"),
      body: pick("নিজের হিসাবে ট্রানজেকশন নম্বর ও টাকা মিলিয়ে নিন। নিশ্চিত করলে বিল পরিশোধিত হবে।", "Match the transaction number and amount in your account first. The bill becomes paid."),
      button: pick("হ্যাঁ, পাওয়া গেছে", "Yes, received"),
    },
    REJECT: {
      title: pick("পেমেন্ট মেলেনি", "Payment not found"),
      body: pick("বিল আবার বাকি হবে। কারণটি সেবাদাতা দেখতে পাবেন।", "The bill becomes due again. The partner sees the reason."),
      button: pick("বাকি হিসেবে ফেরত দিন", "Return as due"),
    },
    WAIVE: {
      title: pick("বিল মওকুফ", "Waive the bill"),
      body: pick("এই বিলের টাকা আর নেওয়া হবে না।", "This bill will not be collected."),
      button: pick("মওকুফ করুন", "Waive"),
    },
    RECORD: {
      title: pick("টাকা জমা লিখুন", "Record a payment"),
      body: pick("সেবাদাতার কাছ থেকে সরাসরি টাকা পেয়ে থাকলে এখানে লিখুন।", "Use this when the partner paid you directly."),
      button: pick("পরিশোধিত করুন", "Mark as paid"),
    },
  }[action];

  async function submit(event: FormEvent) {
    event.preventDefault();
    const base = { action, note: note.trim() || null };
    const body = action === "RECORD" ? { ...base, method, trxRef: trxRef.trim() || null } : base;
    if (await save(`${PACKAGES_URL}/invoices/${invoice.id}/decide`, "POST", body, pick("সংরক্ষিত হয়েছে।", "Saved."))) await onDone();
  }

  return (
    <PageModal title={text.title} description={text.body} size="sm" onClose={onClose}>
      <form className="space-y-4" onSubmit={(event) => void submit(event)}>
        <p className="rounded-lg bg-[var(--pd-admin-app-bg)] p-4 text-sm">
          <span className="block text-lg font-semibold">৳ {n(invoice.amountBdt)}</span>
          {invoice.partnerName} · {invoice.invoiceNo}
          {invoice.trxRef ? <span className="block break-all font-medium">{invoice.trxRef}</span> : null}
        </p>
        {action === "RECORD" ? (
          <>
            <label className="block">
              <span className={adminLabelClass("mb-1.5")}>{pick("কীভাবে দিয়েছেন", "Paid by")}</span>
              <select value={method} onChange={(event) => setMethod(event.target.value)} className={adminInputClass()}>
                {["BKASH", "NAGAD", "ROCKET", "BANK", "CASH"].map((code) => (
                  <option key={code} value={code}>
                    {pick(...METHOD_NAMES[code]!)}
                  </option>
                ))}
              </select>
            </label>
            <Field
              className="block"
              label={pick("ট্রানজেকশন নম্বর (থাকলে)", "Transaction number (if any)")}
              value={trxRef}
              maxLength={60}
              onChange={(event) => setTrxRef(event.target.value)}
            />
          </>
        ) : null}
        <Field
          className="block"
          label={action === "REJECT" ? pick("কারণ", "Reason") : pick("নোট (ইচ্ছা হলে)", "Note (optional)")}
          required={action === "REJECT"}
          value={note}
          maxLength={400}
          onChange={(event) => setNote(event.target.value)}
        />
        <div className="flex justify-end gap-2">
          <AdminActionButton type="button" variant="secondary" onClick={onClose}>
            {pick("ফিরে যান", "Back")}
          </AdminActionButton>
          <AdminActionButton type="submit" variant={action === "REJECT" ? "danger" : "primary"} disabled={busy}>
            {text.button}
          </AdminActionButton>
        </div>
      </form>
    </PageModal>
  );
}

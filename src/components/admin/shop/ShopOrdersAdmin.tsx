"use client";

import { Phone } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

const JSON_HEADERS = { "Content-Type": "application/json" };
const field = "rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm";
const bnDigits = (n: number | string): string => String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯".charAt(Number(c)));
const fmt = (n: number, dp = 0): string => bnDigits(n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp }));
const fmtDate = (iso: string | null): string => (iso ? new Date(iso).toLocaleString("bn-BD") : "—");

type Tab = "orders" | "returns" | "questions" | "reviews" | "stock" | "coupons" | "settings";
const TABS: Array<{ key: Tab; label: string }> = [
  { key: "orders", label: "অর্ডার" },
  { key: "returns", label: "ফেরত" },
  { key: "questions", label: "প্রশ্ন" },
  { key: "reviews", label: "মতামত" },
  { key: "stock", label: "মজুদ" },
  { key: "coupons", label: "কুপন" },
  { key: "settings", label: "সেটিংস" },
];

type OrderStatus = "PLACED" | "CONFIRMED" | "PACKING" | "ON_THE_WAY" | "DELIVERED" | "CANCELLED";
const STATUS_BN: Record<OrderStatus, string> = {
  PLACED: "নতুন",
  CONFIRMED: "নিশ্চিত",
  PACKING: "প্যাকিং",
  ON_THE_WAY: "পথে",
  DELIVERED: "পৌঁছেছে",
  CANCELLED: "বাতিল",
};
const STATUS_VARIANT: Record<OrderStatus, "warning" | "info" | "success" | "danger" | "neutral"> = {
  PLACED: "warning",
  CONFIRMED: "info",
  PACKING: "info",
  ON_THE_WAY: "info",
  DELIVERED: "success",
  CANCELLED: "danger",
};
const PAYMENT_BN: Record<string, string> = {
  COD: "ক্যাশ অন ডেলিভারি",
  WALLET: "ওয়ালেট",
  ONLINE: "অনলাইন",
  PENDING: "বাকি",
  PAID: "পরিশোধিত",
  FAILED: "ব্যর্থ",
  REFUNDED: "ফেরত দেওয়া",
};

type OrderRow = {
  id: string;
  orderNo: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  totalBdt: number;
  contactName: string;
  contactPhone: string;
  itemCount: number;
  placedAt: string;
};
type OrderDetail = OrderRow & {
  subtotalBdt: number;
  discountBdt: number;
  deliveryBdt: number;
  couponCode: string | null;
  note: string | null;
  staffNote: string | null;
  cancelReason: string | null;
  address: { areaText?: string; addressLine?: string; landmark?: string | null };
  items: Array<{ id: string; nameBn: string; variantName: string; unitPriceBdt: number; quantity: number; lineTotalBdt: number; kind: string }>;
  events: Array<{ status: string; note: string | null; actorKind: string; createdAt: string }>;
  returns: Array<{ id: string; reason: string; status: string; note: string | null }>;
  payments: Array<{ id: string; provider: string; merchantTransactionId: string; amountBdt: number; status: string }>;
  nextStatuses: OrderStatus[];
};

type ReturnRow = {
  id: string;
  orderId: string;
  orderItemId: string;
  reason: string;
  note: string | null;
  photoUrl: string | null;
  status: string;
  refundBdt: number | null;
  decisionNote: string | null;
  createdAt: string;
  order: { orderNo: string; userId: string; contactName: string; contactPhone: string };
};

type QuestionRow = { id: string; kind: string; catalogId: string; question: string; answer: string | null; isHidden: boolean; createdAt: string };
type ReviewRow = { id: string; kind: string; catalogId: string; rating: number; body: string | null; isHidden: boolean; createdAt: string };
type StockRow = { id: string; kind: string; variantId: string; state: string; note: string | null; updatedAt: string };
type CouponRow = {
  id: string;
  code: string;
  titleBn: string;
  titleEn: string;
  kind: string;
  value: number;
  minSubtotalBdt: number;
  maxDiscountBdt: number | null;
  startsAt: string | null;
  endsAt: string | null;
  totalLimit: number | null;
  perCustomerLimit: number;
  usedCount: number;
  redemptions: number;
  isActive: boolean;
};
type Settings = {
  deliveryFeeBdt: number | null;
  freeDeliveryMinBdt: number | null;
  comparisonFreshnessDays: number;
  showOtherSiteNames: boolean;
  returnWindowDays: number | null;
  paymentMethods: string[];
  prescriptionMaxQuantity: number;
};

const RETURN_REASON_BN: Record<string, string> = {
  DAMAGED: "ভাঙা / নষ্ট",
  WRONG_ITEM: "ভুল পণ্য",
  EXPIRED: "মেয়াদ শেষ",
  NOT_AS_DESCRIBED: "বর্ণনার সাথে মেলেনি",
  OTHER: "অন্য কারণ",
};

export function ShopOrdersAdmin() {
  const [tab, setTab] = useState<Tab>("orders");
  return (
    <div className="space-y-5" lang="bn">
      <AdminPageHeader
        title="অ্যাপ শপ"
        description="গ্রাহক অ্যাপের শপ: অর্ডার, ফেরত, প্রশ্ন, মতামত, নিজেদের মজুদ, কুপন ও সেটিংস। অর্ডার PACKING শুরু হলে আর বাতিল করা যায় না।"
      />
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="শপ">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full border px-4 py-2 text-sm ${tab === t.key ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)]" : "border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)]"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "orders" ? <OrdersTab /> : null}
      {tab === "returns" ? <ReturnsTab /> : null}
      {tab === "questions" ? <QuestionsTab /> : null}
      {tab === "reviews" ? <ReviewsTab /> : null}
      {tab === "stock" ? <StockTab /> : null}
      {tab === "coupons" ? <CouponsTab /> : null}
      {tab === "settings" ? <SettingsTab /> : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

function OrdersTab() {
  const [status, setStatus] = useState<string>("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<OrderRow[] | null>(null);
  const [counts, setCounts] = useState<Partial<Record<OrderStatus, number>>>({});
  const [open, setOpen] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (status) qs.set("status", status);
      if (q.trim()) qs.set("q", q.trim());
      const r = await readAdminJson<{ items: OrderRow[]; counts: Partial<Record<OrderStatus, number>> }>(
        await adminFetch(`/api/admin/shop/orders?${qs.toString()}`),
      );
      setItems(r.items);
      setCounts(r.counts);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড হয়নি");
    }
  }, [status, q]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  async function openOrder(id: string) {
    try {
      setOpen(await readAdminJson<OrderDetail>(await adminFetch(`/api/admin/shop/orders/${id}`)));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "অর্ডার লোড হয়নি");
    }
  }

  async function move(order: OrderDetail, to: OrderStatus) {
    const isCancel = to === "CANCELLED";
    const note = await adminPrompt({
      title: order.orderNo,
      message: isCancel ? "বাতিলের কারণ লিখুন (গ্রাহক দেখতে পাবেন)" : "নোট (ঐচ্ছিক)",
      label: "নোট",
      confirmLabel: STATUS_BN[to],
    });
    if (note === null) return;
    setBusy(true);
    try {
      await readAdminJson(await adminFetch(`/api/admin/shop/orders/${order.id}`, { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify({ status: to, note }) }));
      toast.success("হয়েছে");
      await load();
      await openOrder(order.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error && !items) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!items) return <AdminLoadingState message="লোড হচ্ছে…" />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
        {(["PLACED", "CONFIRMED", "PACKING", "ON_THE_WAY", "DELIVERED", "CANCELLED"] as OrderStatus[]).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => setStatus(status === s ? "" : s)}
            className={`rounded-xl border px-3 py-2 text-left ${status === s ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)]" : "border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)]"}`}
          >
            <div className="text-xs text-[var(--pd-admin-muted)]">{STATUS_BN[s]}</div>
            <div className="text-xl font-semibold tabular-nums">{fmt(counts[s] ?? 0)}</div>
          </button>
        ))}
      </div>
      <input className={`${field} w-full max-w-md`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="অর্ডার নম্বর, নাম বা ফোন…" aria-label="খুঁজুন" />
      {items.length === 0 ? (
        <AdminEmptyState title="কোনো অর্ডার নেই" description="গ্রাহক অ্যাপ থেকে অর্ডার দিলে এখানে আসবে।" />
      ) : (
        <ul className="space-y-3">
          {items.map((o) => (
            <li key={o.id} className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{o.orderNo}</span>
                    <AdminBadge variant={STATUS_VARIANT[o.status]}>{STATUS_BN[o.status]}</AdminBadge>
                    <AdminBadge variant={o.paymentStatus === "PAID" ? "success" : o.paymentStatus === "FAILED" ? "danger" : "neutral"}>
                      {PAYMENT_BN[o.paymentMethod] ?? o.paymentMethod} · {PAYMENT_BN[o.paymentStatus] ?? o.paymentStatus}
                    </AdminBadge>
                  </div>
                  <div className="text-xs text-[var(--pd-admin-muted)]">{fmtDate(o.placedAt)}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold tabular-nums">৳{fmt(o.totalBdt)}</div>
                  <div className="text-xs text-[var(--pd-admin-muted)]">{fmt(o.itemCount)} পণ্য</div>
                </div>
              </div>
              <div className="mt-2 text-sm">
                {o.contactName} ·{" "}
                <a className="inline-flex items-center gap-1 text-[#ff6c2f] hover:underline" href={`tel:${o.contactPhone}`}>
                  <Phone className="size-3.5" aria-hidden />
                  {o.contactPhone}
                </a>
              </div>
              <div className="mt-3">
                <AdminActionButton type="button" variant="secondary" onClick={() => void openOrder(o.id)}>
                  বিস্তারিত
                </AdminActionButton>
              </div>
              {open?.id === o.id ? (
                <div className="mt-3 space-y-3 rounded-lg border border-[var(--pd-admin-border)] p-3">
                  <div className="grid gap-1 text-sm sm:grid-cols-2">
                    <div>পণ্য: ৳{fmt(open.subtotalBdt)} · ছাড়: ৳{fmt(open.discountBdt)} · ডেলিভারি: ৳{fmt(open.deliveryBdt)}</div>
                    <div className="text-[var(--pd-admin-muted)]">
                      {open.address?.areaText} {open.address?.addressLine}
                      {open.address?.landmark ? ` · ${open.address.landmark}` : ""}
                    </div>
                  </div>
                  <ul className="divide-y divide-[var(--pd-admin-border)] text-sm">
                    {open.items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-3 py-1">
                        <span>
                          {item.nameBn} <span className="text-[var(--pd-admin-muted)]">({item.variantName})</span>
                        </span>
                        <span className="tabular-nums">
                          {fmt(item.quantity)} × ৳{fmt(item.unitPriceBdt)} = ৳{fmt(item.lineTotalBdt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {open.note ? <p className="text-sm">গ্রাহকের নোট: {open.note}</p> : null}
                  {open.cancelReason ? <p className="text-sm text-[var(--pd-admin-muted)]">বাতিলের কারণ: {open.cancelReason}</p> : null}
                  {open.payments.length > 0 ? (
                    <ul className="text-sm text-[var(--pd-admin-muted)]">
                      {open.payments.map((p) => (
                        <li key={p.id}>
                          {p.provider} · {p.status} · ৳{fmt(p.amountBdt)} · {p.merchantTransactionId}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <ol className="space-y-1 text-xs text-[var(--pd-admin-muted)]">
                    {open.events.map((e, i) => (
                      <li key={`${e.status}-${i}`}>
                        {fmtDate(e.createdAt)} · {e.status} · {e.actorKind}
                        {e.note ? ` · ${e.note}` : ""}
                      </li>
                    ))}
                  </ol>
                  {open.nextStatuses.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {open.nextStatuses.map((to) => (
                        <AdminActionButton key={to} type="button" variant={to === "CANCELLED" ? "danger" : "primary"} disabled={busy} onClick={() => void move(open, to)}>
                          {STATUS_BN[to]} করুন
                        </AdminActionButton>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Returns
// ---------------------------------------------------------------------------

function ReturnsTab() {
  const [items, setItems] = useState<ReturnRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await readAdminJson<{ items: ReturnRow[] }>(await adminFetch("/api/admin/shop/returns?status=PENDING"));
      setItems(r.items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড হয়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function decide(row: ReturnRow, status: "APPROVED" | "REJECTED") {
    const note = await adminPrompt({ title: row.order.orderNo, message: "সিদ্ধান্তের নোট", label: "নোট", confirmLabel: status === "APPROVED" ? "মঞ্জুর" : "না" });
    if (note === null) return;
    setBusy(true);
    try {
      await readAdminJson(await adminFetch(`/api/admin/shop/returns/${row.id}`, { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify({ status, note }) }));
      toast.success(status === "APPROVED" ? "মঞ্জুর হয়েছে, টাকা ওয়ালেটে গেছে" : "না করা হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error && !items) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!items) return <AdminLoadingState message="লোড হচ্ছে…" />;
  if (items.length === 0) return <AdminEmptyState title="অপেক্ষমাণ ফেরত নেই" description="গ্রাহক ফেরত চাইলে এখানে আসবে।" />;

  return (
    <ul className="space-y-3">
      {items.map((row) => (
        <li key={row.id} className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-semibold">
              {row.order.orderNo} · {RETURN_REASON_BN[row.reason] ?? row.reason}
            </div>
            <div className="tabular-nums">৳{fmt(row.refundBdt ?? 0)}</div>
          </div>
          <div className="text-xs text-[var(--pd-admin-muted)]">
            {fmtDate(row.createdAt)} · {row.order.contactName} · {row.order.contactPhone}
          </div>
          {row.note ? <p className="mt-1 text-sm">{row.note}</p> : null}
          {row.photoUrl ? (
            <a className="mt-1 inline-block text-sm text-[#ff6c2f] hover:underline" href={row.photoUrl} target="_blank" rel="noreferrer">
              ছবি দেখুন
            </a>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <AdminActionButton type="button" disabled={busy} onClick={() => void decide(row, "APPROVED")}>
              মঞ্জুর করুন
            </AdminActionButton>
            <AdminActionButton type="button" variant="danger" disabled={busy} onClick={() => void decide(row, "REJECTED")}>
              মঞ্জুর নয়
            </AdminActionButton>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Questions and reviews
// ---------------------------------------------------------------------------

function QuestionsTab() {
  const [items, setItems] = useState<QuestionRow[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await readAdminJson<{ items: QuestionRow[] }>(await adminFetch("/api/admin/shop/questions?filter=unanswered"));
      setItems(r.items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড হয়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function save(id: string) {
    const answer = (answers[id] ?? "").trim();
    if (answer.length < 2) {
      toast.error("উত্তর লিখুন");
      return;
    }
    setBusy(true);
    try {
      await readAdminJson(await adminFetch(`/api/admin/shop/questions/${id}`, { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify({ answer }) }));
      toast.success("উত্তর দেওয়া হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  async function hide(id: string) {
    setBusy(true);
    try {
      await readAdminJson(await adminFetch(`/api/admin/shop/questions/${id}`, { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify({ isHidden: true }) }));
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error && !items) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!items) return <AdminLoadingState message="লোড হচ্ছে…" />;
  if (items.length === 0) return <AdminEmptyState title="উত্তরের অপেক্ষায় প্রশ্ন নেই" description="গ্রাহক প্রশ্ন করলে এখানে আসবে। উত্তর দেওয়ার পরেই তা অ্যাপে দেখা যাবে।" />;

  return (
    <ul className="space-y-3">
      {items.map((row) => (
        <li key={row.id} className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
          <div className="text-xs text-[var(--pd-admin-muted)]">
            {row.kind} · {row.catalogId} · {fmtDate(row.createdAt)}
          </div>
          <p className="mt-1 font-medium">{row.question}</p>
          <textarea
            className={`${field} mt-2 w-full`}
            rows={2}
            value={answers[row.id] ?? ""}
            onChange={(e) => setAnswers((prev) => ({ ...prev, [row.id]: e.target.value }))}
            placeholder="উত্তর লিখুন…"
            aria-label="উত্তর"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <AdminActionButton type="button" disabled={busy} onClick={() => void save(row.id)}>
              উত্তর দিন
            </AdminActionButton>
            <AdminActionButton type="button" variant="danger" disabled={busy} onClick={() => void hide(row.id)}>
              লুকান
            </AdminActionButton>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ReviewsTab() {
  const [items, setItems] = useState<ReviewRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await readAdminJson<{ items: ReviewRow[] }>(await adminFetch("/api/admin/shop/reviews?filter=visible"));
      setItems(r.items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড হয়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function hide(id: string) {
    setBusy(true);
    try {
      await readAdminJson(await adminFetch(`/api/admin/shop/reviews/${id}`, { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify({ isHidden: true }) }));
      toast.success("লুকানো হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error && !items) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!items) return <AdminLoadingState message="লোড হচ্ছে…" />;
  if (items.length === 0) return <AdminEmptyState title="কোনো মতামত নেই" description="গ্রাহক মতামত দিলে এখানে আসবে।" />;

  return (
    <ul className="space-y-3">
      {items.map((row) => (
        <li key={row.id} className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">
              {fmt(row.rating)} ★ · {row.kind}
            </span>
            <span className="text-xs text-[var(--pd-admin-muted)]">{fmtDate(row.createdAt)}</span>
          </div>
          {row.body ? <p className="mt-1 text-sm">{row.body}</p> : null}
          <div className="mt-2">
            <AdminActionButton type="button" variant="danger" disabled={busy} onClick={() => void hide(row.id)}>
              লুকান
            </AdminActionButton>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Own stock
// ---------------------------------------------------------------------------

function StockTab() {
  const [items, setItems] = useState<StockRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ kind: "PRODUCT", variantId: "", state: "IN_STOCK", note: "" });

  const load = useCallback(async () => {
    try {
      const r = await readAdminJson<{ items: StockRow[] }>(await adminFetch("/api/admin/shop/stock?filter=low"));
      setItems(r.items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড হয়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!form.variantId.trim()) {
      toast.error("ভ্যারিয়েন্ট আইডি দিন");
      return;
    }
    setBusy(true);
    try {
      const r = await readAdminJson<{ state: string; notified: number }>(
        await adminFetch("/api/admin/shop/stock", { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify(form) }),
      );
      toast.success(r.notified > 0 ? `সেভ হয়েছে, ${bnDigits(r.notified)} জনকে খবর গেছে` : "সেভ হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--pd-admin-muted)]">
        এখানে যা লেখা হয় সেটাই শপে দেখানো হয়। আমদানি করা স্টক কলাম কখনো পড়া হয় না। মজুদে ফিরলে ও যাঁরা খবর চেয়েছিলেন তাঁরা ইনবক্সে বার্তা পান।
      </p>
      <div className="grid gap-2 rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <select className={field} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} aria-label="ধরন">
          <option value="PRODUCT">পণ্য</option>
          <option value="MEDICINE">ওষুধ</option>
        </select>
        <input className={field} value={form.variantId} onChange={(e) => setForm({ ...form, variantId: e.target.value })} placeholder="ভ্যারিয়েন্ট আইডি" aria-label="ভ্যারিয়েন্ট" />
        <select className={field} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} aria-label="অবস্থা">
          <option value="IN_STOCK">মজুদ আছে</option>
          <option value="LIMITED">সীমিত</option>
          <option value="OUT_OF_STOCK">মজুদ নেই</option>
          <option value="UNKNOWN">অজানা</option>
        </select>
        <input className={field} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="নোট" aria-label="নোট" />
        <AdminActionButton type="button" disabled={busy} onClick={() => void save()}>
          সেভ করুন
        </AdminActionButton>
      </div>
      {error && !items ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {!items ? (
        <AdminLoadingState message="লোড হচ্ছে…" />
      ) : items.length === 0 ? (
        <AdminEmptyState title="কিছু নেই" description="সীমিত বা শেষ হয়ে যাওয়া স্টক এখানে দেখানো হয়।" />
      ) : (
        <ul className="space-y-2">
          {items.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm">
              <span>
                {row.kind === "MEDICINE" ? "ওষুধ" : "পণ্য"} · <code className="text-xs">{row.variantId}</code>
              </span>
              <span className="flex items-center gap-2">
                <AdminBadge variant={row.state === "OUT_OF_STOCK" ? "danger" : "warning"}>{row.state}</AdminBadge>
                <span className="text-xs text-[var(--pd-admin-muted)]">{fmtDate(row.updatedAt)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Coupons
// ---------------------------------------------------------------------------

function CouponsTab() {
  const [items, setItems] = useState<CouponRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ code: "", titleBn: "", titleEn: "", kind: "PERCENT", value: "10", minSubtotalBdt: "0", maxDiscountBdt: "", totalLimit: "", perCustomerLimit: "1", endsAt: "" });

  const load = useCallback(async () => {
    try {
      const r = await readAdminJson<{ items: CouponRow[] }>(await adminFetch("/api/admin/shop/coupons"));
      setItems(r.items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড হয়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function create() {
    setBusy(true);
    try {
      await readAdminJson(
        await adminFetch("/api/admin/shop/coupons", {
          method: "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify({
            code: form.code,
            titleBn: form.titleBn,
            titleEn: form.titleEn,
            kind: form.kind,
            value: Number(form.value),
            minSubtotalBdt: Number(form.minSubtotalBdt || 0),
            maxDiscountBdt: form.maxDiscountBdt ? Number(form.maxDiscountBdt) : null,
            totalLimit: form.totalLimit ? Number(form.totalLimit) : null,
            perCustomerLimit: Number(form.perCustomerLimit || 1),
            endsAt: form.endsAt || null,
          }),
        }),
      );
      toast.success("কুপন তৈরি হয়েছে");
      setForm({ ...form, code: "", titleBn: "", titleEn: "" });
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(row: CouponRow) {
    setBusy(true);
    try {
      await readAdminJson(await adminFetch(`/api/admin/shop/coupons/${row.id}`, { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify({ isActive: !row.isActive }) }));
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2 rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input className={field} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="কোড" aria-label="কোড" />
        <input className={field} value={form.titleBn} onChange={(e) => setForm({ ...form, titleBn: e.target.value })} placeholder="শিরোনাম (বাংলা)" aria-label="শিরোনাম বাংলা" />
        <input className={field} value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} placeholder="Title (English)" aria-label="Title English" />
        <select className={field} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} aria-label="ধরন">
          <option value="PERCENT">শতকরা</option>
          <option value="AMOUNT">টাকা</option>
        </select>
        <input className={field} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="মান" aria-label="মান" inputMode="decimal" />
        <input className={field} value={form.minSubtotalBdt} onChange={(e) => setForm({ ...form, minSubtotalBdt: e.target.value })} placeholder="সর্বনিম্ন কেনাকাটা" aria-label="সর্বনিম্ন কেনাকাটা" inputMode="decimal" />
        <input className={field} value={form.maxDiscountBdt} onChange={(e) => setForm({ ...form, maxDiscountBdt: e.target.value })} placeholder="সর্বোচ্চ ছাড়" aria-label="সর্বোচ্চ ছাড়" inputMode="decimal" />
        <input className={field} value={form.perCustomerLimit} onChange={(e) => setForm({ ...form, perCustomerLimit: e.target.value })} placeholder="জনপ্রতি সীমা" aria-label="জনপ্রতি সীমা" inputMode="numeric" />
        <input className={field} value={form.totalLimit} onChange={(e) => setForm({ ...form, totalLimit: e.target.value })} placeholder="মোট সীমা" aria-label="মোট সীমা" inputMode="numeric" />
        <input className={field} type="date" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} aria-label="শেষ তারিখ" />
        <AdminActionButton type="button" disabled={busy} onClick={() => void create()}>
          কুপন তৈরি করুন
        </AdminActionButton>
      </div>
      {error && !items ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {!items ? (
        <AdminLoadingState message="লোড হচ্ছে…" />
      ) : items.length === 0 ? (
        <AdminEmptyState title="কোনো কুপন নেই" description="উপরের ফর্ম দিয়ে প্রথম কুপন তৈরি করুন।" />
      ) : (
        <ul className="space-y-2">
          {items.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm">
              <span className="font-semibold">{row.code}</span>
              <span>
                {row.kind === "PERCENT" ? `${fmt(row.value, row.value % 1 ? 1 : 0)}%` : `৳${fmt(row.value)}`}
                {row.maxDiscountBdt !== null ? ` · সর্বোচ্চ ৳${fmt(row.maxDiscountBdt)}` : ""}
                {row.minSubtotalBdt > 0 ? ` · সর্বনিম্ন ৳${fmt(row.minSubtotalBdt)}` : ""}
              </span>
              <span className="text-xs text-[var(--pd-admin-muted)]">
                ব্যবহার {fmt(row.redemptions)}/{row.totalLimit === null ? "∞" : fmt(row.totalLimit)} · {row.endsAt ? fmtDate(row.endsAt) : "মেয়াদ নেই"}
              </span>
              <span className="flex items-center gap-2">
                <AdminBadge variant={row.isActive ? "success" : "neutral"}>{row.isActive ? "সক্রিয়" : "বন্ধ"}</AdminBadge>
                <AdminActionButton type="button" variant="secondary" disabled={busy} onClick={() => void toggle(row)}>
                  {row.isActive ? "বন্ধ করুন" : "চালু করুন"}
                </AdminActionButton>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

function SettingsTab() {
  const [value, setValue] = useState<Settings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setValue(await readAdminJson<Settings>(await adminFetch("/api/admin/shop/settings")));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড হয়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!value) return;
    setBusy(true);
    try {
      setValue(await readAdminJson<Settings>(await adminFetch("/api/admin/shop/settings", { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify(value) })));
      toast.success("সেভ হয়েছে");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error && !value) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!value) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const numeric = (key: keyof Settings, label: string) => (
    <label className="block text-sm">
      <span className="text-[var(--pd-admin-muted)]">{label}</span>
      <input
        className={`${field} mt-1 w-full`}
        inputMode="decimal"
        value={value[key] === null ? "" : String(value[key])}
        onChange={(e) => setValue({ ...value, [key]: e.target.value === "" ? null : Number(e.target.value) })}
      />
    </label>
  );

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--pd-admin-muted)]">
        ডেলিভারি খরচ খালি থাকলে অ্যাপে লেখা হয় “ডেলিভারি খরচ নিশ্চিত করার সময় জানানো হবে” এবং শুধু ক্যাশ অন ডেলিভারি দেখানো হয়। ফেরতের সময়সীমা খালি থাকলে কোনো দিনের সংখ্যা দেখানো হয় না।
      </p>
      <div className="grid gap-3 rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4 sm:grid-cols-2">
        {numeric("deliveryFeeBdt", "ডেলিভারি খরচ (৳)")}
        {numeric("freeDeliveryMinBdt", "ফ্রি ডেলিভারি এই কেনাকাটার উপরে (৳)")}
        {numeric("returnWindowDays", "ফেরতের সময়সীমা (দিন)")}
        {numeric("comparisonFreshnessDays", "দাম তুলনার তথ্য কত দিন পুরোনো হলে বাদ")}
        {numeric("prescriptionMaxQuantity", "প্রেসক্রিপশনের ওষুধ সর্বোচ্চ সংখ্যা")}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={value.showOtherSiteNames}
            onChange={(e) => setValue({ ...value, showOtherSiteNames: e.target.checked })}
          />
          অন্য সাইটের নাম দেখানো হবে
        </label>
        <div className="sm:col-span-2">
          <span className="text-sm text-[var(--pd-admin-muted)]">পেমেন্ট পদ্ধতি</span>
          <div className="mt-1 flex flex-wrap gap-3 text-sm">
            {(["COD", "WALLET", "ONLINE"] as const).map((m) => (
              <label key={m} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={value.paymentMethods.includes(m)}
                  onChange={(e) =>
                    setValue({
                      ...value,
                      paymentMethods: e.target.checked ? [...value.paymentMethods, m] : value.paymentMethods.filter((x) => x !== m),
                    })
                  }
                />
                {PAYMENT_BN[m]}
              </label>
            ))}
          </div>
          <p className="mt-1 text-xs text-[var(--pd-admin-muted)]">অনলাইন পেমেন্ট গেটওয়ে কনফিগার না থাকলে অ্যাপে সেটি দেখানো হয় না।</p>
        </div>
      </div>
      <AdminActionButton type="button" disabled={busy} onClick={() => void save()}>
        সেভ করুন
      </AdminActionButton>
    </div>
  );
}

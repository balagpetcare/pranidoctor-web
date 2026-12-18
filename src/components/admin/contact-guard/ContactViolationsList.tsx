"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminRemoteList } from "@/components/admin/shared/AdminRemoteList";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

type Row = {
  id: string;
  userId: string;
  source: string;
  field: string | null;
  kinds: string[];
  samples: string[];
  imageUrl: string | null;
  strikeNo: number;
  status: string;
  verificationRemoved: boolean;
  createdAt: string;
};

const STATUSES = ["OPEN", "PENDING_REVIEW", "CONFIRMED", "DISMISSED"];
const SOURCES = ["PARTNER_SERVICE", "AI_SERVICE", "SERVICE_INSTANCE", "PRESCRIPTION", "PROFILE", "AI_CHAT", "USER_CHAT", "IMAGE"];

function fmt(iso: string) {
  return new Date(iso).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" });
}

function ReviewButtons({ id, onDone }: Readonly<{ id: string; onDone: () => void }>) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function act(action: "DISMISS" | "CONFIRM" | "RESTORE") {
    if (action === "RESTORE" && !await adminConfirm("অ্যাকাউন্ট পুনরুদ্ধার করবেন?")) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await adminFetch(`/api/admin/contact-violations/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      await readAdminJson(res);
      onDone();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "ব্যর্থ");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      <button type="button" disabled={busy} onClick={() => act("CONFIRM")}>নিশ্চিত</button>
      <button type="button" disabled={busy} onClick={() => act("DISMISS")}>বাতিল</button>
      <button type="button" disabled={busy} onClick={() => act("RESTORE")}>পুনরুদ্ধার</button>
      <AdminToastNotice message={err} kind="error" />
    </div>
  );
}

export function ContactViolationsList() {
  const [version, setVersion] = useState(0);
  return (
    <AdminRemoteList<Row>
      key={version}
      endpoint="/api/admin/contact-violations"
      rowsKey="rows"
      searchPlaceholder="ইউজার আইডি"
      emptyTitle="কোনো ভায়োলেশন নেই"
      filters={[
        { name: "status", label: "স্ট্যাটাস", options: STATUSES.map((v) => ({ value: v, label: v })) },
        { name: "source", label: "উৎস", options: SOURCES.map((v) => ({ value: v, label: v })) },
      ]}
      columns={[
        { header: "ইউজার", cell: (r) => r.userId },
        { header: "উৎস / ফিল্ড", cell: (r) => `${r.source}${r.field ? ` · ${r.field}` : ""}` },
        { header: "ধরন", cell: (r) => r.kinds.join(", ") + (r.samples.length ? ` (${r.samples.join(", ")})` : "") },
        { header: "ছবি", cell: (r) => (r.imageUrl ? <a href={r.imageUrl} target="_blank" rel="noreferrer">দেখুন</a> : "—") },
        { header: "স্ট্রাইক", cell: (r) => <AdminBadge variant={r.strikeNo >= 3 ? "danger" : "warning"}>{r.strikeNo}/3</AdminBadge> },
        { header: "স্ট্যাটাস", cell: (r) => <AdminBadge variant={r.status === "CONFIRMED" ? "danger" : r.status === "DISMISSED" ? "success" : "warning"}>{r.status}</AdminBadge> },
        { header: "সময়", cell: (r) => fmt(r.createdAt) },
        { header: "রিভিউ", cell: (r) => <ReviewButtons id={r.id} onDone={() => setVersion((v) => v + 1)} /> },
      ]}
    />
  );
}

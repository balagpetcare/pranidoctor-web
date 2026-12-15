"use client";

import { useEffect, useState } from "react";

import { showToast } from "@/lib/admin/toast";

export default function DevMailOutboxPage() {
  const [messages, setMessages] = useState<Array<{ to: string; subject: string; text: string; queuedAt: string }>>([]);
  const [state, setState] = useState<"loading" | "ready" | "disabled" | "error">("loading");
  const [hint, setHint] = useState<string | null>(null);

  const load = () => {
    setState("loading");
    fetch("/api/admin/portal/dev-mail-outbox", { credentials: "include" })
      .then(async (res) => {
        const body = (await res.json().catch(() => null)) as { messages?: typeof messages; error?: { code?: string; message?: string } } | null;
        if (!res.ok) {
          if (res.status === 404 && body?.error?.code === "DEV_OUTBOX_DISABLED") {
            setHint(body.error.message ?? "Dev outbox disabled. Restart the backend with the development outbox enabled.");
            setState("disabled");
            return;
          }
          throw new Error(body?.error?.message ?? "Could not load the development mail outbox");
        }
        setMessages(body?.messages ?? []);
        setHint(null);
        setState("ready");
      })
      .catch((error: unknown) => {
        setState("error");
        showToast(error instanceof Error ? error.message : "Could not load the development mail outbox", "error");
      });
  };

  useEffect(load, []);

  return (
    <main className="container-fluid py-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div><h1 className="h3 mb-1">ডেভেলপমেন্ট মেইল আউটবক্স</h1><p className="text-muted mb-0">Development-only, memory-only messages</p></div>
        <span className="badge text-bg-warning">Local only</span>
        <button type="button" className="btn btn-outline-secondary" onClick={load} disabled={state === "loading"}>রিফ্রেশ</button>
      </div>
      {state === "loading" ? <div className="card p-4">লোড হচ্ছে...</div> : null}
      {state === "disabled" ? <div className="alert alert-warning">{hint}</div> : null}
      {state === "error" ? <div className="card p-4">মেইল আউটবক্স লোড করা যায়নি।</div> : null}
      {state === "ready" && messages.length === 0 ? <div className="card p-4">কোনো মেইল নেই।</div> : null}
      {state === "ready" && messages.length > 0 ? <div className="card"><div className="table-responsive"><table className="table mb-0"><thead><tr><th>প্রাপক</th><th>বিষয়</th><th>সময়</th><th>বার্তা</th></tr></thead><tbody>{messages.map((message) => <tr key={`${message.queuedAt}-${message.to}`}><td>{message.to}</td><td>{message.subject}</td><td>{new Date(message.queuedAt).toLocaleString()}</td><td><pre className="small mb-0" style={{ whiteSpace: "pre-wrap" }}>{message.text}</pre></td></tr>)}</tbody></table></div></div> : null}
    </main>
  );
}

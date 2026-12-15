"use client";

import { useEffect, useState } from "react";

import { showToast } from "@/lib/admin/toast";

export default function DevMailOutboxPage() {
  const [messages, setMessages] = useState<Array<{ to: string; subject: string; text: string; queuedAt: string }>>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    fetch("/api/admin/portal/dev-mail-outbox", { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load the development mail outbox");
        const body = (await res.json()) as { messages?: typeof messages };
        setMessages(body.messages ?? []);
        setState("ready");
      })
      .catch((error: unknown) => {
        setState("error");
        showToast(error instanceof Error ? error.message : "Could not load the development mail outbox", "error");
      });
  }, []);

  return (
    <main className="container-fluid py-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div><h1 className="h3 mb-1">ডেভেলপমেন্ট মেইল আউটবক্স</h1><p className="text-muted mb-0">Development-only, memory-only messages</p></div>
        <span className="badge text-bg-warning">Local only</span>
      </div>
      {state === "loading" ? <div className="card p-4">লোড হচ্ছে...</div> : null}
      {state === "error" ? <div className="card p-4">মেইল আউটবক্স লোড করা যায়নি।</div> : null}
      {state === "ready" && messages.length === 0 ? <div className="card p-4">কোনো মেইল নেই।</div> : null}
      {state === "ready" && messages.length > 0 ? <div className="card"><div className="table-responsive"><table className="table mb-0"><thead><tr><th>প্রাপক</th><th>বিষয়</th><th>সময়</th><th>বার্তা</th></tr></thead><tbody>{messages.map((message) => <tr key={`${message.queuedAt}-${message.to}`}><td>{message.to}</td><td>{message.subject}</td><td>{new Date(message.queuedAt).toLocaleString()}</td><td><pre className="small mb-0" style={{ whiteSpace: "pre-wrap" }}>{message.text}</pre></td></tr>)}</tbody></table></div></div> : null}
    </main>
  );
}

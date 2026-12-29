"use client";

import { useCallback, useEffect, useState } from "react";

/** Shape returned by the backend dev outbox: `MailMessage` plus the queue timestamp. */
export type DevMailMessage = {
  to: string;
  subject: string;
  text: string;
  queuedAt: string;
};

export type DevMailOutboxPhase = "loading" | "ready" | "disabled" | "forbidden" | "error";

export type DevMailOutbox = {
  phase: DevMailOutboxPhase;
  messages: DevMailMessage[];
  /** Backend explanation for the disabled/forbidden/error phases. */
  hint: string | null;
  reload: () => void;
};

type OutboxBody = {
  messages?: DevMailMessage[];
  error?: { code?: string; message?: string };
} | null;

/** Client-side filter shared by the embedded tab and the standalone outbox page. */
export function filterDevMail(messages: DevMailMessage[], query: string): DevMailMessage[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return messages;
  return messages.filter(
    (message) =>
      message.to.toLowerCase().includes(needle) ||
      message.subject.toLowerCase().includes(needle) ||
      message.text.toLowerCase().includes(needle),
  );
}

/**
 * The dev outbox is a memory-only queue that only exists when the backend runs with
 * EMAIL_PROVIDER=dev-outbox. A 404 there is a normal configuration state, not a failure,
 * so it gets its own phase instead of landing in the error branch.
 */
export function useDevMailOutbox(): DevMailOutbox {
  const [phase, setPhase] = useState<DevMailOutboxPhase>("loading");
  const [messages, setMessages] = useState<DevMailMessage[]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    setPhase("loading");

    fetch("/api/admin/portal/dev-mail-outbox", { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as OutboxBody;
        if (cancelled) return;
        if (response.ok) {
          setMessages(Array.isArray(body?.messages) ? body.messages : []);
          setHint(null);
          setPhase("ready");
          return;
        }
        const code = body?.error?.code ?? null;
        const message = body?.error?.message ?? null;
        setMessages([]);
        setHint(message);
        if (code === "DEV_OUTBOX_DISABLED") {
          setPhase("disabled");
        } else if (response.status === 403) {
          setPhase("forbidden");
        } else {
          setPhase("error");
        }
      })
      .catch(() => {
        if (cancelled) return;
        setMessages([]);
        setHint(null);
        setPhase("error");
      });

    return () => {
      cancelled = true;
    };
  }, [nonce]);

  return { phase, messages, hint, reload };
}

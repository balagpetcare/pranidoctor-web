"use client";

import { AlertTriangle, Info, RefreshCw, Search, ShieldAlert, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminMailOutboxTable } from "@/components/admin/dev-tools/AdminMailOutboxTable";
import { DevLogNotice } from "@/components/admin/dev-tools/DevLogNotice";
import { filterDevMail, useDevMailOutbox } from "@/components/admin/dev-tools/use-dev-mail-outbox";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

const CLOCK_MS = 20_000;
const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6c2f]";

export default function DevMailOutboxPage() {
  const { pick, n } = useAdminI18n();
  const outbox = useDevMailOutbox();
  const [q, setQ] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), CLOCK_MS);
    return () => window.clearInterval(id);
  }, []);

  const visible = useMemo(() => filterDevMail(outbox.messages, q), [outbox.messages, q]);
  const loading = outbox.phase === "loading";

  const refreshButton = (
    <AdminActionButton
      variant="secondary"
      onClick={outbox.reload}
      disabled={loading}
      className="h-9 px-3"
      monitorAction="admin.dev_mail_outbox.refresh"
    >
      <RefreshCw className={cn("h-4 w-4", loading && "animate-spin motion-reduce:animate-none")} aria-hidden />
      {pick("রিফ্রেশ", "Refresh")}
    </AdminActionButton>
  );

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={pick("ডেভ মেইল আউটবক্স", "Dev mail outbox")}
        description={pick(
          "শুধু ডেভেলপমেন্টে — ব্যাকএন্ডের মেমরিতে জমা থাকা রেন্ডার করা মেইল, সর্বশেষ ১ ঘণ্টা।",
          "Development only — rendered mail held in backend memory for the last hour.",
        )}
        actions={refreshButton}
      />

      <AdminCard
        title={pick("কিউ করা মেইল", "Queued mail")}
        subtitle={pick(
          "প্রতিটি সারি আসল রেন্ডার করা বার্তা; খুললে পুরো টেক্সট দেখা যায়।",
          "Each row is the real rendered message; expand it for the full text.",
        )}
        flush
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pd-admin-border)] px-4 py-3">
          <label className="relative block w-full sm:max-w-sm">
            <span className="sr-only">{pick("আউটবক্স খুঁজুন", "Search the outbox")}</span>
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pd-admin-muted)]"
              aria-hidden
            />
            <input
              type="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder={pick("প্রাপক, বিষয় বা বার্তার অংশ", "Recipient, subject or body fragment")}
              className={cn(
                "h-9 w-full rounded-[var(--pd-admin-radius-sm)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-app-bg)] pe-9 ps-9 text-sm text-[var(--pd-admin-app-fg)] outline-none placeholder:text-[var(--pd-admin-muted)]",
                FOCUS_RING,
              )}
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label={pick("সার্চ মুছুন", "Clear the search")}
                className={cn(
                  "absolute end-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[var(--pd-admin-radius-sm)] text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]",
                  FOCUS_RING,
                )}
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            ) : null}
          </label>
          <span className="text-xs tabular-nums text-[var(--pd-admin-muted)]">
            {q
              ? pick(`${n(visible.length)}টি মিল`, `${n(visible.length)} matches`)
              : pick(`${n(outbox.messages.length)}টি মেইল`, `${n(outbox.messages.length)} messages`)}
          </span>
        </div>

        {outbox.phase === "disabled" ? (
          <DevLogNotice
            className="m-4"
            tone="warning"
            icon={Info}
            title={pick("ডেভ মেইল আউটবক্স বন্ধ", "The dev mail outbox is off")}
            description={
              outbox.hint ??
              pick(
                "ব্যাকএন্ড NODE_ENV=development ও EMAIL_PROVIDER=dev-outbox দিয়ে চালু করে রিস্টার্ট করুন।",
                "Restart the backend with NODE_ENV=development and EMAIL_PROVIDER=dev-outbox.",
              )
            }
            action={refreshButton}
          />
        ) : null}

        {outbox.phase === "forbidden" ? (
          <DevLogNotice
            className="m-4"
            tone="warning"
            icon={ShieldAlert}
            title={pick("শুধু SUPER_ADMIN আউটবক্স দেখতে পারেন", "Only a SUPER_ADMIN can read the outbox")}
            description={
              outbox.hint ?? pick("সুপার অ্যাডমিন অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।", "Sign in with a super admin account.")
            }
          />
        ) : null}

        {outbox.phase === "error" ? (
          <DevLogNotice
            className="m-4"
            tone="danger"
            icon={AlertTriangle}
            title={pick("আউটবক্স লোড করা যায়নি", "The outbox could not be loaded")}
            description={
              outbox.hint ?? pick("নেটওয়ার্ক বা ব্যাকএন্ড ত্রুটি। আবার চেষ্টা করুন।", "Network or backend error. Try again.")
            }
            action={refreshButton}
          />
        ) : null}

        {loading ? (
          <div className="space-y-3 p-4" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-4 animate-pulse rounded bg-[var(--pd-admin-border)] motion-reduce:animate-none"
                style={{ width: `${100 - i * 11}%` }}
              />
            ))}
          </div>
        ) : null}

        {outbox.phase === "ready" ? (
          <AdminMailOutboxTable
            messages={visible}
            total={outbox.messages.length}
            query={q}
            now={now}
          />
        ) : null}

        <div className="border-t border-[var(--pd-admin-border)] bg-[var(--pd-admin-app-bg)] px-4 py-2 text-xs text-[var(--pd-admin-muted)]">
          {pick(
            "মেমরি-ভিত্তিক কিউ — ১ ঘণ্টা বা সর্বোচ্চ ৫০টি মেইল, ব্যাকএন্ড রিস্টার্টে মুছে যায়।",
            "Memory-only queue — one hour or 50 messages, whichever comes first; cleared when the backend restarts.",
          )}
        </div>
      </AdminCard>
    </div>
  );
}

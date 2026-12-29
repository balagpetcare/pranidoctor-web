"use client";

import { Check, ChevronDown, ChevronRight, Copy, Inbox } from "lucide-react";
import { Fragment, useState } from "react";

import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { formatLogTime, relativeTime } from "./dev-log-format";
import type { DevMailMessage } from "./use-dev-mail-outbox";

const HEAD_CELL =
  "px-4 py-3 text-[0.8125rem] font-semibold text-[var(--pd-admin-app-fg)]";
const CELL = "px-4 py-3 align-middle text-sm";

/**
 * The dev mail outbox is a queue of real rendered messages, so each row expands to the
 * exact body the recipient would have received. Nothing is truncated in the record —
 * only in the collapsed preview.
 */
export function AdminMailOutboxTable({
  messages,
  total,
  query,
  now,
}: Readonly<{
  messages: DevMailMessage[];
  /** Unfiltered count, so the empty state can tell "no mail" from "no match". */
  total: number;
  query: string;
  now: number;
}>) {
  const { lang, pick, n } = useAdminI18n();
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 1_500);
    } catch {
      setCopied(null);
    }
  }

  if (messages.length === 0) {
    return (
      <div className="p-4">
        <AdminEmptyState
          className="shadow-none"
          icon={Inbox}
          title={
            total === 0
              ? pick("আউটবক্সে কোনো মেইল নেই", "No mail in the outbox")
              : pick("কোনো মেইল মেলেনি", "No matching mail")
          }
          description={
            total === 0
              ? pick(
                  "পোর্টাল সাইন-ইন করলে যে ইমেইল পাঠানো হয় তা এখানে জমা হয় — শেষ ১ ঘণ্টা, সর্বোচ্চ ৫০টি।",
                  "Mail the portal sends on sign-in is queued here — the last hour, up to 50 messages.",
                )
              : pick("অন্য প্রাপক, বিষয় বা বার্তার অংশ দিয়ে খুঁজুন।", "Search another recipient, subject or body fragment.")
          }
          action={
            query ? (
              <span className="text-xs text-[var(--pd-admin-muted)]">
                {pick("ফিল্টার সক্রিয়", "Filter active")}:{" "}
                <span className="font-mono">{query}</span>
              </span>
            ) : undefined
          }
        />
      </div>
    );
  }

  return (
    <AdminTable caption={pick("ডেভ মেইল আউটবক্স", "Dev mail outbox")}>
      <thead className="bg-[var(--pd-admin-app-bg)]">
        <tr>
          <th scope="col" className={cn(HEAD_CELL, "w-10 px-4")}>
            <span className="sr-only">{pick("খুলুন", "Expand")}</span>
          </th>
          <th scope="col" className={cn(HEAD_CELL, "whitespace-nowrap")}>
            {pick("সময়", "Time")}
          </th>
          <th scope="col" className={HEAD_CELL}>
            {pick("প্রাপক", "Recipient")}
          </th>
          <th scope="col" className={HEAD_CELL}>
            {pick("বিষয়", "Subject")}
          </th>
          <th scope="col" className={cn(HEAD_CELL, "text-end")}>
            {pick("বার্তা", "Body")}
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {messages.map((message, index) => {
          const key = `${message.queuedAt}|${message.to}|${index}`;
          const expanded = open === key;
          const isCopied = copied === key;
          return (
            <Fragment key={key}>
              <tr
                className={cn(
                  "align-top transition-colors",
                  expanded && "bg-[var(--pd-admin-app-bg)]",
                )}
              >
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : key)}
                    aria-expanded={expanded}
                    aria-controls={`dev-mail-${index}`}
                    aria-label={
                      expanded
                        ? pick("বার্তা লুকান", "Hide the message body")
                        : pick("বার্তা দেখুন", "Show the message body")
                    }
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--pd-admin-radius-sm)] text-[var(--pd-admin-muted)] hover:bg-[var(--pd-admin-primary-soft)] hover:text-[#ff6c2f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6c2f]"
                  >
                    {expanded ? (
                      <ChevronDown className="h-4 w-4" aria-hidden />
                    ) : (
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    )}
                  </button>
                </td>
                <td className={cn(CELL, "whitespace-nowrap")}>
                  <span className="block tabular-nums text-[var(--pd-admin-app-fg)]">
                    {formatLogTime(message.queuedAt, lang)}
                  </span>
                  <span className="block text-xs text-[var(--pd-admin-muted)]">
                    {relativeTime(message.queuedAt, now, lang, n)}
                  </span>
                </td>
                <td className={CELL}>
                  <span className="font-mono text-xs text-[var(--pd-admin-app-fg)]">{message.to}</span>
                </td>
                <td className={cn(CELL, "max-w-[22rem]")}>
                  <span className="block truncate font-medium text-[var(--pd-admin-app-fg)]" title={message.subject}>
                    {message.subject}
                  </span>
                </td>
                <td className={cn(CELL, "text-end")}>
                  <span className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void copy(key, message.text)}
                      className="inline-flex items-center gap-1 rounded-[var(--pd-admin-radius-sm)] px-1.5 py-1 text-xs text-[var(--pd-admin-muted)] hover:text-[#ff6c2f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6c2f]"
                      aria-label={pick("বার্তার পুরো টেক্সট কপি করুন", "Copy the full message text")}
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5" aria-hidden />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden />
                      )}
                      {isCopied ? pick("কপি হয়েছে", "Copied") : pick("কপি", "Copy")}
                    </button>
                  </span>
                </td>
              </tr>
              {expanded ? (
                <tr id={`dev-mail-${index}`} className="bg-[var(--pd-admin-app-bg)]">
                  <td colSpan={5} className="px-4 py-3">
                    <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-[var(--pd-admin-radius-sm)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-3 font-mono text-xs leading-relaxed text-[var(--pd-admin-app-fg)]">
                      {message.text}
                    </pre>
                  </td>
                </tr>
              ) : null}
            </Fragment>
          );
        })}
      </tbody>
    </AdminTable>
  );
}

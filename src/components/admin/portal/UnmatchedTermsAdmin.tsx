"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { adminGet, adminPost, fmt } from "./api";
import { termKindLabel } from "./portal-labels";

type Term = {
  id: string;
  kind: string;
  normalizedText: string;
  sampleText: string;
  count: number;
  lastSeenAt: string;
  status: string;
};

const KINDS = ["MEDICINE", "DISEASE"] as const;

/**
 * Names doctors typed that the catalogue does not know, most frequent first.
 *
 * Resolving one is a two-way decision: mapping it to a catalogue id folds every past and future occurrence into the
 * real record, while rejecting it teaches the matcher that this exact spelling is not worth asking about again. Both
 * are writes, so both go through the API and the list is re-read afterwards rather than patched in place.
 */
export function UnmatchedTermsAdmin() {
  const { lang, pick, n } = useAdminI18n();
  const [kind, setKind] = useState<string>("MEDICINE");
  const [items, setItems] = useState<Term[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await adminGet<{ items: Term[] }>(`unmatched-terms?kind=${kind}&status=NEW`);
      setItems(r.items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("লোড করা যায়নি", "Could not load."));
    }
  }, [kind, pick]);

  useEffect(() => {
    void load();
  }, [load]);

  async function resolve(term: Term, status: "MAPPED" | "REJECTED") {
    let mappedToId: string | undefined;
    if (status === "MAPPED") {
      const value = await adminPrompt({
        message:
          term.kind === "MEDICINE"
            ? pick("ক্যাটালগ ওষুধের ID", "Catalogue medicine ID")
            : pick("রোগের কোড (যেমন FMD)", "Disease code (e.g. FMD)"),
        label: pick("ম্যাপিং আইডি", "Mapping id"),
        required: true,
      });
      if (!value) return;
      mappedToId = value.trim();
    }
    try {
      await adminPost(`unmatched-terms/${term.id}`, { status, ...(mappedToId ? { mappedToId } : {}) });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("সম্পন্ন হয়নি", "The action did not complete."));
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={pick("অমিল ওষুধ ও রোগের নাম", "Unmatched medicine and disease names")}
        description={pick(
          "ডাক্তাররা ক্যাটালগের বাইরে যা লিখেছেন — বেশি বারেরগুলো আগে।",
          "Spellings doctors used that the catalogue does not contain — most frequent first.",
        )}
      />
      <AdminToastNotice message={error} kind="error" />

      <AdminCard
        title={pick("অমিল শব্দ", "Unmatched terms")}
        subtitle={pick(
          `${n(items.length)} টি অমিল শব্দ অপেক্ষমাণ`,
          `${n(items.length)} unmatched terms waiting`,
        )}
        action={
          <div className="flex flex-wrap gap-2 text-sm">
            {KINDS.map((k) => (
              <AdminActionButton
                key={k}
                type="button"
                variant={kind === k ? "primary" : "secondary"}
                onClick={() => setKind(k)}
              >
                {termKindLabel(k, lang)}
              </AdminActionButton>
            ))}
          </div>
        }
        flush
      >
        {items.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={pick("অমিল কোনো শব্দ নেই", "No unmatched terms")}
              description={pick(
                "এই ধরনে ডাক্তারদের লেখা সব নাম ক্যাটালগে মিলে গেছে।",
                "Every name doctors typed in this category matched the catalogue.",
              )}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("অমিল শব্দের তালিকা", "Unmatched term list")}
            headers={[
              pick("লেখা", "Written as"),
              pick("কতবার", "Times"),
              pick("সর্বশেষ", "Last seen"),
              pick("কাজ", "Actions"),
            ]}
            rows={items.map((term) => [
              <span key="text">
                <span className="font-medium">{term.sampleText}</span>
                <span className="block text-xs text-[var(--pd-admin-muted)]" dir="ltr">
                  {term.normalizedText}
                </span>
              </span>,
              n(term.count),
              <span key="seen" className="whitespace-nowrap text-xs">
                {fmt(term.lastSeenAt, lang)}
              </span>,
              <div key="actions" className="flex flex-wrap gap-3 text-xs">
                <button
                  type="button"
                  className="text-[#15803d] underline"
                  onClick={() => void resolve(term, "MAPPED")}
                >
                  {pick("ক্যাটালগে মেলান", "Map to catalogue")}
                </button>
                <button
                  type="button"
                  className="text-[#dc2626] underline"
                  onClick={() => void resolve(term, "REJECTED")}
                >
                  {pick("বাতিল", "Reject")}
                </button>
              </div>,
            ])}
          />
        )}
      </AdminCard>
    </div>
  );
}

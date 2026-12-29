"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

type Row = {
  id: string;
  code?: string;
  brandCode?: string;
  brandNameBn: string;
  brandNameEn: string;
  companyId: string;
  verification: string;
  vetReviewedAt: string | null;
  submittedAt: string | null;
};

type Queue = { brands: Row[]; vaccines: Row[] };

const GROUPS = ["brands", "vaccines"] as const;

/**
 * Medicine catalogue verification: the vet pass, then the final decision.
 *
 * Two stages on purpose — a vet clears the clinical claim, and a separate admin decision publishes it. A row that has
 * already been through the vet offers only the final pair of buttons, so the same submission cannot be sent back a
 * second time for the same review.
 */
export default function MedicineVerificationPage() {
  const { lang, pick, n } = useAdminI18n();
  const [data, setData] = useState<Queue | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/portal/medicine/verification/queue", { cache: "no-store" });
      if (!response.ok) throw new Error(pick("যাচাই তালিকা লোড করা যায়নি", "Could not load the verification queue."));
      setData(await response.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("ত্রুটি হয়েছে", "Something went wrong."));
    }
  }, [pick]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(type: "brands" | "vaccines", row: Row, action: string) {
    setBusy(row.id + action);
    try {
      const note = action.includes("REJECT")
        ? await adminPrompt({
            message: pick("প্রত্যাখ্যানের কারণ লিখুন", "Write the reason for rejecting"),
            label: pick("কারণ", "Reason"),
            required: true,
            multiline: true,
          })
        : undefined;
      const response = await fetch(
        `/api/admin/portal/medicine/${type === "brands" ? "brands" : "vaccines"}/${row.id}/review`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action, ...(note ? { note } : {}) }),
        },
      );
      if (!response.ok) throw new Error(pick("কাজটি সম্পন্ন হয়নি", "The action did not complete."));
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("ত্রুটি হয়েছে", "Something went wrong."));
    } finally {
      setBusy("");
    }
  }

  const header = (
    <AdminPageHeader
      title={pick("মেডিসিন যাচাই", "Medicine verification")}
      description={pick(
        "কোম্পানির জমা, ভেট পর্যালোচনা ও চূড়ান্ত সিদ্ধান্ত",
        "Company submissions, the vet review, and the final decision",
      )}
    />
  );

  if (!data) {
    return (
      <div className="space-y-5">
        {header}
        {error ? (
          <AdminErrorState message={error} onRetry={() => void load()} retryLabel={pick("আবার চেষ্টা করুন", "Try again")} />
        ) : (
          <AdminLoadingState message={pick("লোড হচ্ছে…", "Loading…")} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {header}
      <AdminErrorState
        message={error}
        onRetry={error ? () => void load() : undefined}
        retryLabel={pick("আবার চেষ্টা করুন", "Try again")}
      />

      {GROUPS.map((group) => {
        const rows = data[group];
        return (
          <AdminCard
            key={group}
            title={
              group === "brands"
                ? pick("ঔষধ ব্র্যান্ড", "Medicine brands")
                : pick("ভ্যাকসিন", "Vaccines")
            }
            subtitle={pick(`${n(rows.length)} টি জমা অপেক্ষমাণ`, `${n(rows.length)} submissions waiting`)}
            flush
          >
            {rows.length === 0 ? (
              <div className="p-4">
                <AdminEmptyState
                  title={pick("যাচাইয়ের জন্য কোনো জমা নেই", "Nothing waiting for verification")}
                  description={pick(
                    "কোম্পানি নতুন পণ্য জমা দিলে এখানে দেখা যাবে।",
                    "A submission appears here once a company sends one.",
                  )}
                />
              </div>
            ) : (
              <AdminTable
                caption={group === "brands" ? pick("ঔষধ ব্র্যান্ড যাচাই", "Medicine brand verification") : pick("ভ্যাকসিন যাচাই", "Vaccine verification")}
                headers={[
                  pick("পণ্য", "Product"),
                  pick("অবস্থা", "Stage"),
                  pick("কাজ", "Actions"),
                ]}
                rows={rows.map((row) => [
                  <span key="product">
                    <strong>{lang === "bn" ? row.brandNameBn : row.brandNameEn}</strong>
                    <span className="block text-xs text-[var(--pd-admin-muted)]">
                      {lang === "bn" ? row.brandNameEn : row.brandNameBn} · {row.code ?? row.brandCode ?? "—"}
                    </span>
                  </span>,
                  <AdminBadge key="stage" variant={row.vetReviewedAt ? "info" : "warning"}>
                    {row.vetReviewedAt
                      ? pick("চূড়ান্ত অনুমোদন অপেক্ষমাণ", "Awaiting the final decision")
                      : pick("ভেট পর্যালোচনা অপেক্ষমাণ", "Awaiting the vet review")}
                  </AdminBadge>,
                  <div key="actions" className="flex flex-wrap gap-2">
                    {row.vetReviewedAt ? (
                      <>
                        <AdminActionButton
                          disabled={Boolean(busy)}
                          onClick={() => void act(group, row, "FINAL_APPROVE")}
                        >
                          {pick("চূড়ান্ত অনুমোদন", "Final approval")}
                        </AdminActionButton>
                        <AdminActionButton
                          variant="secondary"
                          disabled={Boolean(busy)}
                          onClick={() => void act(group, row, "FINAL_REJECT")}
                        >
                          {pick("প্রত্যাখ্যান", "Reject")}
                        </AdminActionButton>
                      </>
                    ) : (
                      <>
                        <AdminActionButton disabled={Boolean(busy)} onClick={() => void act(group, row, "VET_PASS")}>
                          {pick("ভেট অনুমোদন", "Vet pass")}
                        </AdminActionButton>
                        <AdminActionButton
                          variant="secondary"
                          disabled={Boolean(busy)}
                          onClick={() => void act(group, row, "VET_REJECT")}
                        >
                          {pick("ফেরত দিন", "Send back")}
                        </AdminActionButton>
                      </>
                    )}
                  </div>,
                ])}
              />
            )}
          </AdminCard>
        );
      })}
    </div>
  );
}

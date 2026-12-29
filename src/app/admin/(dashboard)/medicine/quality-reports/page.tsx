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

type Report = {
  id: string;
  companyId: string;
  reporterUserId: string | null;
  reporterType: string;
  category: string;
  severity: string;
  description: string;
  status: string;
  adminNote: string | null;
  createdAt: string;
};

/**
 * Quality reports raised against a medicine company.
 *
 * The reporter's identity is visible here and only here: it is what the admin needs to weigh the report, and a
 * company's own portal never shows who raised one. Closing is not final — a closed report reopens with the same
 * internal note trail.
 */
export default function MedicineQualityReportsPage() {
  const { pick, n } = useAdminI18n();
  const [rows, setRows] = useState<Report[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/portal/medicine/quality-reports", { cache: "no-store" });
      if (!response.ok) throw new Error(pick("রিপোর্ট লোড করা যায়নি", "Could not load the reports."));
      setRows((await response.json()).reports ?? []);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("ত্রুটি হয়েছে", "Something went wrong."));
    } finally {
      setLoading(false);
    }
  }, [pick]);

  useEffect(() => {
    void load();
  }, [load]);

  async function update(id: string, action: "CLOSE" | "REOPEN") {
    const note =
      (await adminPrompt({
        message: pick("অভ্যন্তরীণ নোট (ঐচ্ছিক)", "Internal note (optional)"),
        label: pick("নোট", "Note"),
        multiline: true,
      })) ?? "";
    const response = await fetch(`/api/admin/portal/medicine/quality-reports/${id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, note }),
    });
    if (!response.ok) {
      setError(pick("অবস্থা পরিবর্তন করা যায়নি", "The status could not be changed."));
      return;
    }
    await load();
  }

  const header = (
    <AdminPageHeader
      title={pick("মেডিসিন মান-সংক্রান্ত রিপোর্ট", "Medicine quality reports")}
      description={pick(
        "রিপোর্টারের পরিচয় কেবল প্রশাসনিক কর্মীদের জন্য দৃশ্যমান।",
        "The reporter's identity is visible to admin staff only.",
      )}
    />
  );

  return (
    <div className="space-y-5">
      {header}
      <AdminErrorState
        message={error}
        onRetry={error ? () => void load() : undefined}
        retryLabel={pick("আবার চেষ্টা করুন", "Try again")}
      />

      {loading ? (
        <AdminLoadingState message={pick("লোড হচ্ছে…", "Loading…")} />
      ) : rows.length === 0 ? (
        <AdminEmptyState
          title={pick("কোনো রিপোর্ট নেই", "No reports")}
          description={pick(
            "কেউ মান-সংক্রান্ত রিপোর্ট করলে এখানে দেখা যাবে।",
            "A report appears here once someone raises one.",
          )}
        />
      ) : (
        <AdminCard
          title={pick("রিপোর্ট তালিকা", "Report list")}
          subtitle={pick(`${n(rows.length)} টি রিপোর্ট`, `${n(rows.length)} reports`)}
          flush
        >
          <AdminTable
            caption={pick("মান-সংক্রান্ত রিপোর্ট", "Quality reports")}
            headers={[
              pick("রিপোর্ট", "Report"),
              pick("কোম্পানি / পরিচয়", "Company / identity"),
              pick("অবস্থা", "Status"),
              pick("কাজ", "Actions"),
            ]}
            rows={rows.map((report) => [
              <span key="report" className="block max-w-lg">
                <strong>
                  {report.category} · {report.severity}
                </strong>
                <span className="mt-1 block whitespace-pre-wrap text-xs">{report.description}</span>
              </span>,
              <span key="company" className="text-xs">
                <span className="block">{report.companyId}</span>
                <span className="block text-[var(--pd-admin-muted)]">
                  {report.reporterType} · {report.reporterUserId ?? pick("পরিচয় নেই", "No identity")}
                </span>
              </span>,
              <AdminBadge key="status" variant={report.status === "CLOSED" ? "neutral" : "warning"}>
                {report.status === "CLOSED" ? pick("বন্ধ", "Closed") : pick("খোলা", "Open")}
              </AdminBadge>,
              <AdminActionButton
                key="toggle"
                variant="secondary"
                onClick={() => void update(report.id, report.status === "CLOSED" ? "REOPEN" : "CLOSE")}
              >
                {report.status === "CLOSED" ? pick("পুনরায় খুলুন", "Reopen") : pick("বন্ধ করুন", "Close")}
              </AdminActionButton>
            ])}
          />
        </AdminCard>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { COMMENT_STATUS, QUESTION_STATUS, StatusBadge, fmt, pointer, useAdminData } from "./fz-shared";

type Detail = {
  id: string;
  status: string;
  isEmergency: boolean;
  symptoms: string | null;
  description: string | null;
  submittedAt: string;
  animal: { name: string; species: string; breed: string | null } | null;
  doctorName: string | null;
  review: { rating: number; comment: string | null; status: string } | null;
  comments: { id: string; body: string; authorRole: string; authorName: string; status: string; createdAt: string; openReports: number }[];
};

export function FreeZoneQuestionDetail({ id }: { id: string }) {
  const { data: d, error, reload } = useAdminData<Detail>(`/api/admin/free-zone-questions/${id}`);

  async function act(commentId: string, action: "HIDE" | "DISMISS") {
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/free-zone-comments/${commentId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }),
      );
      toast.success(action === "HIDE" ? "মন্তব্য লুকানো হয়েছে" : "মন্তব্য আবার দেখানো হচ্ছে");
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "সংরক্ষণ করা যায়নি");
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!d) return <AdminLoadingState message="লোড হচ্ছে…" />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="ফ্রি প্রশ্নের বিস্তারিত"
        description={<Link href="/admin/free-zone/questions" className={`text-[#ff6c2f] hover:underline ${pointer}`}>← সব প্রশ্ন</Link>}
      />
      <AdminFormSection title="প্রশ্ন">
        <div className="space-y-1 text-sm">
          <p><StatusBadge map={QUESTION_STATUS} value={d.status} /> {d.isEmergency ? "🚨 জরুরি" : ""}</p>
          <p>সময়: {fmt(d.submittedAt)}</p>
          <p>প্রাণী: {d.animal ? `${d.animal.name} (${d.animal.species}${d.animal.breed ? `, ${d.animal.breed}` : ""})` : "—"}</p>
          <p>লক্ষণ: {d.symptoms ?? "—"}</p>
          {d.description ? <p>বিবরণ: {d.description}</p> : null}
          <p>ডাক্তার: {d.doctorName ?? "—"}</p>
          {d.review ? <p>রিভিউ: {"★".repeat(d.review.rating)} {d.review.comment ?? ""} {d.review.status === "HIDDEN" ? "(লুকানো)" : ""}</p> : null}
        </div>
      </AdminFormSection>
      <AdminFormSection title={`মন্তব্য (${d.comments.length.toLocaleString("bn-BD")})`}>
        <div className="space-y-2 text-sm">
          {d.comments.length === 0 ? <p>কোনো মন্তব্য নেই।</p> : null}
          {d.comments.map((c) => (
            <div key={c.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-[var(--pd-admin-border)] p-3">
              <div className="min-w-0 space-y-1">
                <p className="font-medium">
                  {c.authorName} <span className="opacity-70">({c.authorRole === "DOCTOR" ? "ডাক্তার" : "গ্রাহক"})</span> · {fmt(c.createdAt)}
                </p>
                <p className="whitespace-pre-wrap">{c.body}</p>
                <p className="flex items-center gap-2">
                  <StatusBadge map={COMMENT_STATUS} value={c.status} />
                  {c.openReports > 0 ? <span className="text-red-600">{c.openReports.toLocaleString("bn-BD")}টি খোলা রিপোর্ট</span> : null}
                </p>
              </div>
              {c.status === "VISIBLE" || c.status === "HIDDEN_BY_OWNER" ? (
                <AdminActionButton variant="danger" className={pointer} onClick={() => void act(c.id, "HIDE")}>লুকান</AdminActionButton>
              ) : (
                <AdminActionButton variant="secondary" className={pointer} onClick={() => void act(c.id, "DISMISS")}>আবার দেখান</AdminActionButton>
              )}
            </div>
          ))}
        </div>
      </AdminFormSection>
    </div>
  );
}

"use client";

import { ArrowLeft } from "lucide-react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { ACTION_BN, LIST_HREF, fmtDate, usePdAudit } from "./pd-shared";

export function PdProductAudit() {
  const { items, error, reload } = usePdAudit();
  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!items) return <AdminLoadingState message="লোড হচ্ছে…" />;
  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="প্রাণী ডাক্তার পণ্য — পরিবর্তনের লগ"
        description="কে, কখন, কী বদলাল ও কেন। সর্বশেষ ২০০টি পরিবর্তন দেখানো হয়।"
        actions={
          <AdminActionButton href={LIST_HREF} variant="secondary">
            <ArrowLeft className="mr-1 inline size-4" aria-hidden />
            পণ্য তালিকা
          </AdminActionButton>
        }
      />
      {items.length === 0 ? (
        <AdminEmptyState title="এখনো কোনো পরিবর্তন নেই" description="কোনো পণ্য এডিট করলে এখানে রেকর্ড হবে।" />
      ) : (
        <AdminTable
          headers={["সময়", "পণ্য", "ধরন", "পরিবর্তন", "কারণ", "অ্যাডমিন আইডি"]}
          rows={items.map((a) => [fmtDate(a.at), a.code, ACTION_BN[a.action], a.change, a.reason, <span key="i" className="text-xs text-[var(--pd-admin-muted)]">{a.actorId}</span>])}
        />
      )}
    </div>
  );
}

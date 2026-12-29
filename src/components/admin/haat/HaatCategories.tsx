"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { haatApi, type HaatCategory } from "@/lib/admin/haat-api";

import { useHaatAction, useHaatLoad, useHaatText } from "./haat-shared";

const TYPE: Record<string, [string, string]> = { ANIMAL: ["প্রাণী", "Animal"], POULTRY_LOT: ["ঝাঁক", "Flock"], PRODUCE: ["খামার পণ্য", "Produce"], EQUIPMENT: ["সরঞ্জাম", "Equipment"] };

export function HaatCategories() {
  const { pick, n } = useHaatText();
  const { data, error, reload } = useHaatLoad(haatApi.categories);
  const { busy, run } = useHaatAction();
  const [edit, setEdit] = useState<HaatCategory | null>(null);

  const save = async (row: HaatCategory) => {
    const { id, labelBn, labelEn, enabled, sortOrder } = row;
    if (await run(() => haatApi.saveCategory({ id, labelBn: labelBn.trim(), labelEn: labelEn.trim(), enabled, sortOrder }), pick("সংরক্ষণ হয়েছে", "Saved"))) setEdit(null);
    await reload();
  };
  const toggle = async (row: HaatCategory) => {
    if (row.enabled && !(await adminConfirm(pick(`"${row.labelBn}" বন্ধ করলে এর ${n(row._count.listings)}টি চালু বিজ্ঞাপন অ্যাপে আর দেখা যাবে না। বন্ধ করবেন?`, `Closing "${row.labelEn}" hides its ${n(row._count.listings)} live ads. Close it?`)))) return;
    await save({ ...row, enabled: !row.enabled });
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader title={pick("হাটের বিভাগ", "Haat categories")} description={pick("কোন বিভাগ অ্যাপে চালু থাকবে, তা এখানে ঠিক হয়", "Choose which categories are open in the app")} />
      {error ? <AdminErrorState message={error} onRetry={() => void reload()} /> : null}
      {!data ? (
        error ? null : <AdminLoadingState />
      ) : (
        <AdminCard flush>
          <AdminTable
            headers={[pick("বিভাগ", "Category"), pick("ধরন", "Type"), pick("ক্রম", "Order"), pick("চালু বিজ্ঞাপন", "Live ads"), pick("অবস্থা", "State"), pick("কাজ", "Actions")]}
            rows={data.map((row) => [
              pick(row.labelBn, row.labelEn),
              TYPE[row.type] ? pick(...TYPE[row.type]!) : row.type,
              n(row.sortOrder),
              n(row._count.listings),
              <AdminBadge key="s" variant={row.enabled ? "success" : "neutral"}>{row.enabled ? pick("চালু", "Open") : pick("বন্ধ", "Closed")}</AdminBadge>,
              <div key="a" className="flex flex-wrap gap-2">
                <AdminActionButton variant="secondary" disabled={busy} onClick={() => setEdit(row)}>{pick("সম্পাদনা", "Edit")}</AdminActionButton>
                <AdminActionButton variant="ghost" disabled={busy} onClick={() => void toggle(row)}>{row.enabled ? pick("বন্ধ করুন", "Close") : pick("চালু করুন", "Open")}</AdminActionButton>
              </div>,
            ])}
          />
        </AdminCard>
      )}
      {edit ? (
        <AdminModal
          title={pick("বিভাগ সম্পাদনা", "Edit category")}
          closeLabel={pick("বন্ধ", "Close")}
          onClose={() => setEdit(null)}
          footer={<AdminActionButton disabled={busy || !edit.labelBn.trim() || !edit.labelEn.trim()} onClick={() => void save(edit)}>{pick("সংরক্ষণ", "Save")}</AdminActionButton>}
        >
          <div className="space-y-4">
            <label className={adminLabelClass()}>{pick("বাংলা নাম", "Bengali name")}<input className={adminInputClass("mt-1")} maxLength={60} value={edit.labelBn} onChange={(e) => setEdit({ ...edit, labelBn: e.target.value })} /></label>
            <label className={adminLabelClass()}>{pick("ইংরেজি নাম", "English name")}<input className={adminInputClass("mt-1")} maxLength={60} value={edit.labelEn} onChange={(e) => setEdit({ ...edit, labelEn: e.target.value })} /></label>
            <label className={adminLabelClass()}>{pick("ক্রম (ছোট আগে)", "Order (small first)")}<input className={adminInputClass("mt-1")} type="number" value={edit.sortOrder} onChange={(e) => setEdit({ ...edit, sortOrder: Math.trunc(Number(e.target.value)) || 0 })} /></label>
          </div>
        </AdminModal>
      ) : null}
    </div>
  );
}

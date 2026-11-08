"use client";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminRemoteList } from "@/components/admin/shared/AdminRemoteList";

type Row = {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  sex: string | null;
  active: boolean;
  weightKg: number | null;
  customer: { id: string; displayName: string };
};

export function AnimalsList() {
  return (
    <AdminRemoteList<Row>
      endpoint="/api/admin/animals"
      rowsKey="animals"
      searchPlaceholder="নাম, জাত, ট্যাগ বা মালিক খুঁজুন"
      emptyTitle="কোনো প্রাণী পাওয়া যায়নি"
      filters={[
        {
          name: "active",
          label: "অবস্থা",
          options: [
            { value: "true", label: "সক্রিয়" },
            { value: "false", label: "নিষ্ক্রিয়" },
          ],
        },
      ]}
      columns={[
        { header: "নাম", cell: (r) => r.name },
        { header: "প্রজাতি", cell: (r) => r.species },
        { header: "জাত", cell: (r) => r.breed ?? "—" },
        { header: "লিঙ্গ", cell: (r) => r.sex ?? "—" },
        { header: "ওজন (কেজি)", cell: (r) => r.weightKg ?? "—" },
        { header: "মালিক", cell: (r) => r.customer.displayName },
        {
          header: "অবস্থা",
          cell: (r) => <AdminBadge variant={r.active ? "success" : "neutral"}>{r.active ? "সক্রিয়" : "নিষ্ক্রিয়"}</AdminBadge>,
        },
      ]}
    />
  );
}

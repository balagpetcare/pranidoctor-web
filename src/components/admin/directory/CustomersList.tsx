"use client";

import { AdminRemoteList } from "@/components/admin/shared/AdminRemoteList";

import { fmtDate } from "./UsersList";

type Row = {
  id: string;
  displayName: string;
  primaryVillageName: string | null;
  createdAt: string;
  animalCount: number;
  farmCount: number;
  user: { email: string; phone: string | null; status: string };
};

export function CustomersList() {
  return (
    <AdminRemoteList<Row>
      endpoint="/api/admin/customers"
      rowsKey="customers"
      searchPlaceholder="নাম, ইমেইল, ফোন বা গ্রাম খুঁজুন"
      emptyTitle="কোনো কাস্টমার পাওয়া যায়নি"
      columns={[
        { header: "নাম", cell: (r) => r.displayName },
        { header: "ইমেইল", cell: (r) => r.user.email },
        { header: "ফোন", cell: (r) => r.user.phone ?? "—" },
        { header: "গ্রাম", cell: (r) => r.primaryVillageName ?? "—" },
        { header: "প্রাণী", cell: (r) => r.animalCount },
        { header: "খামার", cell: (r) => r.farmCount },
        { header: "যোগদান", cell: (r) => fmtDate(r.createdAt) },
      ]}
    />
  );
}

"use client";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminRemoteList } from "@/components/admin/shared/AdminRemoteList";

type Row = { id: string; email: string; phone: string | null; role: string; status: string; createdAt: string };

const ROLES = ["SUPER_ADMIN", "ADMIN", "SUPPORT", "DOCTOR", "AI_TECHNICIAN", "HEALTH_WORKER", "CUSTOMER"];
const STATUSES = ["ACTIVE", "SUSPENDED", "PENDING_VERIFICATION", "INVITED", "DELETED"];

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" });
}

export function UsersList() {
  return (
    <AdminRemoteList<Row>
      endpoint="/api/admin/users"
      rowsKey="users"
      searchPlaceholder="ইমেইল বা ফোন খুঁজুন"
      emptyTitle="কোনো ইউজার পাওয়া যায়নি"
      filters={[
        { name: "role", label: "রোল", options: ROLES.map((v) => ({ value: v, label: v })) },
        { name: "status", label: "স্ট্যাটাস", options: STATUSES.map((v) => ({ value: v, label: v })) },
      ]}
      columns={[
        { header: "ইমেইল", cell: (r) => r.email },
        { header: "ফোন", cell: (r) => r.phone ?? "—" },
        { header: "রোল", cell: (r) => <AdminBadge variant="info">{r.role}</AdminBadge> },
        {
          header: "স্ট্যাটাস",
          cell: (r) => (
            <AdminBadge variant={r.status === "ACTIVE" ? "success" : r.status === "DELETED" ? "danger" : "warning"}>
              {r.status}
            </AdminBadge>
          ),
        },
        { header: "তৈরি", cell: (r) => fmtDate(r.createdAt) },
      ]}
    />
  );
}

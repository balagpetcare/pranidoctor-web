"use client";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminRemoteList } from "@/components/admin/shared/AdminRemoteList";

import { fmtDate } from "./UsersList";

type Row = {
  id: string;
  action: string;
  role: string | null;
  channel: string;
  ipAddress: string | null;
  createdAt: string;
  user: { id: string; email: string } | null;
};

const ACTIONS = [
  "LOGIN_SUCCESS", "LOGIN_FAILURE", "LOGOUT", "OTP_REQUEST", "OTP_VERIFY_SUCCESS", "OTP_VERIFY_FAILURE",
  "REFRESH_SUCCESS", "REFRESH_FAILURE", "PERMISSION_DENIED", "SESSION_REVOKED", "DEVICE_REGISTERED", "DEVICE_REVOKED",
];

export function AuthAuditList() {
  return (
    <AdminRemoteList<Row>
      endpoint="/api/admin/audit/auth"
      rowsKey="events"
      searchPlaceholder="ইমেইল বা IP খুঁজুন"
      emptyTitle="কোনো অডিট ইভেন্ট নেই"
      filters={[{ name: "action", label: "ইভেন্ট", options: ACTIONS.map((v) => ({ value: v, label: v })) }]}
      columns={[
        { header: "সময়", cell: (r) => fmtDate(r.createdAt) },
        {
          header: "ইভেন্ট",
          cell: (r) => (
            <AdminBadge variant={r.action.endsWith("FAILURE") || r.action === "PERMISSION_DENIED" ? "danger" : "info"}>
              {r.action}
            </AdminBadge>
          ),
        },
        { header: "ইউজার", cell: (r) => r.user?.email ?? "—" },
        { header: "রোল", cell: (r) => r.role ?? "—" },
        { header: "চ্যানেল", cell: (r) => r.channel },
        { header: "IP", cell: (r) => r.ipAddress ?? "—" },
      ]}
    />
  );
}

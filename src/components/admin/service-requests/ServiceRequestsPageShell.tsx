import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";

import {
  ServiceRequestsList,
  type ServiceRequestsListProps,
} from "./ServiceRequestsList";

export type ServiceRequestsPageShellProps = {
  title: string;
  description: string;
  listProps?: ServiceRequestsListProps;
};

export function ServiceRequestsPageShell({
  title,
  description,
  listProps,
}: ServiceRequestsPageShellProps) {
  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title={title} description={description} />
      <div className="flex flex-wrap gap-2">
        <AdminActionButton href="/admin/prescriptions" variant="secondary">
          প্রেসক্রিপশন
        </AdminActionButton>
      </div>
      <ServiceRequestsList {...listProps} />
    </div>
  );
}

import { ServiceApprovals } from "@/components/admin/service-catalog/ServiceApprovals";
import { parseServiceKind } from "@/components/admin/service-catalog/service-approval-kinds";

export default async function ServiceApprovalsPage({ searchParams }: {
  searchParams: Promise<{ kind?: string | string[] }>;
}) {
  const { kind } = await searchParams;
  const initialKind = parseServiceKind(kind);
  return <ServiceApprovals key={initialKind} initialKind={initialKind} />;
}

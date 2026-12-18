import { TechnicianPageHeading } from "@/components/admin/ai-technicians/TechnicianPageHeading";
import { TechnicianDetailPanel } from "@/components/admin/ai-technicians/TechnicianDetailPanel";

export default async function AiTechnicianDetailPage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;

  return (
    <div className="flex flex-col space-y-6">
      <TechnicianPageHeading mode="detail" />
      <TechnicianDetailPanel technicianId={id} />
    </div>
  );
}

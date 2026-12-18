import { TechnicianPageHeading } from "@/components/admin/ai-technicians/TechnicianPageHeading";
import { TechnicianProfileForm } from "@/components/admin/ai-technicians/TechnicianProfileForm";

export default async function EditAiTechnicianPage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;

  return (
    <div className="flex flex-col space-y-6">
      <TechnicianPageHeading mode="edit" />
      <TechnicianProfileForm mode="edit" technicianId={id} />
    </div>
  );
}

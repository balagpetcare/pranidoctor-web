import { TechnicianPageHeading } from "@/components/admin/ai-technicians/TechnicianPageHeading";
import { TechnicianProfileForm } from "@/components/admin/ai-technicians/TechnicianProfileForm";

export default function NewAiTechnicianPage() {
  return (
    <div className="flex flex-col space-y-6">
      <TechnicianPageHeading mode="new" />
      <TechnicianProfileForm mode="create" />
    </div>
  );
}

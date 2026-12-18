import { DoctorPageHeading } from "@/components/admin/doctors/DoctorPageHeading";
import { DoctorProfileForm } from "@/components/admin/doctors/DoctorProfileForm";

export default function NewDoctorPage() {
  return <div className="w-full min-w-0 space-y-5">
    <DoctorPageHeading mode="create" />
    <DoctorProfileForm mode="create" />
  </div>;
}

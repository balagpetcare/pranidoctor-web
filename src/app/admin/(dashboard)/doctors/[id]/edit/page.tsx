import { DoctorPageHeading } from "@/components/admin/doctors/DoctorPageHeading";
import { DoctorProfileForm } from "@/components/admin/doctors/DoctorProfileForm";

export default async function EditDoctorPage({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return <div className="w-full min-w-0 space-y-5">
    <DoctorPageHeading mode="edit" doctorId={id} />
    <DoctorProfileForm mode="edit" doctorId={id} />
  </div>;
}

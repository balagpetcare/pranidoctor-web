import { redirect } from "next/navigation";

export default function DoctorServiceReviewPage() {
  redirect("/admin/service-approvals?kind=DOCTOR");
}

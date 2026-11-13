import { redirect } from "next/navigation";

/**
 * Doctors cannot be created from the admin panel any more: they apply from the
 * partner app and are verified in the Medical Team verification queue.
 */
export default function NewDoctorPage() {
  redirect("/admin/partner-verifications?role=DOCTOR");
}

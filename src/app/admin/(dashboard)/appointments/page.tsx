import { redirect } from "next/navigation";

/** Appointments were the same list as service requests under another title; the old address still works. */
export default function Page() {
  redirect("/admin/service-requests");
}

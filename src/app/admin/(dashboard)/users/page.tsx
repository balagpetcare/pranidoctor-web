import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { UsersList } from "@/components/admin/directory/UsersList";

export default function Page() {
  return (
    <>
      <AdminPageHeader title="ইউজার" description="সিস্টেমের সব ইউজার (শুধু পড়ার জন্য)।" />
      <UsersList />
    </>
  );
}

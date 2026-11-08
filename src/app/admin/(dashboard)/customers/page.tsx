import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { CustomersList } from "@/components/admin/directory/CustomersList";

export default function Page() {
  return (
    <>
      <AdminPageHeader title="কাস্টমার" description="গ্রাহক প্রোফাইল, প্রাণী ও খামারের সংখ্যাসহ।" />
      <CustomersList />
    </>
  );
}

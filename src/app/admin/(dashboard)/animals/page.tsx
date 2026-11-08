import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AnimalsList } from "@/components/admin/directory/AnimalsList";

export default function Page() {
  return (
    <>
      <AdminPageHeader title="প্রাণীর প্রোফাইল" description="গ্রাহকদের নিবন্ধিত প্রাণী।" />
      <AnimalsList />
    </>
  );
}

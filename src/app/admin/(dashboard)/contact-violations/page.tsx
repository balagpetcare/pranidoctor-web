import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { ContactViolationsList } from "@/components/admin/contact-guard/ContactViolationsList";

export default function Page() {
  return (
    <>
      <AdminPageHeader
        title="কন্ট্যাক্ট ভায়োলেশন"
        description="সার্ভিস, বিবরণ, প্রেসক্রিপশন ও ছবিতে ব্যক্তিগত ফোন/ইমেইল/হোয়াটসঅ্যাপ ধরা পড়লে এখানে দেখা যায়। ৩ বার হলে অ্যাকাউন্ট স্বয়ংক্রিয়ভাবে স্থগিত হয়।"
      />
      <ContactViolationsList />
    </>
  );
}

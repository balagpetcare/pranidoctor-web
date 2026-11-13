import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { FarmSetupManager } from "@/components/admin/farm-setup/FarmSetupManager";

export default function FarmSetupPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6" lang="bn">
      <AdminPageHeader
        title="খামার সেটআপ"
        description="মোবাইল অ্যাপে খামার রেজিস্ট্রেশনের সময় যে ধরন ও উপধরন দেখানো হবে, সেগুলো এখান থেকে ঠিক করুন।"
      />
      <FarmSetupManager />
    </div>
  );
}

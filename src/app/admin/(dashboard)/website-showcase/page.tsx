import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { WebsiteShowcaseAdmin } from "@/components/admin/public-showcase/WebsiteShowcaseAdmin";
import { ensureAdminCapability } from "@/lib/admin-auth/dashboard-guard";

export default async function Page() {
  await ensureAdminCapability("showcase.view");

  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader
        title="ওয়েবসাইট শোকেস"
        description="গাইড, বুল স্টেশন, বুল ও পণ্য — কোনটি পাবলিক ওয়েবসাইটে যাবে এবং কী আটকে রেখেছে। শুধু সেগুলোই প্রকাশ করা যায় যেগুলো ওয়েবসাইট সত্যিই রেন্ডার করবে।"
      />
      <WebsiteShowcaseAdmin />
    </div>
  );
}

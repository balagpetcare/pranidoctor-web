import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { FeedCatalogList } from "@/components/admin/feed-catalog/FeedCatalogList";
import { FeedEcosystemShell } from "@/components/admin/feed-ecosystem/FeedEcosystemShell";

export default function FeedCatalogPage() {
  return (
    <FeedEcosystemShell>
      <AdminPageHeader
        title="খাদ্য মাস্টার ক্যাটালগ"
        description="বাংলাদেশের গবাদি পশুর খাদ্য তালিকা — দাম ও সক্রিয়তা পরিচালনা।"
        actions={
          <AdminActionButton href="/admin/feed-catalog/new" variant="primary">
            নতুন খাদ্য
          </AdminActionButton>
        }
      />
      <FeedCatalogList />
    </FeedEcosystemShell>
  );
}

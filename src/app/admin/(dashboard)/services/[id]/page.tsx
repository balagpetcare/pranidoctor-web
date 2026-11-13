import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { ServiceDetailAdmin } from "@/components/admin/services/ServiceDetailAdmin";

export default async function ServiceDetailPage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;
  return (
    <div className="mx-auto flex max-w-5xl flex-col space-y-6" lang="bn">
      <AdminActionButton href="/admin/services" variant="ghost">
        ← সব সেবা
      </AdminActionButton>
      <ServiceDetailAdmin id={id} />
    </div>
  );
}

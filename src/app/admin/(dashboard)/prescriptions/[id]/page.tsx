import { AdminActionButton } from '@/components/admin-ui/AdminActionButton';
import { AdminPageHeader } from '@/components/admin-ui/AdminPageHeader';
import { PrescriptionDetailPanel } from '@/components/admin/prescriptions/PrescriptionDetailPanel';

export default async function PrescriptionDetailPage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;

  return (
    <div className="mx-auto flex max-w-4xl flex-col space-y-6" lang="bn">
      <AdminActionButton href="/admin/prescriptions" variant="ghost">
        ← প্রেসক্রিপশন তালিকা
      </AdminActionButton>
      <AdminPageHeader
        title="প্রেসক্রিপশন বিস্তারিত"
        description={
          <>
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
              {id}
            </span>
            <span className="mt-1 block text-sm text-zinc-600 dark:text-zinc-400">
              ওষুধ, রোগী, পশু, সেবা অনুরোধ ও কেস রেফারেন্স।
            </span>
          </>
        }
      />
      <PrescriptionDetailPanel prescriptionId={id} />
    </div>
  );
}

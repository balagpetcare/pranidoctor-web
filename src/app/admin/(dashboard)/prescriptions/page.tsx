import { AdminPageHeader } from '@/components/admin-ui/AdminPageHeader';
import { PrescriptionsList } from '@/components/admin/prescriptions/PrescriptionsList';

export default async function PrescriptionsPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ serviceRequestId?: string }>;
}>) {
  const sp = await searchParams;

  return (
    <div className="mx-auto flex max-w-6xl flex-col space-y-6" lang="bn">
      <AdminPageHeader
        title="প্রেসক্রিপশন"
        description="চিকিৎসা প্রেসক্রিপশন তালিকা — সেবা অনুরোধ ও ডাক্তার ওয়ার্কফ্লো থেকে তৈরি।"
      />
      <PrescriptionsList initialServiceRequestId={sp.serviceRequestId} />
    </div>
  );
}

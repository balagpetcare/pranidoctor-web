import { DoctorDetailPanel } from "@/components/admin/doctors/DoctorDetailPanel";

export default async function DoctorDetailPage({ params, searchParams }: Readonly<{
  params: Promise<{ id: string }>;
  searchParams: Promise<{ section?: string | string[] }>;
}>) {
  const { id } = await params;
  const { section } = await searchParams;
  return <DoctorDetailPanel doctorId={id} initialSection={typeof section === "string" ? section : undefined} />;
}

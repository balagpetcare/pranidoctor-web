import { AreaForm } from "@/components/admin/areas/AreaForm";

export default async function EditAreaPage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;

  return (
    <div className="mx-auto max-w-6xl" lang="bn">
      <AreaForm mode="edit" areaId={id} />
    </div>
  );
}

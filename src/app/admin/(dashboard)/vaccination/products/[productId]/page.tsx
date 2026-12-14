import { VaccinationProductEditor } from "@/components/admin/vaccination/VaccinationProductEditor";

export default async function Page({ params }: Readonly<{ params: Promise<{ productId: string }> }>) {
  const { productId } = await params;
  return <VaccinationProductEditor productId={productId} />;
}

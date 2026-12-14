import { DewormingProductEditor } from "@/components/admin/deworming/DewormingProductEditor";

export default async function Page({ params }: Readonly<{ params: Promise<{ productId: string }> }>) {
  const { productId } = await params;
  return <DewormingProductEditor productId={productId} />;
}

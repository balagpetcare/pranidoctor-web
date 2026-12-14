import { PdProductEditor } from "@/components/admin/pd-products/PdProductEditor";

export default async function Page({ params }: Readonly<{ params: Promise<{ code: string }> }>) {
  const { code } = await params;
  return <PdProductEditor code={decodeURIComponent(code)} />;
}

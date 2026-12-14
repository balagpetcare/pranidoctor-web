import { IngredientEditor } from "@/components/admin/feed-engine/IngredientEditor";

export default async function Page({ params }: Readonly<{ params: Promise<{ code: string }> }>) {
  const { code } = await params;
  return <IngredientEditor code={decodeURIComponent(code)} />;
}

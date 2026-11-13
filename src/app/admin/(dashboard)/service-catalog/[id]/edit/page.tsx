import { Suspense } from "react";

import { CatalogItemForm } from "@/components/admin/service-catalog/CatalogItemForm";

export default async function EditCatalogItemPage({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return (
    <Suspense>
      <CatalogItemForm key={id} itemId={id} />
    </Suspense>
  );
}

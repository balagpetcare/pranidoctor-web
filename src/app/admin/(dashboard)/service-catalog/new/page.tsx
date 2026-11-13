import { Suspense } from "react";

import { CatalogItemForm } from "@/components/admin/service-catalog/CatalogItemForm";

export default function NewCatalogItemPage() {
  return (
    <Suspense>
      <CatalogItemForm itemId={null} />
    </Suspense>
  );
}

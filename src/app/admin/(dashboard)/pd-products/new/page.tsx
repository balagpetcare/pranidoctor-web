import { Suspense } from "react";

import { PdProductCreate } from "@/components/admin/pd-products/PdProductCreate";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PdProductCreate />
    </Suspense>
  );
}

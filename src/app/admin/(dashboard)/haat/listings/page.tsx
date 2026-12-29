import { Suspense } from "react";

import { HaatListings } from "@/components/admin/haat/HaatListings";

export default function Page() {
  return (
    <Suspense>
      <HaatListings />
    </Suspense>
  );
}

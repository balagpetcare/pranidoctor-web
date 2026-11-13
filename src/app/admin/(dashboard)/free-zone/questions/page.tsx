import { Suspense } from "react";

import { FreeZoneQuestions } from "@/components/admin/free-zone/FreeZoneQuestions";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FreeZoneQuestions />
    </Suspense>
  );
}

import { notFound } from "next/navigation";

import { DewormingReviewPage } from "@/components/admin/deworming/DewormingReviewPage";

export default async function Page({ params }: Readonly<{ params: Promise<{ type: string; id: string }> }>) {
  const { type, id } = await params;
  if (type !== "product" && type !== "rule") notFound();
  return <DewormingReviewPage entityType={type === "product" ? "PRODUCT" : "RULE_VERSION"} id={id} />;
}

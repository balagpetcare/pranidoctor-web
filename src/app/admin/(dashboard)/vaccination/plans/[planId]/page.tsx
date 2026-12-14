import { VaccinationPlanReview } from "@/components/admin/vaccination/VaccinationPlanReview";

export default async function Page({ params }: Readonly<{ params: Promise<{ planId: string }> }>) {
  const { planId } = await params;
  return <VaccinationPlanReview planId={planId} />;
}

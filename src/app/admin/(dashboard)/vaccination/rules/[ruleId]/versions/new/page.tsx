import { VaccinationRuleEditor } from "@/components/admin/vaccination/VaccinationRuleEditor";

type Props = { params: Promise<{ ruleId: string }> };

export default async function NewRuleVersionPage({ params }: Props) {
  const { ruleId } = await params;
  return <VaccinationRuleEditor ruleId={ruleId} versionId={null} />;
}

import { VaccinationRuleEditor } from "@/components/admin/vaccination/VaccinationRuleEditor";

type Props = { params: Promise<{ ruleId: string; versionId: string }> };

export default async function EditRuleVersionPage({ params }: Props) {
  const { ruleId, versionId } = await params;
  return <VaccinationRuleEditor ruleId={ruleId} versionId={versionId} />;
}

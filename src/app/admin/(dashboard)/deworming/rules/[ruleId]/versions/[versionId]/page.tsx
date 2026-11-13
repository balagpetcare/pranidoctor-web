import { DewormingRuleEditor } from "@/components/admin/deworming/DewormingRuleEditor";

type Props = { params: Promise<{ ruleId: string; versionId: string }> };

export default async function EditRuleVersionPage({ params }: Props) {
  const { ruleId, versionId } = await params;
  return <DewormingRuleEditor ruleId={ruleId} versionId={versionId} />;
}

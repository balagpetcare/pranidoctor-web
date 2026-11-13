import { DewormingRuleEditor } from "@/components/admin/deworming/DewormingRuleEditor";

type Props = { params: Promise<{ ruleId: string }> };

export default async function NewRuleVersionPage({ params }: Props) {
  const { ruleId } = await params;
  return <DewormingRuleEditor ruleId={ruleId} versionId={null} />;
}

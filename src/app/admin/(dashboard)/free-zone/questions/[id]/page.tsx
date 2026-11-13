import { FreeZoneQuestionDetail } from "@/components/admin/free-zone/FreeZoneQuestionDetail";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FreeZoneQuestionDetail id={id} />;
}

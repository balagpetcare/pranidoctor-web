import { RequirementSetEditor } from "@/components/admin/feed-engine/RequirementSetEditor";

export default async function Page({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return <RequirementSetEditor id={id} />;
}

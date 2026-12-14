import { RequirementSetEditor } from "@/components/admin/feed-engine/RequirementSetEditor";

export default async function Page({ searchParams }: Readonly<{ searchParams: Promise<{ from?: string }> }>) {
  const { from } = await searchParams;
  return <RequirementSetEditor id={null} fromId={from ?? null} />;
}

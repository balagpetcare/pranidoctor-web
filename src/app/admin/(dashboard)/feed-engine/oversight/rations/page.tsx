import { OversightRations } from "@/components/admin/feed-engine/oversight/OversightRations";

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const sp = await searchParams;
  return <OversightRations initialState={sp.state} />;
}

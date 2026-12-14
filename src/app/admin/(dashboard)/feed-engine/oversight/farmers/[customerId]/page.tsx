import { OversightFarmer } from "@/components/admin/feed-engine/oversight/OversightFarmer";

export default async function Page({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  return <OversightFarmer customerId={customerId} />;
}

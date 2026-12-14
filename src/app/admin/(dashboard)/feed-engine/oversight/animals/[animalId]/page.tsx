import { OversightAnimal } from "@/components/admin/feed-engine/oversight/OversightAnimal";

export default async function Page({ params }: { params: Promise<{ animalId: string }> }) {
  const { animalId } = await params;
  return <OversightAnimal animalId={animalId} />;
}

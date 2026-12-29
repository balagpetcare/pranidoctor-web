import { HaatListingReview } from "@/components/admin/haat/HaatListingReview";

export default async function Page({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return <HaatListingReview id={id} />;
}

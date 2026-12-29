import { ShowcaseDetail } from "@/components/public-site/showcase-pages";
import { publicItemMetadata } from "@/lib/public-site/metadata";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const id = (await params).slug;
  return publicItemMetadata("guides", id, "/guides/" + encodeURIComponent(id));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <ShowcaseDetail type="guides" id={(await params).slug} />;
}

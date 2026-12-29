import { ShowcaseDetail } from "@/components/public-site/showcase-pages";
import { publicItemMetadata } from "@/lib/public-site/metadata";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  return publicItemMetadata("products", id, "/shop/product/" + encodeURIComponent(id));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ShowcaseDetail type="products" id={(await params).id} />;
}

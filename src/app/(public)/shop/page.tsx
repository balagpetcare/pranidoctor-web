import { ShowcaseList } from "@/components/public-site/showcase-pages";
import { publicMetadata } from "@/lib/public-site/metadata";
import type { QueryProps } from "@/components/public-site/service-pages";

export const metadata = publicMetadata("পণ্যের ক্যাটালগ", "/shop");

export default function Page(props: QueryProps) { return <ShowcaseList {...props} type="products" />; }

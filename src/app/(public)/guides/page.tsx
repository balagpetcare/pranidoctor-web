import { ShowcaseList } from "@/components/public-site/showcase-pages";
import { publicMetadata } from "@/lib/public-site/metadata";
import type { QueryProps } from "@/components/public-site/service-pages";

export const metadata = publicMetadata("গাইড ও ব্লগ", "/guides");

export default function Page(props: QueryProps) { return <ShowcaseList {...props} type="guides" />; }

import { ShowcaseList } from "@/components/public-site/showcase-pages";
import { publicMetadata } from "@/lib/public-site/metadata";
import type { QueryProps } from "@/components/public-site/service-pages";

export const metadata = publicMetadata("বুল স্টেশন", "/bull-stations");

export default function Page(props: QueryProps) { return <ShowcaseList {...props} type="bull-stations" />; }

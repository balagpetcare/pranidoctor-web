import { SearchPage } from "@/components/public-site/showcase-pages";
import { publicMetadata } from "@/lib/public-site/metadata";

export const metadata = { ...publicMetadata("অনুসন্ধান", "/search"), robots: { index: false, follow: true } };
export default SearchPage;

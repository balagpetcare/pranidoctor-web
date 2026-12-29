import { PublicShell } from "@/components/public-site/shell";
import { HomePage } from "@/components/public-site/service-pages";
import { publicMetadata } from "@/lib/public-site/metadata";

export const metadata = publicMetadata("Animal care and farm support", "/");
export default function Page() {
  return <PublicShell><HomePage /></PublicShell>;
}

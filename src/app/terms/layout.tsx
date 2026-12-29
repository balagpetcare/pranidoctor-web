import { PublicShell } from "@/components/public-site/shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PublicShell><div className="pw-container">{children}</div></PublicShell>;
}

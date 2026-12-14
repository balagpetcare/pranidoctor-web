import { PortalShell } from "@/components/portal/PortalShell";

export default function PortalAppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <PortalShell>{children}</PortalShell>;
}

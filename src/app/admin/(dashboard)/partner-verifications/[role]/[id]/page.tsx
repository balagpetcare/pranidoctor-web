import { PartnerApplicationDetail } from "@/components/admin/partner-verification/PartnerApplicationDetail";

type Props = { params: Promise<{ role: string; id: string }> };

export default async function PartnerApplicationPage({ params }: Props) {
  const { role, id } = await params;
  return <PartnerApplicationDetail role={role} id={id} />;
}

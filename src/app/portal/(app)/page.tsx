"use client";

import { usePortalMe } from "@/components/portal/PortalShell";
import { usePortalLang } from "@/components/portal/usePortalLang";

export default function PortalHomePage() {
  const me = usePortalMe();
  const { t, lang } = usePortalLang();
  if (!me) return null;
  return (
    <section className="space-y-3">
      <h1 className="text-xl font-semibold">{t.dashboard}</h1>
      <dl className="grid max-w-md grid-cols-[8rem_1fr] gap-y-2 rounded-lg border border-zinc-200 bg-white p-4 text-sm">
        <dt className="text-zinc-500">{t.org}</dt>
        <dd>{lang === "bn" ? me.organization.nameBn : me.organization.nameEn}</dd>
        <dt className="text-zinc-500">{t.role}</dt>
        <dd>{me.orgRole}</dd>
        <dt className="text-zinc-500">{t.email}</dt>
        <dd>{me.user.email}</dd>
      </dl>
    </section>
  );
}

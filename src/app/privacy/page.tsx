import type { Metadata } from "next";
import Link from "next/link";
import { LegalPending } from "@/components/public-site/legal-pending";

import {
  PRIVACY_POLICY_SECTIONS,
  PRIVACY_POLICY_VERSION,
} from "@/lib/legal/privacy-policy-content";

export const metadata: Metadata = {
  title: "Privacy Policy — Prani Doctor",
  description: "How Prani Doctor collects, uses, and protects your data.",
};

export default function PrivacyPolicyPage() {
  if (process.env.PUBLIC_PRIVACY_APPROVED !== "true") return <LegalPending kind="privacy" />;
  return (
    <div className="pw-legal pw-section">
      <h1>Privacy Policy</h1>
      <p className="text-sm text-muted-foreground not-prose">
        Version {PRIVACY_POLICY_VERSION} · Effective 30 May 2026
      </p>

      {PRIVACY_POLICY_SECTIONS.map((section) => (
        <section key={section.id} id={section.id}>
          <h2>{section.title}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
        </section>
      ))}

      <p className="not-prose text-sm text-muted-foreground">
        <Link className="underline" href="/terms">
          Terms of Service
        </Link>
        {" · "}
        <a className="underline" href="mailto:support@pranidoctor.com">
          support@pranidoctor.com
        </a>
      </p>
    </div>
  );
}

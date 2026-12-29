import Link from "next/link";
import { getPublicPreferences } from "@/lib/public-site/locale";
import { Breadcrumb, Intro, tr } from "./shared";

export async function LegalPending({ kind }: { kind: "privacy" | "terms" }) {
  const { locale } = await getPublicPreferences();
  const title = kind === "privacy" ? tr(locale, "গোপনীয়তা নীতি", "Privacy policy") : tr(locale, "ব্যবহারের শর্ত", "Terms of service");
  return <><Breadcrumb locale={locale} items={[[title]]} /><div className="pw-container pw-section">
    <Intro title={title} /><div className="pw-notice" role="status">
      {tr(locale, "ওয়েবসাইটের আইনি লেখার অনুমোদন বাকি আছে। অনুমোদিত সংস্করণ এখানে প্রকাশ করা হবে।", "The website legal text is awaiting approval. The approved version will appear here.")}
    </div><Link className="pw-text-link" href="/help">{tr(locale, "সহায়তা কেন্দ্রে যান", "Visit help centre")}</Link>
  </div></>;
}

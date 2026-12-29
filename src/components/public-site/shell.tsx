import Link from "next/link";
import { PawPrint, Smartphone } from "lucide-react";
import { getPublicPreferences, tr } from "@/lib/public-site/locale";
import { PublicNavigation } from "./navigation";
import "@/styles/public-site.css";

export async function PublicShell({ children }: { children: React.ReactNode }) {
  const { locale, theme } = await getPublicPreferences();
  const t = (bn: string, en: string) => tr(locale, bn, en);
  const groups = [
    [t("সেবা", "Services"), [["/services", t("সব সেবা", "All services")], ["/doctors", t("ডাক্তার খুঁজুন", "Find doctors")], ["/bull-stations", t("বুল স্টেশন", "Bull stations")], ["/shop", t("পণ্যের ক্যাটালগ", "Catalogue")]]],
    [t("প্রাণী ডাক্তার", "PraniDoctor"), [["/about", t("আমাদের সম্পর্কে", "About us")], ["/how-it-works", t("কীভাবে কাজ করে", "How it works")], ["/guides", t("গাইড ও ব্লগ", "Guides")], ["/partners", t("পার্টনার", "Partners")]]],
    [t("সহায়তা", "Help"), [["/help", t("সহায়তা কেন্দ্র", "Help centre")], ["/get-app", t("অ্যাপ নিন", "Get app")], ["/privacy", t("গোপনীয়তা নীতি", "Privacy")], ["/terms", t("শর্তাবলি", "Terms")]]],
  ] as const;
  return <div className="pd-public" data-public-theme={theme} lang={locale}>
    <a className="pw-skip" href="#public-main">{t("মূল কনটেন্টে যান", "Skip to content")}</a>
    <PublicNavigation locale={locale} theme={theme} />
    <main id="public-main">{children}</main>
    <footer className="pw-footer"><div className="pw-container">
      <div className="pw-footer-grid">
        <div><div className="pw-brand"><span className="pw-brand-mark"><PawPrint size={22} /></span><span>{t("প্রাণী ডাক্তার", "PraniDoctor")}</span></div>
          <p>{t("প্রাণী ও খামারের সেবার প্রকাশিত তথ্য দেখুন।", "Explore published animal and farm care services.")}</p></div>
        {groups.map(([title, items]) => <div key={title}><h2>{title}</h2>{items.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</div>)}
      </div>
      <div className="pw-footer-bottom"><span>© PraniDoctor</span><span>{t("তথ্য চিকিৎসকের পরামর্শের বিকল্প নয়।", "Information does not replace veterinary advice.")}</span></div>
    </div></footer>
    <div className="pw-appbar"><span>{t("ব্যক্তিগত কাজ অ্যাপে", "Continue in the app")}</span><Link href="/get-app" className="pw-btn pw-btn-accent"><Smartphone size={18} />{t("অ্যাপ নিন", "Get app")}</Link></div>
  </div>;
}

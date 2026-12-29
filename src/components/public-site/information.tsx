import Link from "next/link";
import { ArrowRight, BookOpen, CircleHelp, ClipboardList, HeartHandshake, LockKeyhole, Search, ShieldCheck, Smartphone, UserRound } from "lucide-react";
import { getPublicPreferences, type PublicLocale } from "@/lib/public-site/locale";
import { AppBand, Breadcrumb, Intro, Section, tr } from "./shared";
import type { QueryProps } from "./service-pages";

const questions = [
  ["ওয়েবসাইট থেকে কি সেবা বুক করা যায়?", "Can I book a service on the website?", "সেবার তথ্য ও প্রোফাইল এখানে দেখা যায়। অনুরোধ ও বুকিংয়ের জন্য অ্যাপ ব্যবহার করুন।", "Browse services and profiles here. Use the app to request or book a service."],
  ["কাছাকাছি ডাক্তার কীভাবে খুঁজব?", "How do I find a nearby doctor?", "ডাক্তার খোঁজার পৃষ্ঠায় এলাকা বেছে নিন। প্রকাশিত কভারেজ অনুযায়ী ফলাফল দেখানো হয়।", "Choose an area on the doctors page. Results use published coverage information."],
  ["প্রোফাইলের তথ্য কোথা থেকে আসে?", "Where does profile information come from?", "প্রকাশিত সেবাদাতার প্রোফাইল থেকে তথ্য দেখানো হয়। কোনো তথ্য না থাকলে সেটি দেখানো হয় না।", "Information comes from published provider profiles. Missing information is omitted."],
  ["ব্যক্তিগত তথ্য কোথায় দেব?", "Where should I enter personal information?", "ব্যক্তিগত তথ্য, অ্যাকাউন্ট ও সেবা অনুরোধ অ্যাপে পরিচালিত হয়।", "Personal information, accounts and service requests are handled in the app."],
  ["জরুরি অবস্থায় কী করব?", "What should I do in an emergency?", "প্রাণীর জরুরি অবস্থায় দ্রুত স্থানীয় পশুচিকিৎসকের সঙ্গে যোগাযোগ করুন।", "For an animal emergency, contact a local veterinarian promptly."],
] as const;
export function Faq({ locale, query = "" }: { locale: PublicLocale; query?: string }) {
  const entries = questions.filter(q => !query || q.join(" ").toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return entries.length ? <div className="pw-faq">{entries.map((q, i) => <details key={q[1]} open={i === 0}>
    <summary>{locale === "bn" ? q[0] : q[1]}</summary><p>{locale === "bn" ? q[2] : q[3]}</p>
  </details>)}</div> : <div className="pw-state">{tr(locale, "কোনো প্রশ্ন মেলেনি।", "No matching questions.")}</div>;
}
const steps = [
  ["সেবা খুঁজুন", "Find a service", "প্রাণীর ধরন ও এলাকা দিয়ে সেবা খুঁজুন।", "Choose an animal type and area."],
  ["প্রোফাইল পড়ুন", "Read profiles", "প্রকাশিত পরিচিতি ও সেবার তথ্য দেখুন।", "Read published profiles and service information."],
  ["অ্যাপ দেখুন", "Get the app", "পরবর্তী ধাপের জন্য অ্যাপের তথ্য দেখুন।", "Visit the app page for the next step."],
  ["অ্যাপে অনুরোধ করুন", "Request in the app", "অ্যাকাউন্ট ও সেবা অনুরোধ অ্যাপে পরিচালনা করুন।", "Manage your account and service requests in the app."],
] as const;
export async function HowPage() {
  const { locale } = await getPublicPreferences();
  return <><Breadcrumb locale={locale} items={[[tr(locale, "যেভাবে কাজ করে", "How it works")]]} /><div className="pw-container">
    <Intro title={tr(locale, "যেভাবে কাজ করে", "How it works")} description={tr(locale, "সেবা খোঁজা থেকে অ্যাপে অনুরোধ করা পর্যন্ত ধাপগুলো।", "From finding care to continuing in the app.")} />
    <div className="pw-grid">{steps.map((s, i) => <div className="pw-panel pw-step" key={s[1]}><span className="pw-step-number">{i + 1}</span><h3>{locale === "bn" ? s[0] : s[1]}</h3><p className="pw-muted">{locale === "bn" ? s[2] : s[3]}</p></div>)}</div>
  </div><Section locale={locale} title={tr(locale, "সাধারণ জিজ্ঞাসা", "Common questions")}><Faq locale={locale} /></Section><AppBand locale={locale} /></>;
}
export async function AboutPage() {
  const { locale } = await getPublicPreferences();
  const t = (bn: string, en: string) => tr(locale, bn, en);
  return <><Breadcrumb locale={locale} items={[[t("আমাদের সম্পর্কে", "About us")]]} /><div className="pw-container">
    <Intro title={t("আমাদের সম্পর্কে", "About PraniDoctor")} description={t("প্রাণিসেবা সম্পর্কে তথ্য ও সেবাদাতা খোঁজার একটি মাধ্যম।", "A place to explore animal care information and service providers.")} />
    <div className="pw-band"><div><h2>{t("আমাদের লক্ষ্য", "Our purpose")}</h2><p>{t("খামারি ও পোষা প্রাণীর অভিভাবকদের প্রকাশিত প্রাণিসেবার তথ্য খুঁজে পেতে সাহায্য করা।", "Help farmers and pet owners find published animal care information.")}</p></div></div>
  </div><Section locale={locale} title={t("আমরা যা গুরুত্ব দিই", "What matters")}><div className="pw-grid">
    {[[ShieldCheck, t("প্রকাশিত তথ্য", "Published information")], [UserRound, t("সেবাদাতা খোঁজা", "Provider discovery")], [LockKeyhole, t("গোপনীয়তা", "Privacy")]].map(([Icon, title]) => {
      const I = Icon as typeof ShieldCheck;
      return <div className="pw-panel pw-step" key={String(title)}><span className="pw-symbol"><I size={22} /></span><h3>{String(title)}</h3></div>;
    })}</div></Section><AppBand locale={locale} /></>;
}
function storeUrl(value: string | undefined, host: string) {
  if (!value) return undefined;
  try { const u = new URL(value); return u.protocol === "https:" && u.hostname === host && !u.username && !u.password ? u.href : undefined; } catch { return undefined; }
}
export async function GetAppPage() {
  const { locale } = await getPublicPreferences();
  const t = (bn: string, en: string) => tr(locale, bn, en);
  const android = storeUrl(process.env.PUBLIC_ANDROID_STORE_URL, "play.google.com");
  const ios = storeUrl(process.env.PUBLIC_IOS_STORE_URL, "apps.apple.com");
  return <><Breadcrumb locale={locale} items={[[t("অ্যাপ নিন", "Get the app")]]} /><div className="pw-container">
    <Intro title={t("অ্যাপ নিন", "Get the app")} />
    <div className="pw-band"><div><h2>{t("প্রাণী ডক্টর অ্যাপ", "PraniDoctor app")}</h2>
      <p>{t("সেবা অনুরোধ, অ্যাকাউন্ট ও ব্যক্তিগত কাজ অ্যাপে করুন।", "Use the app for service requests, accounts and personal activity.")}</p>
      <div className="pw-actions">{android && <a className="pw-btn pw-btn-primary" href={android}><Smartphone size={18} />Google Play</a>}
        {ios && <a className="pw-btn pw-btn-primary" href={ios}><Smartphone size={18} />App Store</a>}</div>
      {(!android || !ios) && <p>{t("অনুমোদিত স্টোর লিংক পাওয়া গেলে এখানে দেখানো হবে।", "Approved store links will appear here when available.")}</p>}
    </div><div className="pw-phone" aria-hidden /></div>
  </div><Section locale={locale} title={t("অ্যাপ ব্যবহার", "Using the app")}><div className="pw-grid">
    {[t("স্টোর লিংক খুলুন", "Open the store link"), t("অ্যাপ ইনস্টল করুন", "Install the app"), t("অ্যাপে পরবর্তী ধাপ নিন", "Continue in the app")].map((s, i) =>
      <div className="pw-panel pw-step" key={s}><span className="pw-step-number">{i + 1}</span><h3>{s}</h3></div>)}</div></Section></>;
}
export async function HelpPage({ searchParams }: QueryProps) {
  const [{ locale }, query] = await Promise.all([getPublicPreferences(), searchParams]);
  const t = (bn: string, en: string) => tr(locale, bn, en);
  const q = (typeof query.q === "string" ? query.q : "").slice(0, 100);
  return <><Breadcrumb locale={locale} items={[[t("সহায়তা", "Help")]]} /><div className="pw-container">
    <Intro title={t("সহায়তা কেন্দ্র", "Help centre")} description={t("সাধারণ প্রশ্নের উত্তর খুঁজুন।", "Find answers to common questions.")} />
    <form className="pw-search-form pw-panel" action="/help"><label className="pw-field-label" htmlFor="help-q">{t("প্রশ্ন খুঁজুন", "Search questions")}</label>
      <div className="pw-input-wrap"><Search size={18} /><input id="help-q" name="q" defaultValue={q} maxLength={100} /></div>
      <button className="pw-btn pw-btn-primary" type="submit">{t("খুঁজুন", "Search")}</button></form>
    <div className="pw-browse" style={{ marginTop: 16 }}>{[["/get-app", t("অ্যাপের তথ্য", "App information"), Smartphone], ["/services", t("সেবা খুঁজুন", "Find services"), CircleHelp], ["/privacy", t("গোপনীয়তা", "Privacy"), LockKeyhole], ["/terms", t("শর্তাবলি", "Terms"), ClipboardList]].map(([href, label, Icon]) => {
      const I = Icon as typeof Smartphone;
      return <Link className="pw-panel" key={String(href)} href={String(href)}><span className="pw-symbol"><I size={20} /></span><strong>{String(label)}</strong><ArrowRight size={16} /></Link>;
    })}</div><div className="pw-section"><h2>{t("সাধারণ জিজ্ঞাসা", "Common questions")}</h2><Faq locale={locale} query={q} /></div>
  </div></>;
}
export async function PartnersPage() {
  const { locale } = await getPublicPreferences();
  const t = (bn: string, en: string) => tr(locale, bn, en);
  return <><Breadcrumb locale={locale} items={[[t("অংশীদার", "Partners")]]} /><div className="pw-container">
    <Intro title={t("অংশীদারদের জন্য", "For partners")} description={t("প্রাণিসেবা প্রদানকারী ও প্রতিষ্ঠানের তথ্য।", "Information for animal care providers and organisations.")} />
    <div className="pw-panel pw-step"><span className="pw-symbol"><HeartHandshake size={23} /></span><h2>{t("অংশীদার হিসেবে কাজ করুন", "Work with PraniDoctor")}</h2>
      <p className="pw-muted">{t("অংশীদার নিবন্ধন ও যাচাই অ্যাপের নির্ধারিত প্রক্রিয়ায় সম্পন্ন হয়। অনুমোদিত যোগাযোগের তথ্য পাওয়া গেলে এখানে দেখানো হবে।", "Partner registration and verification follow the designated app process. Approved contact details will appear here when available.")}</p>
      <Link className="pw-btn pw-btn-primary" href="/get-app">{t("অ্যাপ সম্পর্কে জানুন", "Get app information")} <ArrowRight size={16} /></Link>
    </div></div><Section locale={locale} title={t("আরও জানুন", "Learn more")}><Link className="pw-btn pw-btn-outline" href="/how-it-works"><BookOpen size={18} />{t("যেভাবে কাজ করে", "How it works")}</Link></Section></>;
}
